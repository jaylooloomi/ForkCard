import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

const vertexShader = /* glsl */ `
attribute float aAcross;
attribute float aTrail;
attribute float aHue;
varying float vAcross;
varying float vTrail;
varying float vHue;
void main() {
  vAcross=aAcross;vTrail=aTrail;vHue=aHue;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader = /* glsl */ `
uniform float uClock;
varying float vAcross;
varying float vTrail;
varying float vHue;
void main(){
  // Soft coloured luminous ribbon with a narrow light-bearing core.
  // Normal alpha blending keeps a white background from becoming blown out.
  float edge=1.-smoothstep(.58,1.,abs(vAcross));
  float core=exp(-vAcross*vAcross*24.);
  float tail=smoothstep(0.,.32,vTrail);
  float tip=1.-smoothstep(.94,1.,vTrail);
  float phase=6.2831853*(vHue+.20*vTrail+.018*uClock);
  vec3 spectrum=.50+.43*cos(phase+vec3(0.,2.0944,4.18879));
  vec3 color=mix(spectrum,vec3(.86,.94,1.),.22*core);
  float opacity=clamp((.23*edge+.19*core)*tail*tip,0.,.42);
  gl_FragColor=vec4(color,opacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

const tau=Math.PI*2
function seeded(seed:number){
  let s=(seed^0xcb47fa2d)>>>0
  return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}
}

type Ribbon={phase:number;period:number;span:number;rx:number;ry:number;tilt:number;
  drift:number;hue:number;depth:number;halfWidth:number}

export default {
  kind:'effect',id:'neon-trails',title:'Neon Trails',
  create(ctx){
    const group=new THREE.Group();group.name='neon-trails'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||w<.06||h<.06||ctx.width<=0||ctx.height<=0)
      return {group,update(){}}
    const random=seeded(ctx.seed^(ctx.mode==='back'?0x1bc8e59f:0))
    const wide=w>5&&h>3,count=wide?(ctx.mobile?3:4):(ctx.mobile?2:3),steps=ctx.mobile?48:64
    const stride=(steps+1)*2,vertices=count*stride
    const positions=new Float32Array(vertices*3),across=new Float32Array(vertices)
    const trail=new Float32Array(vertices),hue=new Float32Array(vertices),indices=new Uint16Array(count*steps*6)
    const geometry=new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage))
    geometry.setAttribute('aAcross',new THREE.BufferAttribute(across,1))
    geometry.setAttribute('aTrail',new THREE.BufferAttribute(trail,1))
    geometry.setAttribute('aHue',new THREE.BufferAttribute(hue,1))
    let k=0
    const ribbons:Ribbon[]=[]
    const centerX=(minX+maxX)/2,centerY=(minY+maxY)/2
    const half=Math.min(w,h,ctx.width*.3)
    for(let r=0;r<count;r++){
      ribbons.push({
        phase:tau*(r/count+.10*random()),period:(wide?15:23)+random()*8,
        span:(wide?2.10:1.60)+.38*random(),rx:w*((wide?.41:.39)-.055*r),ry:h*((wide?.425:.41)-.056*r),
        tilt:.055*(random()-.5),drift:.025+random()*.018,
        hue:(.14+r*.35+.07*random())%1,depth:.75+.025*r,
        halfWidth:half*((wide?.036:.025)+.007*random())
      })
      for(let i=0;i<=steps;i++){
        const v=r*stride+i*2
        across[v]=-1;across[v+1]=1
        trail[v]=trail[v+1]=i/steps
        hue[v]=hue[v+1]=ribbons[r].hue
        if(i<steps){indices[k++]=v;indices[k++]=v+2;indices[k++]=v+1;
          indices[k++]=v+1;indices[k++]=v+2;indices[k++]=v+3}
      }
    }
    geometry.setIndex(new THREE.BufferAttribute(indices,1))
    const material=new THREE.ShaderMaterial({
      vertexShader,fragmentShader,uniforms:{uClock:{value:0}},
      transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,
      toneMapped:true,blending:THREE.NormalBlending
    })
    material.forceSinglePass=true
    const mesh=new THREE.Mesh(geometry,material);mesh.name='flowing-neon-ribbons'
    mesh.frustumCulled=false;mesh.renderOrder=7;group.add(mesh)
    let lastTime=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))lastTime=frame.time
      // Periodic positive modulo preserves full-cycle continuity, including rewind.
      material.uniforms.uClock.value=((lastTime%1000)+1000)%1000
      for(let r=0;r<count;r++){
        const s=ribbons[r],head=s.phase+tau*(lastTime%s.period)/s.period
        const slow=tau*(lastTime%47)/47+r*1.3
        for(let i=0;i<=steps;i++){
          const u=i/steps,t=head-s.span*(1-u)
          // Nest lightly deformed elliptical perimeter loops. The inset
          // includes the full ribbon width even in very narrow card regions.
          const scaleX=1+s.drift*Math.sin(2*t+slow)
          const scaleY=1+s.drift*Math.cos(3*t-slow)
          const x=centerX+s.rx*Math.cos(t)*scaleX
          const y=centerY+s.ry*Math.sin(t)*scaleY
          const dx=s.rx*(-Math.sin(t)*scaleX+Math.cos(t)*2*s.drift*Math.cos(2*t+slow))
          const dy=s.ry*(Math.cos(t)*scaleY-Math.sin(t)*3*s.drift*Math.sin(3*t-slow))
          const len=Math.hypot(dx,dy)||1
          const nx=-dy/len,ny=dx/len
          const taper=.08+.92*Math.pow(Math.sin(Math.PI*u),.58)
          const width=s.halfWidth*taper
          const z=s.depth+s.tilt*Math.sin(t+slow)
          const a=(r*stride+i*2)*3
          positions[a]=x-nx*width;positions[a+1]=y-ny*width;positions[a+2]=z
          positions[a+3]=x+nx*width;positions[a+4]=y+ny*width;positions[a+5]=z
        }
      }
      geometry.getAttribute('position').needsUpdate=true
    }
    update({time:0,delta:0,motion:true})
    return {group,update}
  }
} satisfies EffectAsset

