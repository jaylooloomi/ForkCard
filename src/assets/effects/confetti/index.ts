import * as THREE from 'three'
import type { AssetFrame, EffectAsset } from '../../contract'

/** Matte paper celebration bits: two real curved silhouettes, not glitter
 * points, with slow deterministic tumbling and individually coloured paper. */
const TAU=Math.PI*2
const palette=['#c74c51','#d4913d','#387d92','#7e68b5','#3a947f','#dc8774','#d2bb54']
const unit=(n:number)=>((n%1)+1)%1
function rng(seed:number){
  let s=(seed^0xe12b35a9)>>>0
  return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
}

/** Continuous paper surfaces, with subtle vertex pigment variation on the
 * fold. Vertex normals provide physical highlights as the bits turn. */
function paperGeometry(ribbon:boolean){
  const along=ribbon?12:4,across=ribbon?2:4
  const positions:number[]=[],colours:number[]=[],indices:number[]=[]
  for(let ix=0;ix<=along;ix++){
    const u=ix/along*2-1
    for(let iy=0;iy<=across;iy++){
      const v=iy/across*2-1
      if(ribbon){
        // A curled strip with a slightly twisted cross-section and a tuck at
        // each end; enough depth and silhouette to read even edge-on.
        const angle=.5*Math.PI*u
        const x=.82*u
        const centerY=.13*Math.sin(u*5.2)
        const centerZ=.15*Math.cos(u*3.6)+.16*u*u
        const width=.185*(.92+.08*Math.cos(u*Math.PI))
        positions.push(x,centerY+width*v*Math.cos(angle),centerZ+width*v*Math.sin(angle))
      }else{
        // Small rectangle with a real diagonal crease dividing two planes,
        // and lightly rounded ends from the rolling paper curl.
        const x=.80*u+.035*v,y=.54*v
        const crease=Math.abs(u-.36*v)
        positions.push(x,y,.12*crease+.045*u*v+.035*v*v)
      }
      const pigment=.83+.13*Math.cos(v*1.08)+.035*Math.cos(u*4.4+v*.7)
      colours.push(pigment,pigment*.99,pigment*.97)
    }
  }
  const stride=across+1
  for(let ix=0;ix<along;ix++)for(let iy=0;iy<across;iy++){
    const a=ix*stride+iy,b=(ix+1)*stride+iy
    indices.push(a,b,b+1,a,b+1,a+1)
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new THREE.Float32BufferAttribute(colours,3))
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere()
  return g
}
type Bit={
  phase:number;speed:number;lane:number;size:number;depth:number;
  drift:number;rz:number;rx:number;ry:number;roll:number;offset:number
}
export default {
  kind:'effect',id:'confetti',title:'Paper Confetti',
  create(ctx){
    const group=new THREE.Group();group.name='confetti'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||
      w<.06||h<.06||ctx.width<=0||ctx.height<=0)return {group,update(){}}

    const random=rng(ctx.seed^(ctx.mode==='back'?0x918ac51b:0))
    const material=new THREE.MeshStandardMaterial({
      color:0xffffff,roughness:.92,metalness:0,vertexColors:true,
      transparent:true,opacity:.89,depthWrite:false,depthTest:true,
      side:THREE.DoubleSide,blending:THREE.NormalBlending
    })
    const broad=w>6,maxSize=Math.min(ctx.width*(broad?.034:.022),w*.115,h*.085)
    const fields=[false,true].map((ribbon)=>{
      const geometry=paperGeometry(ribbon)
      const count=ribbon?(ctx.mobile?5:9):(ctx.mobile?14:22)
      const mesh=new THREE.InstancedMesh(geometry,material,count)
      mesh.name=ribbon?'curled-paper-ribbons':'folded-paper-bits'
      mesh.renderOrder=7;mesh.frustumCulled=false
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(mesh)
      const bits:Bit[]=[]
      const shell=geometry.boundingSphere!.radius+geometry.boundingSphere!.center.length()
      for(let i=0;i<count;i++){
        const depth=.25+.75*random()
        bits.push({
          phase:unit((i+.28*random()+(ribbon?.4:0))/count),
          speed:(.072+.028*depth+.016*random())*(broad?1.45:1),
          lane:broad?(i+.1+.8*random())/count:random(),size:maxSize*(.62+.38*depth)*(.82+.18*random()),
          depth,drift:(.08+.09*random())*(broad?1.22:1),rz:random()*TAU,rx:random()*TAU,ry:random()*TAU,
          roll:(random()>.5?1:-1)*(.42+.45*random()),offset:random()*TAU
        })
        mesh.setColorAt(i,new THREE.Color(palette[(i+(ribbon?3:0)+Math.floor(random()*palette.length))%palette.length]))
      }
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
      return {mesh,bits,shell}
    })

    const pose=new THREE.Object3D()
    let lastTime=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))lastTime=frame.time
      const t=lastTime
      for(const {mesh,bits,shell} of fields){
        for(let i=0;i<bits.length;i++){
          const b=bits[i],p=unit(b.phase+t*b.speed)
          const margin=1.08*b.size*shell
          const flutter=b.drift*(.77*Math.sin(.81*t+b.offset)+.23*Math.sin(1.63*t+b.rx))
          const nx=THREE.MathUtils.clamp(b.lane+flutter,0,1)
          // The vanish/re-enter takes place at zero scale, rather than a
          // sudden jump or blink across the protected artwork rectangle.
          const enter=THREE.MathUtils.smoothstep(p,0,.12)
          const exit=1-THREE.MathUtils.smoothstep(p,.86,1)
          const scale=b.size*Math.max(.0001,enter*exit)
          pose.position.set(minX+margin+(w-2*margin)*nx,
            maxY-margin-(h-2*margin)*p,.73+.17*b.depth)
          pose.rotation.set(.92*Math.sin(b.rx+t*b.roll*.84),
            1.03*Math.sin(b.ry+t*b.roll*.62),b.rz+t*b.roll+.28*Math.sin(.7*t+b.offset))
          pose.scale.setScalar(scale)
          pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
        }
        mesh.instanceMatrix.needsUpdate=true
      }
    }
    update({time:0,delta:0,motion:true})
    // The host traverses and disposes geometry, mat, and instancing resources.
    return {group,update}
  }
} satisfies EffectAsset
