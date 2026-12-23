import * as THREE from 'three'
import type { EffectAsset } from '../../contract'

const TAU=Math.PI*2
const fract=(n:number)=>n-Math.floor(n)
function rng(seed:number) {
  let s=(seed^0x9a3e8811)>>>0
  return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
}
// Original faceted ice: each tapered rod is a closed hexagonal prism with
// pointed tips. All six dendrites share the same geometry around the origin.
// Hexagonal symmetry, paired secondary facets and branchlets are modeled,
// not a billboard or a pasted snow texture.
function crystalGeometry(mobile:boolean) {
  const pos:number[]=[], colors:number[]=[]
  const glacial=new THREE.Color('#b9e2f6'), platinum=new THREE.Color('#eaf8ff')
  const blue=new THREE.Color('#82b5d3')
  function tri(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,col:THREE.Color) {
    for(const p of [a,b,c]){pos.push(p.x,p.y,p.z);colors.push(col.r,col.g,col.b)}
  }
  function rod(a:THREE.Vector3,b:THREE.Vector3,ra:number,rb:number) {
    const u=b.clone().sub(a).normalize(), e=new THREE.Vector3(-u.y,u.x,0).normalize(), f=new THREE.Vector3().crossVectors(u,e)
    const ring=(p:THREE.Vector3,r:number,j:number)=>p.clone().addScaledVector(e,r*Math.cos(j*TAU/6)).addScaledVector(f,r*.58*Math.sin(j*TAU/6))
    for(let j=0;j<6;j++) {
      const a0=ring(a,ra,j), a1=ring(a,ra,j+1),b0=ring(b,rb,j),b1=ring(b,rb,j+1)
      const c=[platinum,glacial,blue,glacial,platinum,glacial][j]
      tri(a0,a1,b0,c);tri(a1,b1,b0,c)
      tri(a,a1,a0,glacial);tri(b,b0,b1,platinum)
    }
  }
  for(let i=0;i<6;i++) {
    const angle=i*TAU/6
    const axis=new THREE.Vector3(Math.cos(angle),Math.sin(angle),0), side=new THREE.Vector3(-axis.y,axis.x,0)
    const p=(r:number,d=0)=>axis.clone().multiplyScalar(r).addScaledVector(side,d)
    rod(p(.06),p(.72),.039,.021)
    rod(p(.72),p(1),.022,.002)
    const branches=mobile?[.34,.65]:[.25,.45,.68]
    for(const radius of branches) for(const direction of [-1,1]) {
      const length=.21*(1-radius*.30)
      rod(p(radius),p(radius+length*.72,direction*length*.80),.024,.0015)
      // Secondary branchlets on the long middle pair of dendrites.
      if(!mobile&&radius===.45) {
        const root=p(radius+length*.40,direction*length*.45)
        rod(root,p(radius+length*.78,direction*length*.48),.011,.001)
      }
    }
  }
  // Central twelve-sided crystal rosette with a faceted peaked core.
  const apex=new THREE.Vector3(0,0,.045),bottom=new THREE.Vector3(0,0,-.045)
  for(let j=0;j<6;j++) {
    const a=new THREE.Vector3(.125*Math.cos(j*TAU/6),.125*Math.sin(j*TAU/6),0)
    const b=new THREE.Vector3(.125*Math.cos((j+1)*TAU/6),.125*Math.sin((j+1)*TAU/6),0)
    tri(a,b,apex,j%2?platinum:glacial);tri(b,a,bottom,blue)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals();geometry.computeBoundingSphere()
  return geometry
}
type Crystal={phase:number; lane:number; speed:number; size:number; phaseAngle:number; turn:number; drift:number}
export default {
  kind:'effect', id:'tiny-snow-crystals', title:'Tiny snow crystals',
  create(ctx) {
    const group=new THREE.Group();group.name='tiny-snow-crystals'
    const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||w<.075||h<.075||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const random=rng(ctx.seed^(ctx.mode==='back'?0xb41701:0))
    const count=ctx.mobile?6:10
    const geometry=crystalGeometry(ctx.mobile)
    const material=new THREE.MeshPhysicalMaterial({color:'#e4f7ff',vertexColors:true,metalness:.08,roughness:.25,
      ior:1.31,clearcoat:.58,clearcoatRoughness:.19,transparent:true,opacity:.86,side:THREE.DoubleSide,
      depthWrite:false})
    const mesh=new THREE.InstancedMesh(geometry,material,count)
    mesh.name='hexagonal-ice-crystal-instances';mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(mesh)
    geometry.computeBoundingBox()
    const box=geometry.boundingBox!
    // Full conservative transformed instance box, not only actual vertices:
    // every projected AABB corner remains in the card even during rotation.
    const cornerRadius=Math.hypot(Math.max(Math.abs(box.min.x),Math.abs(box.max.x)),Math.max(Math.abs(box.min.y),Math.abs(box.max.y)),Math.max(Math.abs(box.min.z),Math.abs(box.max.z)))
    const envelope=Math.max(geometry.boundingSphere!.radius+geometry.boundingSphere!.center.length(),cornerRadius)*1.035
    const baseSize=Math.min(w*.15,h*.09,ctx.width*.034)
    const flakes:Crystal[]=[]
    for(let i=0;i<count;i++) {
      const depth=random(),phase=fract((i+.45*random())/count),jitter=random()
      // Stratify the six mobile flakes across the full width; random lanes can
      // cluster on one half of the card. Keep the same particle/triangle budget.
      const lane=i===0?.025+.035*jitter:i===count-1?.94+.035*jitter:(i+(.5-jitter)*.4)/(count-1)
      flakes.push({phase,lane,speed:.012+.011*depth,
        size:baseSize*(.67+.33*depth),phaseAngle:random()*TAU,turn:(random()>.5?1:-1)*(.10+.10*random()),
        drift:Math.min(w*.13,baseSize*1.6)*(.56+.44*random())})
      mesh.setColorAt(i,new THREE.Color(['#d8f2ff','#f1fdff','#b1d7f0','#cfe4f0'][i%4]))
    }
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    const pose=new THREE.Object3D()
    function paint(time:number) {
      for(let i=0;i<count;i++) {
        const s=flakes[i],p=fract(s.phase+time*s.speed),margin=s.size*envelope
        const fade=THREE.MathUtils.smoothstep(p,0,.14)*(1-THREE.MathUtils.smoothstep(p,.83,1))
        // Drift and fall, slow twist catches actual lighting on different facets.
        // No programmed brightness fluctuation; normal alpha and gradual scale.
        const x=minX+margin+s.lane*(w-2*margin)+s.drift*Math.sin(time*.26+s.phaseAngle)
        const y=maxY-margin-p*(h-2*margin)
        pose.position.set(THREE.MathUtils.clamp(x,minX+margin,maxX-margin),y,.80+i*.002)
        pose.rotation.set(.28*Math.sin(time*.19+s.phaseAngle),.36*Math.cos(time*.21+s.phaseAngle*2),s.phaseAngle+s.turn*time)
        pose.scale.setScalar(s.size*Math.max(.001,fade))
        pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
      }
      mesh.instanceMatrix.needsUpdate=true
    }
    paint(0)
    // Geometry and physical material are reachable by host and host-owned.
    return {group,update(frame){if(frame.motion&&Number.isFinite(frame.time))paint(frame.time)}}
  }
} satisfies EffectAsset

