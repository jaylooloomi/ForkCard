import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

const tau=Math.PI*2
const vertexShader=/* glsl */`
attribute float aAcross;
attribute float aTheta;
attribute vec3 aTint;
varying float vAcross;
varying float vTheta;
varying vec3 vTint;
void main(){
  vAcross=aAcross;vTheta=aTheta;vTint=aTint;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader=/* glsl */`
varying float vAcross;
varying float vTheta;
varying vec3 vTint;
void main(){
  // A complete, softly lit trajectory, not a moving streak. Constant luminance
  // and bounded opacity keep the tiny line unobtrusive on a pale card.
  float halo=1.-smoothstep(.44,1.,abs(vAcross));
  float core=exp(-vAcross*vAcross*22.);
  float nuance=.88+.12*cos(vTheta);
  gl_FragColor=vec4(mix(vTint,vec3(.88,.98,1.),.20*core),clamp((.21*halo+.23*core)*nuance,0.,.44));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
function rng(seed:number){
  let n=(seed^0xb2e4c186)>>>0
  return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}
}
type Orbit={phase:number;period:number;roll:number;tilt:number;precession:number;rx:number;ry:number;depth:number;color:THREE.Color;speed:number}

export default {
  kind:'effect',id:'orbital-rings',title:'Orbital Rings',
  create(ctx){
    const group=new THREE.Group();group.name='orbital-rings'
    const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||w<.06||h<.06||ctx.width<=0||ctx.height<=0)
      return {group,update(){}}
    const random=rng(ctx.seed^(ctx.mode==='back'?0x46eab109:0))
    const wide=w>5&&h>3,count=wide?(ctx.mobile?3:4):(ctx.mobile?2:3),steps=ctx.mobile?48:72,span=(steps+1)*2
    const pos=new Float32Array(count*span*3),across=new Float32Array(count*span)
    const theta=new Float32Array(count*span),tints=new Float32Array(count*span*3)
    const indices=new Uint16Array(count*steps*6)
    const geometry=new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage))
    geometry.setAttribute('aAcross',new THREE.BufferAttribute(across,1))
    geometry.setAttribute('aTheta',new THREE.BufferAttribute(theta,1))
    geometry.setAttribute('aTint',new THREE.BufferAttribute(tints,3))
    const half=Math.min(w,h),cx=(minX+maxX)/2,cy=(minY+maxY)/2
    const tones=['#6495bc','#b39acb','#8db6ac','#d6a26d']
    const orbits:Orbit[]=[]
    let ix=0
    for(let k=0;k<count;k++){
      const o={phase:tau*random(),period:(wide?9:13)+7*random(),roll:(k-1)*.51+.11*(random()-.5),
        tilt:(k%2===0?1:-1)*(.52+.19*k),precession:(wide?20:29)+11*random(),rx:(wide?.41:.393)-k*.021,
        ry:.31-k*.013,depth:.80+.028*k,color:new THREE.Color(tones[k]),speed:k%2===0?1:-1}
      orbits.push(o)
      for(let i=0;i<=steps;i++){
        const j=k*span+i*2
        across[j]=-1;across[j+1]=1;theta[j]=theta[j+1]=tau*i/steps
        for(let n=0;n<2;n++){const v=(j+n)*3;tints[v]=o.color.r;tints[v+1]=o.color.g;tints[v+2]=o.color.b}
        if(i<steps){indices[ix++]=j;indices[ix++]=j+2;indices[ix++]=j+1;indices[ix++]=j+1;indices[ix++]=j+2;indices[ix++]=j+3}
      }
    }
    geometry.setIndex(new THREE.BufferAttribute(indices,1))
    const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,transparent:true,
      depthWrite:false,depthTest:true,side:THREE.DoubleSide,blending:THREE.NormalBlending,toneMapped:true})
    material.forceSinglePass=true
    const rings=new THREE.Mesh(geometry,material);rings.name='orbital-trajectories'
    rings.renderOrder=7;rings.frustumCulled=false;group.add(rings)
    const markerGeometry=new THREE.SphereGeometry(1,ctx.mobile?8:12,ctx.mobile?6:8)
    const markerMaterial=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.70,
      depthWrite:false,depthTest:true,blending:THREE.NormalBlending,toneMapped:true})
    const markers=new THREE.InstancedMesh(markerGeometry,markerMaterial,count)
    markers.name='orbital-markers';markers.frustumCulled=false;markers.renderOrder=8;group.add(markers)
    for(let k=0;k<count;k++)markers.setColorAt(k,orbits[k].color.clone().lerp(new THREE.Color('#d6ecf1'),.30))
    if(markers.instanceColor)markers.instanceColor.needsUpdate=true
    const tmp=new THREE.Object3D()
    const p=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3()
    let lastTime=0
    function point(o:Orbit,t:number,roll:number,tilt:number,out:THREE.Vector3){
      // Tilt the closed ring out of the card plane before applying its
      // in-plane orientation; the nonuniform world fit preserves safe bounds.
      const x=o.rx*Math.cos(t),y=o.ry*Math.sin(t)
      const yTilt=y*Math.cos(tilt),zTilt=y*Math.sin(tilt)
      out.set(cx+w*(x*Math.cos(roll)-yTilt*Math.sin(roll)),
        cy+h*(x*Math.sin(roll)+yTilt*Math.cos(roll)),o.depth+half*zTilt*.29)
    }
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))lastTime=frame.time
      for(let k=0;k<count;k++){
        const o=orbits[k],slow=tau*(lastTime%o.precession)/o.precession+o.phase
        const roll=o.roll+.20*Math.sin(slow),tilt=o.tilt+.14*Math.cos(slow)
        const stroke=half*((wide?.020:.015)-.002*k)
        for(let i=0;i<=steps;i++){
          const t=i===steps?0:tau*i/steps
          point(o,t,roll,tilt,p);point(o,t-.002,roll,tilt,a);point(o,t+.002,roll,tilt,b)
          const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy)||1
          const nx=-dy/L*stroke,ny=dx/L*stroke
          const j=(k*span+i*2)*3
          pos[j]=p.x-nx;pos[j+1]=p.y-ny;pos[j+2]=p.z
          pos[j+3]=p.x+nx;pos[j+4]=p.y+ny;pos[j+5]=p.z
        }
        const t=o.phase+o.speed*tau*(lastTime%o.period)/o.period
        point(o,t,roll,tilt,p)
        tmp.position.set(p.x,p.y,p.z+.008*half);tmp.scale.setScalar(half*(wide?.042:.031))
        tmp.updateMatrix();markers.setMatrixAt(k,tmp.matrix)
      }
      geometry.getAttribute('position').needsUpdate=true;markers.instanceMatrix.needsUpdate=true
    }
    update({time:0,delta:0,motion:true})
    return {group,update}
  }
} satisfies EffectAsset
