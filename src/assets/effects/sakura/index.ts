import * as THREE from 'three'
import type { EffectAsset,AssetFrame } from '../../contract.ts'
import { seededParticle,cycle,insideXY,validParticleBounds } from '../paper-particle-utils.ts'
const TAU=Math.PI*2
// Real petal outline: broad notched crown, tapered base, curled 3D surface.
// This remains visibly a cherry blossom petal, not a flattened ball.
function petalGeometry(mobile:boolean){
 const shape=new THREE.Shape()
 shape.moveTo(0,-.67);shape.bezierCurveTo(-.18,-.39,-.58,-.11,-.55,.29)
 shape.bezierCurveTo(-.53,.64,-.28,.78,-.08,.54)
 shape.quadraticCurveTo(0,.44,.08,.54)
 shape.bezierCurveTo(.28,.78,.53,.64,.55,.29)
 shape.bezierCurveTo(.58,-.11,.18,-.39,0,-.67);shape.closePath()
 const geo=new THREE.ShapeGeometry(shape,mobile?10:18),p=geo.getAttribute('position')
 const colors=new Float32Array(p.count*3),lo=new THREE.Color('#d27895'),hi=new THREE.Color('#ffe2ea')
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i);p.setZ(i,.17*(1-1.8*x*x)+.05*y)
  const c=lo.clone().lerp(hi,Math.max(0,Math.min(1,(y+.58)/1.32)))
  colors.set([c.r,c.g,c.b],i*3)
 }
 geo.setAttribute('color',new THREE.BufferAttribute(colors,3));geo.computeVertexNormals()
 return geo
}
const asset:EffectAsset={kind:'effect',id:'sakura',title:'Sakura',create(ctx){
 const group=new THREE.Group();group.name='drifting-notched-cherry-petals'
 if(!validParticleBounds(ctx))return {group,update(){}}
 const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY,count=ctx.mobile?24:40,rand=seededParticle(ctx.seed^(ctx.mode==='back'?0x31a4:0xd1be))
 const geometry=petalGeometry(ctx.mobile),material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:0,side:THREE.DoubleSide,transparent:true,opacity:.90,depthWrite:false})
 material.forceSinglePass=true
 const mesh=new THREE.InstancedMesh(geometry,material,count);mesh.name='curved-pink-petals';mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
 group.add(mesh)
 const petals=Array.from({length:count},(_,i)=>({lane:(i+.12+.76*rand())/count,phase:cycle(i/count+rand()*.13),speed:.045+.085*rand(),size:Math.min(w,h)*(.027+.027*rand()),sway:rand()*TAU,roll:rand()*TAU}))
 const pose=new THREE.Object3D();let time=0
 function update(frame:AssetFrame){
  if(frame.motion&&Number.isFinite(frame.time))time=frame.time
  group.visible=frame.motion;if(!frame.motion)return
  for(let i=0;i<count;i++){
   const p=petals[i],phase=cycle(p.phase+time*p.speed),t=time*.95+p.sway,size=p.size
   const [x,y]=insideXY(ctx,p.lane+.075*Math.sin(t)+.022*Math.sin(t*1.7),1-phase,size*1.05)
   const fade=Math.min(1,phase*9,(1-phase)*9)
   pose.position.set(x,y,.88+.19*Math.sin(p.roll));pose.rotation.set(.8*Math.sin(t),.69*Math.cos(t),p.roll+.58*Math.sin(t*.7))
   pose.scale.setScalar(size*(.20+.80*fade));pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
  }
  mesh.instanceMatrix.needsUpdate=true
 }
 update({time:0,delta:0,motion:true});return{group,update}
}}
export default asset
