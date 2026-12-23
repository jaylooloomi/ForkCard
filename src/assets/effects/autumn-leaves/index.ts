import * as THREE from 'three'
import type { EffectAsset } from '../../contract'

type Species='ginkgo'|'oak'
const TAU=Math.PI*2
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(x,b))
const repeat=(x:number)=>((x%1)+1)%1
function rng(seed:number){let s=(seed^0x8198024c)>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}

/** Two deliberately different species: split fan with radiating veins,
 * versus pointed oblong blade with lobed edges and a long midrib.
 * Each blade is a continuously curved physical indexed mesh. */
function bladePoint(species:Species,t:number,s:number):THREE.Vector3 {
  if(species==='ginkgo'){
    const angle=s*1.18
    // Rounded scallops and shallow central cleft in the distal edge.
    const rim=1-.115*Math.exp(-Math.pow(s/.13,2))+.028*Math.cos(s*8*Math.PI)
    const r=.045+(rim-.045)*t
    return new THREE.Vector3(r*Math.sin(angle),-.34+r*Math.cos(angle),.09*r*r+.14*r*r*s*s+.045*Math.sin(r*3+s*4))
  }
  const lobes=.86+.14*Math.cos(t*10*Math.PI+.4)
  const half=.43*Math.pow(Math.sin(Math.PI*t),.78)*lobes
  return new THREE.Vector3(s*half,-.74+1.48*t,.13*t*t+.13*s*s*Math.sin(Math.PI*t)+.06*s*Math.sin(t*TAU))
}
function geometry(species:Species,mobile:boolean){
  const U=mobile?18:24,V=mobile?13:20
  const p:number[]=[],uv:number[]=[],indices:number[]=[]
  for(let row=0;row<=V;row++)for(let col=0;col<=U;col++){
    // Tiny nonzero pole widths for robust surface normals at the stem and tip.
    const t=.0005+.999*row/V,s=col/U*2-1
    const v=bladePoint(species,t,s)
    p.push(v.x,v.y,v.z);uv.push(col/U,row/V)
  }
  for(let y=0;y<V;y++)for(let x=0;x<U;x++){
    const a=y*(U+1)+x,b=a+1,c=a+U+1,d=c+1
    indices.push(a,b,c,b,d,c)
  }
  // Small curved 3D stem ribbon with visible petiole: UV outside the blade
  // uses the warm midrib edge of the generated pigment map.
  const base=species==='ginkgo'?-.30:-.73
  const first=p.length/3
  for(let i=0;i<=6;i++){
    const t=i/6,cy=base-.34*t,cx=.085*t*t,cz=.005+.035*t
    const half=.023*(1-.55*t)
    p.push(cx-half,cy,cz,cx+half,cy,cz+.007)
    uv.push(.49,.018,.51,.018)
    if(i<6){const a=first+2*i;indices.push(a,a+2,a+1,a+1,a+2,a+3)}
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere()
  return g
}
function texture(species:Species,mobile:boolean,seed:number){
  const size=mobile?96:144,data=new Uint8Array(size*size*4),r=rng(seed+(species==='ginkgo'?47:89))
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const s=(i+.5)/size*2-1,t=(j+.5)/size
    let vein:number,edge:number
    if(species==='ginkgo'){
      // Each radial vein forks at progressively later radial distances.
      const axis=s*9.5,primary=Math.exp(-Math.pow(Math.sin(axis*Math.PI)/.20,2))
      const split=Math.exp(-Math.pow(Math.sin((2*axis+.35*(1-t))*Math.PI)/.16,2))
      vein=Math.max(.65*primary,split*.44*THREE.MathUtils.smoothstep(t,.32,.81),Math.exp(-Math.pow(s/.024,2)))
      edge=THREE.MathUtils.smoothstep(t,.73,1)*(.35+.65*Math.abs(s))
    }else{
      const mid=Math.exp(-Math.pow(s/.045,2))
      const branches=Math.exp(-Math.pow(Math.sin((t- .21*Math.abs(s))*Math.PI*7)/.17,2))*.72
      const tertiary=Math.exp(-Math.pow(Math.sin((t+.09*Math.abs(s))*Math.PI*15)/.18,2))*.19
      vein=Math.max(mid,branches,tertiary)
      edge=THREE.MathUtils.smoothstep(Math.abs(s),.68,1)
    }
    const cloud=Math.sin(s*13+t*23)*Math.sin(s*21-t*11)*.055
    const i0=(j*size+i)*4
    const tone=clamp(.89-.31*vein-.17*edge+cloud+(r()-.5)*.065,.30,1)
    data[i0]=Math.round(tone*255);data[i0+1]=Math.round(tone*247);data[i0+2]=Math.round(tone*224);data[i0+3]=255
  }
  const map=new THREE.DataTexture(data,size,size,THREE.RGBAFormat)
  map.colorSpace=THREE.SRGBColorSpace;map.generateMipmaps=true
  map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;map.needsUpdate=true
  return map
}
type Flyer={lane:number;phase:number;rate:number;radius:number;depth:number;angle:number;turn:number;offset:number}
const autumnLeaves = {
  kind:'effect',id:'autumn-leaves',title:'Autumn Leaves',
  create(ctx){
    const group=new THREE.Group();group.name='autumn-leaves'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||w<.08||h<.08||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const rand=rng(ctx.seed^(ctx.mode==='back'?0x6147a:0))
    const pose=new THREE.Object3D()
    const sets:{
      mesh:THREE.InstancedMesh<THREE.BufferGeometry,THREE.MeshStandardMaterial>
      flyers:Flyer[];shell:number
    }[]=[]
    const types=[
      {species:'ginkgo' as const,count:ctx.mobile?6:9,palette:['#d8ae36','#eac052','#c69327','#b78b33','#e2b644']},
      {species:'oak' as const,count:ctx.mobile?6:9,palette:['#9a5529','#d79847','#b47232','#cf843f','#b7682d']}
    ]
    const broad=w>6, radiusLimit=Math.min(w*.20,h*.115,ctx.width*(broad?.039:.025))
    for(const {species,count,palette} of types){
      const geo=geometry(species,ctx.mobile)
      const mat=new THREE.MeshStandardMaterial({map:texture(species,ctx.mobile,ctx.seed),color:0xffffff,roughness:.83,metalness:0,side:THREE.DoubleSide})
      const mesh=new THREE.InstancedMesh(geo,mat,count)
      mesh.name=species==='ginkgo'?'golden-split-ginkgo-fan':'ochre-lobed-elliptic-oak'
      mesh.frustumCulled=false;mesh.renderOrder=7;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      const flyers:Flyer[]=[]
      for(let i=0;i<count;i++){
        const depth=.25+.75*rand()
        flyers.push({depth,lane:broad?(i+(species==='ginkgo'?.23:.69)+.23*rand())/count:rand(),phase:repeat((i+rand()*.8)/count),rate:(.051+depth*.035+rand()*.018)*(broad?1.26:1),radius:radiusLimit*(.53+depth*.47)*(.82+rand()*.18),angle:rand()*TAU,turn:(rand()>.5?1:-1)*(.32+.45*rand()),offset:rand()*TAU})
        mesh.setColorAt(i,new THREE.Color(palette[Math.floor(rand()*palette.length)]))
      }
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
      const shell=(geo.boundingSphere!.radius+geo.boundingSphere!.center.length())*1.10
      group.add(mesh);sets.push({mesh,flyers,shell})
    }
    let lastTime=0
    function update(frame:{time:number;delta:number;motion:boolean}){
      if(frame.motion&&Number.isFinite(frame.time))lastTime=frame.time
      const t=lastTime
      for(const {mesh,flyers,shell} of sets){
        for(let i=0;i<flyers.length;i++){
          const f=flyers[i],phase=repeat(f.phase+t*f.rate)
          const margin=f.radius*shell
          const appear=THREE.MathUtils.smoothstep(phase,0,.10)*(1-THREE.MathUtils.smoothstep(phase,.89,1))
          const sx=Math.max(0,w-2*margin),sy=Math.max(0,h-2*margin)
          const sway=Math.min(sx*.20,f.radius*(broad?3.3:2.65))*(.73*Math.sin(t*(.55+f.depth*.2)+f.offset)+.27*Math.cos(t*1.07+f.angle))
          pose.position.set(clamp(minX+margin+sx*f.lane+sway,minX+margin,maxX-margin),maxY-margin-sy*phase,.83+.15*f.depth)
          pose.rotation.set(.97*Math.sin(t*.8+f.angle),1.10*Math.sin(t*.71+f.offset),f.angle+t*f.turn+.44*Math.sin(t*.69+f.offset))
          pose.scale.setScalar(f.radius*Math.max(.0001,appear))
          pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
        }
        mesh.instanceMatrix.needsUpdate=true
      }
    }
    update({time:0,delta:0,motion:true})
    // Host owns every reachable map, material, geometry and instance buffer.
    return {group,update}
  }
} satisfies EffectAsset
export default autumnLeaves
