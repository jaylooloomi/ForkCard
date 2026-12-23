import * as THREE from 'three'
import type { EffectAsset } from '../../contract'

const TAU=2*Math.PI
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
const fract=(x:number)=>x-Math.floor(x)
const seeded=(seed:number)=>{let s=(seed^0x36da79ba)>>>0;return()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}}
const smooth=(x:number,a:number,b:number)=>THREE.MathUtils.smoothstep(x,a,b)

/** True curved lanceolate lotus petal, with a narrow heel, broad blade,
 * acute tapered apex, lifted shoulders and a gentle longitudinal curl. */
function petalGeometry(mobile:boolean){
  const along=mobile?14:20, across=mobile?8:12
  const p:number[]=[],uv:number[]=[],idx:number[]=[]
  for(let j=0;j<=along;j++){
    const t=j/along
    const bulge=Math.pow(Math.max(0,Math.sin(Math.PI*t)),.70)*(.84+.22*t)
    const half=.008+.59*bulge
    for(let i=0;i<=across;i++){
      const u=2*i/across-1
      const x=u*half+.044*Math.sin(Math.PI*t)*t
      const y=2*t-1
      // The rolled petal shoulders catch light while the open center dips.
      const cup=.28*u*u*bulge + .14*Math.pow(t-.35,2)+.10*Math.sin(Math.PI*t)
      const z=cup+.045*u*Math.sin(TAU*t)
      p.push(x,y,z);uv.push(i/across,t)
    }
  }
  for(let j=0;j<along;j++)for(let i=0;i<across;i++){
    const a=j*(across+1)+i,b=a+1,c=a+across+1,d=c+1
    idx.push(a,b,c,b,d,c)
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  g.setIndex(idx)
  g.computeVertexNormals();g.computeBoundingSphere()
  return g
}

/** Procedural cream-to-pink pigment and longitudinal petal veins.
 * Texture coordinates follow the actual tapered curved geometry. */
function petalTexture(seed:number,mobile:boolean){
  const size=mobile?96:160,rgba=new Uint8Array(size*size*4)
  const random=seeded(seed^0x48af11)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=2*(x+.5)/size-1,t=(y+.5)/size
    const pink=smooth(t,.18,.99)*(.77+.23*Math.pow(Math.abs(u),1.65))
    let vein=Math.exp(-Math.pow(u/.029,2))*.62
    // Branching longitudinal veins narrow toward the apex and heel.
    for(const lateral of [-.78,-.53,-.28,.28,.53,.78]){
      const curve=lateral*(.78+.25*Math.sin(Math.PI*t))+.028*Math.sin(4*t+lateral*4)
      const thickness=.025+.011*(1-t)
      vein=Math.max(vein,Math.exp(-Math.pow((u-curve)/thickness,2))*.66)
    }
    vein*=Math.sin(Math.PI*t)*(.35+.65*t)
    const mottle=Math.sin(17*u+20*t)*Math.sin(27*t-4*u)*1.6+(random()-.5)*3.2
    const offset=(y*size+x)*4
    rgba[offset]=clamp(Math.round(252-8*pink-3*vein+mottle),0,255)
    rgba[offset+1]=clamp(Math.round(245-112*pink-28*vein+mottle),0,255)
    rgba[offset+2]=clamp(Math.round(226-48*pink-11*vein+mottle),0,255)
    rgba[offset+3]=255
  }
  const tex=new THREE.DataTexture(rgba,size,size,THREE.RGBAFormat)
  tex.colorSpace=THREE.SRGBColorSpace
  tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter
  tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
}

type Petal={phase:number;lane:number;depth:number;size:number;speed:number;drift:number;twist:number;angle:number}
const palette=['#fff7ef','#ffe5e5','#ffd6e0','#fff2d9','#fce3df']
export default {
  kind:'effect',id:'lotus-petals',title:'Lotus Petals',
  create(ctx){
    const group=new THREE.Group();group.name='lotus-petals'
    const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||w<.075||h<.075||ctx.width<=0||ctx.height<=0)return{group,update(){}}
    const mobile=ctx.mobile,count=mobile?7:12
    const random=seeded(ctx.seed^(ctx.mode==='back'?0xb7a620:0))
    const geometry=petalGeometry(mobile)
    const material=new THREE.MeshStandardMaterial({map:petalTexture(ctx.seed,mobile),color:0xffffff,roughness:.75,metalness:0,side:THREE.DoubleSide})
    const mesh=new THREE.InstancedMesh(geometry,material,count)
    mesh.name='curved-lotus-petal-instances';mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    group.add(mesh)
    const envelope=(geometry.boundingSphere!.radius+geometry.boundingSphere!.center.length())*1.05
    const broad=w>6,maxSize=Math.min(w*.16,h*.105,ctx.width*(broad?.043:.026))
    const petals:Petal[]=[]
    for(let i=0;i<count;i++){
      const depth=.25+.75*random()
      petals.push({depth,phase:fract((i+.45*random())/count),lane:broad?(i+.13+.74*random())/count:random(),size:maxSize*(.62+.38*depth),speed:(.043+.020*depth+.016*random())*(broad?1.24:1),
        drift:Math.min(w*.18,maxSize*(broad?3.2:2.6))*(.45+.55*random()),twist:(random()>.5?1:-1)*(.24+.38*random()),angle:TAU*random()})
      mesh.setColorAt(i,new THREE.Color(palette[Math.floor(random()*palette.length)]))
    }
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    const pose=new THREE.Object3D()
    function paint(time:number){
      for(let i=0;i<count;i++){
        const p=petals[i],cycle=fract(p.phase+time*p.speed)
        const margin=p.size*envelope
        const fade=smooth(cycle,0,.12)*(1-smooth(cycle,.86,1))
        const x0=minX+margin+p.lane*(w-2*margin)
        const x=x0+p.drift*(.72*Math.sin(time*.42+p.angle)+.28*Math.sin(time*.71-p.angle))
        const y0=maxY-margin-cycle*(h-2*margin)
        const y=y0+Math.min(h*.014,p.size*.18)*Math.sin(time*.56+p.angle)
        pose.position.set(clamp(x,minX+margin,maxX-margin),clamp(y,minY+margin,maxY-margin),.80+.15*p.depth)
        // Slow organic roll, evolving pitch and yaw reveal the cupped body.
        pose.rotation.set(.67*Math.sin(time*.51+p.angle),.82*Math.sin(time*.38+p.angle*.8),p.angle+time*p.twist+.27*Math.sin(time*.63+p.angle))
        pose.scale.setScalar(p.size*Math.max(.001,fade))
        pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
      }
      mesh.instanceMatrix.needsUpdate=true
    }
    paint(0)
    // The host releases the instance buffer, geometry, material and map.
    return {group,update(frame){if(frame.motion&&Number.isFinite(frame.time))paint(frame.time)}}
  }
} satisfies EffectAsset
