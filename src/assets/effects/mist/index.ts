import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

// A narrow, translucent layer of ground-hugging fog, separate from billowing
// clouds or smoke. The silhouette and interior density are derived entirely
// from low-frequency advected procedural noise; no sprites or external images.
const vertexShader = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`
const fragmentShader = /* glsl */ `
uniform float uPhase;
uniform float uSeed;
uniform vec3 uShade;
uniform vec3 uLight;
varying vec2 vUv;

float hash(vec2 p){
  p=fract(p*vec2(.1031,.11369)+uSeed*.019);
  p+=dot(p,p.yx+19.19);
  return fract(p.x*p.y);
}
float noise(vec2 p){
  vec2 i=floor(p);
  vec2 t=fract(p);
  t=t*t*(3.0-2.0*t);
  return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),t.x),
             mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),t.x),t.y);
}
float fogNoise(vec2 p){
  float v=.64*noise(p)+.27*noise(p*2.09+vec2(7.4,12.1));
#ifndef LIGHT_MIST
  v+=.09*noise(p*4.13+vec2(11.9,3.1));
#else
  v+=.045;
#endif
  return v;
}
float wisp(vec2 uv,float height,float spread,float offset,float speed,float phaseShift){
  float phi=uPhase*speed+phaseShift;
  // Periodic two-dimensional domain displacement creates coherent flow
  // without a hard wrap. Broad horizontal variation leaves fine wisps soft.
  vec2 flow=vec2(sin(phi)*.91+sin(2.0*phi)*.18,cos(phi)*.49);
  float curve=(noise(vec2(uv.x*2.6+offset,flow.x+flow.y*.23))-.5)*spread*.68;
  float center=height+curve+.020*sin(uv.x*6.0+phi);
  float across=(uv.y-center)/spread;
  float envelope=exp(-across*across*2.3);
  float density=fogNoise(vec2(uv.x*3.7,uv.y*27.0)+vec2(offset+flow.x,flow.y));
  // Avoid a homogeneous flat gray ribbon: its edges fragment and fade.
  return envelope*smoothstep(.23,.78,density);
}
void main(){
  vec2 uv=vUv;
  float edge=smoothstep(.035,.17,uv.x)*(1.0-smoothstep(.83,.965,uv.x))
            *smoothstep(.025,.12,uv.y)*(1.0-smoothstep(.58,.82,uv.y));
  float low=wisp(uv,.145,.105,2.7,1.0,.7);
  float mid=wisp(uv,.285,.095,18.4,2.0,2.3);
  float far=wisp(uv,.445,.075,38.1,1.0,4.9);
  float alpha=edge*(1.0-(1.0-.36*low)*(1.0-.22*mid)*(1.0-.14*far));
  alpha=min(alpha,.40);
  if(alpha<.003) discard;
  // Desaturated blue-gray density, soft silver-lit edges. Normal alpha
  // blending reads as pale atmosphere instead of a glowing additive effect.
  float tint=smoothstep(.04,.55,low+.6*mid+.3*far);
  vec3 mist=mix(uLight,uShade,tint);
  gl_FragColor=vec4(mist,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

const tau = 2 * Math.PI
const period = 148
function variation(seed:number, back:boolean) {
  let n=((seed>>>0)^(back?0x29476fed:0x41ed3a29))>>>0
  n=Math.imul(n^(n>>>16),0x7feb352d)>>>0
  return (n/4294967296)*113+.17
}

export default {
  kind:'effect',id:'mist',title:'Mist',
  create(ctx){
    const group=new THREE.Group()
    group.name='mist'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||
      w<.05||h<.05||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const pad=Math.min(w,h)*.012
    const geo=new THREE.PlaneGeometry(w-2*pad,h-2*pad)
    const mat=new THREE.ShaderMaterial({
      uniforms:{
        uPhase:{value:0},uSeed:{value:variation(ctx.seed,ctx.mode==='back')},
        uShade:{value:new THREE.Color('#879fae')},
        uLight:{value:new THREE.Color('#dae5e7')}
      },
      defines:ctx.mobile?{LIGHT_MIST:1}:{},
      vertexShader,fragmentShader,transparent:true,depthWrite:false,depthTest:true,
      blending:THREE.NormalBlending,side:THREE.FrontSide
    })
    const plane=new THREE.Mesh(geo,mat)
    plane.name='layered-ground-mist';plane.renderOrder=5
    plane.position.set((minX+maxX)/2,(minY+maxY)/2,.78)
    group.add(plane)
    let phase=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time)){
        phase=(((frame.time%period)+period)%period)/period*tau
      }
      mat.uniforms.uPhase.value=phase
    }
    // Entire shader, geometry and uniforms are reachable by host disposal;
    // no separate callback or unmanaged resources.
    return {group,update}
  }
} satisfies EffectAsset
