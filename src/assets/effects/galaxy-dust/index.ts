import * as THREE from 'three'
import type { AssetFrame, EffectAsset } from '../../contract'

// A single transparent procedural plane contains a miniature, two-armed
// logarithmic spiral. The dust and the stellar distribution are both sampled
// in the rotating galaxy coordinate system, so they move as one image.
const vertexShader = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`
const fragmentShader = /* glsl */ `
uniform float uPhase;
uniform float uSeed;
uniform vec3 uTeal;
uniform vec3 uViolet;
uniform vec3 uIvory;
varying vec2 vUv;

float hash(vec2 p){
  p=fract(p*vec2(.1031,.11369)+vec2(uSeed*.071,uSeed*.103));
  p+=dot(p,p.yx+31.32);
  return fract((p.x+p.y)*p.x);
}
float noise(vec2 p){
  vec2 i=floor(p),t=fract(p);
  t=t*t*(3.0-2.0*t);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),t.x),
             mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),t.x),t.y);
}
float densityNoise(vec2 p){
  float x=.66*noise(p)+.27*noise(p*2.17+vec2(13.7,8.3));
#ifndef LIGHT_GALAXY
  x+=.07*noise(p*4.31+vec2(7.1,18.9));
#endif
  return x;
}
void main(){
  // Ellipse only in the reserved safe rectangle. Principal axis precesses
  // gently in its own coordinates; no camera-facing quad rotation required.
  vec2 q=(vUv-.5)*2.;
  float edge=(1.-smoothstep(.83,1.06,length(q)));
  float angle=.33+.18*sin(uPhase);
  mat2 view=mat2(cos(angle),-sin(angle),sin(angle),cos(angle));
  vec2 p=view*q; p.y*=1.23;
  float r=length(p);
  float theta=atan(p.y,p.x);
  // A logarithmic spiral naturally wraps by ~1.4 turns from the core to
  // the rim. The two arms have soft, narrow ridges and diffuse outskirts.
  float a=theta-1.55*log(max(r,.06))+.52*sin(uPhase);
  float ridge=pow(.5+.5*cos(2.*a),4.5);
  float outskirts=pow(.5+.5*cos(2.*a),1.7);
  float field=(1.-smoothstep(.72,1.,r));
  float radial=exp(-r*1.30)*field;
  float n=densityNoise(p*9.7+vec2(11.3,18.6));
  float dust=radial*(.07+.64*ridge+.29*outskirts)*smoothstep(.12,.87,n);
  float nucleus=exp(-r*r*26.)*.43;
  // Sparse stellar pinpoints, advected with the arms rather than flickering.
  // The two-arm bias and radial envelope prevent the appearance of generic
  // randomly floating particles. Hash jitter places one sub-grid star per cell.
#ifdef LIGHT_GALAXY
  float cells=20.;
#else
  float cells=29.;
#endif
  vec2 stellar=p*cells+vec2(uSeed*.13,uSeed*.17);
  vec2 cell=floor(stellar),uv=fract(stellar)-.5;
  float code=hash(cell+vec2(4.1,8.5));
  vec2 offset=(vec2(hash(cell+vec2(17.2,3.7)),hash(cell+vec2(8.3,29.1)))-.5)*.52;
  float d=length(uv-offset);
  float core=exp(-d*d*160.);
  float halo=exp(-d*d*22.)*.13;
  float starMask=step(.82,code)*(.19+.81*ridge)*radial;
  float stars=(core+halo)*starMask*.43;
  float alpha=min(edge*(dust*.65+nucleus+stars),.59);
  if(alpha<.003)discard;
  vec3 tint=mix(uTeal,uViolet,smoothstep(.25,.74,n));
  tint=mix(tint,uIvory,clamp(nucleus*1.9+stars*1.2,0.,.78));
  gl_FragColor=vec4(tint,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

const period=126
const tau=Math.PI*2
function seeded(seed:number,back:boolean){
  let n=((seed>>>0)^(back?0x713bc091:0xa455629f))>>>0
  n=Math.imul(n^(n>>>16),0x7feb352d)>>>0
  n=Math.imul(n^(n>>>15),0x846ca68b)>>>0
  return ((n^(n>>>16))>>>0)/4294967296*113+.1
}

export default {
  kind:'effect',id:'galaxy-dust',title:'Galaxy Dust',
  create(ctx){
    const group=new THREE.Group()
    group.name='galaxy-dust'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||
       w<.05||h<.05||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const pad=Math.min(w,h)*.025
    const geo=new THREE.PlaneGeometry(w-pad*2,h-pad*2)
    const mat=new THREE.ShaderMaterial({
      uniforms:{
        uPhase:{value:0},
        uSeed:{value:seeded(ctx.seed,ctx.mode==='back')},
        uTeal:{value:new THREE.Color('#176c72')},
        uViolet:{value:new THREE.Color('#74618e')},
        uIvory:{value:new THREE.Color('#e6d8b8')}
      },
      defines:ctx.mobile?{LIGHT_GALAXY:1}:{},
      vertexShader,fragmentShader,transparent:true,depthWrite:false,depthTest:true,
      blending:THREE.NormalBlending,side:THREE.FrontSide
    })
    const plane=new THREE.Mesh(geo,mat)
    plane.name='two-arm-spiral-dust';plane.renderOrder=5
    plane.position.set((minX+maxX)/2,(minY+maxY)/2,.78)
    group.add(plane)
    let phase=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))
        phase=(((frame.time%period)+period)%period)/period*tau
      mat.uniforms.uPhase.value=phase
    }
    // Group traversal owns geometry/material; there are no external textures,
    // animations, subscriptions or resources beyond this single mesh.
    return {group,update}
  }
} satisfies EffectAsset
