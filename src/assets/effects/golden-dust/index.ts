import * as THREE from 'three'
import type { EffectAsset,AssetFrame } from '../../contract.ts'
import { seededParticle,insideXY,quadField,validParticleBounds } from '../paper-particle-utils.ts'
const TAU=Math.PI*2
// Suspended golden powder, fine soft shimmer and very occasional star glints.
// The particles orbit in place rather than sharing the rain/ember lifecycle.
const fragment=`
 varying vec2 vUv;varying float vIntensity;varying float vTint;
 void main(){
  vec2 p=vUv;float r=length(p);
  float disc=exp(-r*r*8.0),micro=exp(-r*r*52.0);
  float star=(exp(-abs(p.x)*24.0-abs(p.y)*4.5)+exp(-abs(p.y)*24.0-abs(p.x)*4.5))*.42;
  vec3 gold=mix(vec3(.57,.31,.07),vec3(.96,.71,.25),vTint);
  vec3 color=mix(gold,vec3(1.,.94,.70),micro*.75);
  float alpha=clamp((disc*.46+star*vIntensity+micro*.44)*vIntensity,0.,.88);
  gl_FragColor=vec4(color,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
const asset:EffectAsset={kind:'effect',id:'golden-dust',title:'Golden Dust',create(ctx){
 const group=new THREE.Group();group.name='suspended-golden-powder'
 if(!validParticleBounds(ctx))return {group,update(){}}
 const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY,count=ctx.mobile?56:88,rand=seededParticle(ctx.seed^(ctx.mode==='back'?0xe012:0x541c))
 const {mesh,intensity,tint}=quadField(count,fragment);group.add(mesh)
 const cols=8,rows=Math.ceil(count/cols)
 const motes=Array.from({length:count},(_,i)=>({x:(i%cols+.13+.74*rand())/cols,y:(Math.floor(i/cols)+.10+.8*rand())/rows,phase:rand()*TAU,speed:.22+.5*rand(),size:Math.min(w,h)*(.007+.012*rand()),drift:.018+.025*rand()}))
 motes.forEach((_,i)=>tint.setX(i,rand()));tint.needsUpdate=true
 const pose=new THREE.Object3D();let time=0
 function update(frame:AssetFrame){
  if(frame.motion&&Number.isFinite(frame.time))time=frame.time
  group.visible=frame.motion;if(!frame.motion)return
  for(let i=0;i<count;i++){
   const p=motes[i],t=time*p.speed+p.phase,margin=p.size*Math.SQRT2
   const [x,y]=insideXY(ctx,p.x+p.drift*Math.cos(t),p.y+p.drift*Math.sin(t*1.2),margin)
   const bright=.28+.72*Math.pow(.5+.5*Math.sin(t*2.1),3)
   pose.position.set(x,y,.88+.17*Math.sin(p.phase));pose.rotation.z=p.phase+t*.1
   pose.scale.setScalar(p.size*(.85+.15*bright));pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
   intensity.setX(i,bright)
  }
  intensity.needsUpdate=true;mesh.instanceMatrix.needsUpdate=true
 }
 update({time:0,delta:0,motion:true});return{group,update}
}}
export default asset
