import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

// A small, staggered meteor shower. Each quad has a luminous leading point,
// a narrowing, softly dissipating tail, and a faint warm/cool outer halo.
const vertexShader = /* glsl */ `
attribute float aLight;
attribute float aTint;
varying vec2 vPoint;
varying float vLight;
varying float vTint;
void main(){
  vPoint=uv*2.0-1.0;
  vLight=aLight;
  vTint=aTint;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);
}`
const fragmentShader = /* glsl */ `
uniform vec3 whiteLight;
uniform vec3 blueLight;
uniform vec3 goldLight;
uniform vec3 softEdge;
varying vec2 vPoint;
varying float vLight;
varying float vTint;
void main(){
  if(vLight<0.0001)discard;
  float x=vPoint.x;
  float y=vPoint.y;
  float distanceBehind=clamp((0.68-x)/1.68,0.0,1.0);
  float neck=0.11+0.20*distanceBehind;
  float beam=exp(-pow(y/neck,2.0));
  float trail=beam*pow(1.0-distanceBehind,2.2)
    *smoothstep(-0.99,-0.68,x)*(1.0-smoothstep(0.68,0.82,x));
  // The round, small head stays at the forward end, not the quad center.
  vec2 h=vec2((x-0.68)/0.10,y/0.54);
  float r=dot(h,h);
  float head=exp(-r*2.2);
  float halo=exp(-r*0.56)*0.24;
  float feather=(1.0-smoothstep(0.77,1.0,abs(y)))
    *smoothstep(-1.0,-0.92,x)*(1.0-smoothstep(0.92,1.0,x));
  float alpha=clamp((0.68*trail+0.95*head+halo)*feather*vLight,0.0,0.92);
  vec3 hue=mix(blueLight,goldLight,vTint);
  // A soft cool perimeter remains visible even above ivory paper.
  vec3 rgb=mix(softEdge,hue,clamp(0.50+0.42*trail,0.0,1.0));
  rgb=mix(rgb,whiteLight,clamp(head+0.2*trail,0.0,1.0));
  gl_FragColor=vec4(rgb,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

type Meteor={
  cycle:number; flight:number; offset:number; depth:number;
  rotation:number; length:number; thickness:number; left:number; right:number;
  bottom:number; top:number; startX:number; endX:number; startY:number; endY:number;
  brightness:number
}
const unit=(x:number)=>((x%1)+1)%1
function randomFrom(seed:number){
  let state=(seed^0x8c7c34d2)>>>0
  return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
}

export default {
  kind:'effect',id:'falling-stars',title:'Falling stars',
  create(ctx){
    const group=new THREE.Group()
    group.name='falling-stars'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const width=maxX-minX,height=maxY-minY
    if(![minX,maxX,minY,maxY,width,height,ctx.width,ctx.height].every(Number.isFinite)
     || width<.06||height<.06||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const rng=randomFrom(ctx.seed^(ctx.mode==='back'?0xc2c79b43:0))
    const count=ctx.mobile?10:16
    const geometry=new THREE.PlaneGeometry(2,2)
    const illumination=new THREE.InstancedBufferAttribute(new Float32Array(count),1).setUsage(THREE.DynamicDrawUsage)
    const tint=new THREE.InstancedBufferAttribute(new Float32Array(count),1)
    geometry.setAttribute('aLight',illumination);geometry.setAttribute('aTint',tint)
    const material=new THREE.ShaderMaterial({
      uniforms:{whiteLight:{value:new THREE.Color('#fffdf4')},blueLight:{value:new THREE.Color('#a9cbff')},
        goldLight:{value:new THREE.Color('#fdd4a2')},softEdge:{value:new THREE.Color('#7085ab')}},
      vertexShader,fragmentShader,transparent:true,depthWrite:false,depthTest:true,toneMapped:true,side:THREE.FrontSide
    })
    const mesh=new THREE.InstancedMesh(geometry,material,count)
    mesh.name='falling-stars-shower'
    mesh.frustumCulled=false;mesh.renderOrder=7
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    group.add(mesh)
    const meteors:Meteor[]=[]
    // Cap the entire streak relative to its safe strip, not just card size.
    // A mixture of short background glints and nearby, longer streaks.
    const broad=width>6,size=Math.min(width*.21,height*.16,ctx.width*(broad?.067:.045))
    for(let i=0;i<count;i++){
      const depth=rng()
      const rotation=-Math.PI*.75+(rng()-.5)*.25
      const length=size*(.36+.64*depth)*(.83+.17*rng())
      const thickness=length*(.075+.023*rng())
      const extentX=Math.abs(Math.cos(rotation))*length+Math.abs(Math.sin(rotation))*thickness
      const extentY=Math.abs(Math.sin(rotation))*length+Math.abs(Math.cos(rotation))*thickness
      const left=minX+extentX,right=maxX-extentX,bottom=minY+extentY,top=maxY-extentY
      const travelX=(right-left)*(broad?.23+.46*rng():.38+.45*rng())*(.64+.36*depth)
      const travelY=(top-bottom)*(broad?.24+.48*rng():.30+.46*rng())*(.67+.33*depth)
      const startX=left+travelX+(broad?(i+.3+.4*rng())/count:rng())*(right-left-travelX)
      const startY=bottom+travelY+(broad?((i*3)%count+.25+.5*rng())/count:rng())*(top-bottom-travelY)
      const cycle=broad?3.8+4.8*rng():4.6+6.0*rng()
      const flight=(1.9-.7*depth)*(.86+.26*rng())*(broad?1.62:1)
      meteors.push({cycle,flight,offset:(i/count+rng()*.09)%1,depth,rotation,length,thickness,left,right,bottom,top,
        startX,startY,endX:startX-travelX,endY:startY-travelY,brightness:.56+.38*rng()})
      tint.setX(i,rng()*.7)
    }
    const pose=new THREE.Object3D()
    let time=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))time=frame.time
      for(let i=0;i<count;i++){
        const m=meteors[i]
        const elapsed=unit(m.offset+time/m.cycle)*m.cycle
        // All instances remain within their reserved area even while invisible.
        const phase=THREE.MathUtils.clamp(elapsed/m.flight,0,1)
        const x=THREE.MathUtils.lerp(m.startX,m.endX,phase)
        const y=THREE.MathUtils.lerp(m.startY,m.endY,phase)
        pose.position.set(x,y,.72+.18*m.depth)
        pose.rotation.set(0,0,m.rotation)
        pose.scale.set(m.length,m.thickness,1)
        pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
        const envelope=THREE.MathUtils.smoothstep(phase,0,.16)*(1-THREE.MathUtils.smoothstep(phase,.74,1))
        illumination.setX(i,envelope*m.brightness)
      }
      mesh.instanceMatrix.needsUpdate=true;illumination.needsUpdate=true
    }
    update({time:0,delta:0,motion:true})
    // Host cleanup owns all reachable mesh, geometry and material resources.
    return {group,update}
  }
} satisfies EffectAsset

