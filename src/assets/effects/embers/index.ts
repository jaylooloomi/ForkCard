import * as THREE from 'three'
import type { EffectAsset,AssetFrame } from '../../contract.ts'
import { seededParticle,cycle,insideXY,quadField,validParticleBounds } from '../paper-particle-utils.ts'
const TAU=Math.PI*2
// Fine warm cinders, orange-lit core and flowing red tails; not a falling
// particle or a flame billboard. One instanced draw across the broad face.
const fragment=`
 varying vec2 vUv;varying float vIntensity;varying float vTint;
 void main(){
  vec2 p=vUv;
  float radius=length(p*vec2(1.4,1.0));
  float core=exp(-dot(p*vec2(4.7,3.8),p*vec2(4.7,3.8)));
  float glow=exp(-radius*radius*4.5);
  float tail=exp(-p.x*p.x*24.0)*exp(-pow((p.y+.37)*2.4,2.0))*smoothstep(-.97,-.77,p.y);
  vec3 hot=mix(vec3(.92,.23,.045),vec3(1.0,.60,.13),vTint);
  vec3 rgb=mix(hot,vec3(1.0,.94,.65),core*.92);
  float alpha=clamp((.72*core+.22*glow+.30*tail)*vIntensity,0.,.94);
  gl_FragColor=vec4(rgb,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
const asset:EffectAsset={kind:'effect',id:'embers',title:'Embers',create(ctx){
 const group=new THREE.Group();group.name='airborne-glowing-embers'
 if(!validParticleBounds(ctx))return {group,update(){}}
 const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
 const count=ctx.mobile?42:72,rand=seededParticle(ctx.seed^(ctx.mode==='back'?0x78ad:0xba12))
 const {mesh,intensity,tint}=quadField(count,fragment);group.add(mesh)
 const particles=Array.from({length:count},(_,i)=>({lane:(i+.14+.72*rand())/count,phase:cycle(i/count+rand()*.11),speed:.10+.115*rand(),size:Math.min(w,h)*(.013+.012*rand()),twinkle:rand()*TAU}))
 particles.forEach((_,i)=>tint.setX(i,rand()));tint.needsUpdate=true
 const pose=new THREE.Object3D();let time=0
 function update(frame:AssetFrame){
  if(frame.motion&&Number.isFinite(frame.time))time=frame.time
  group.visible=frame.motion
  if(!frame.motion)return
  for(let i=0;i<count;i++){
   const p=particles[i],phase=cycle(p.phase+time*p.speed)
   const radius=p.size*(.75+.25*Math.sin(Math.PI*phase)),margin=radius*2.0
   const [x,y]=insideXY(ctx,p.lane+.045*Math.sin(time*1.5+p.twinkle),phase,margin)
   pose.position.set(x,y,.94+.14*Math.sin(p.twinkle));pose.rotation.z=.12*Math.sin(time*1.4+p.twinkle)
   pose.scale.set(radius,radius*1.65,1);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
   intensity.setX(i,Math.sin(Math.PI*phase)**.35*(.64+.36*Math.sin(time*2+p.twinkle)**2))
  }
  intensity.needsUpdate=true;mesh.instanceMatrix.needsUpdate=true
 }
 update({time:0,delta:0,motion:true});return{group,update}
}}
export default asset
