import * as THREE from 'three'
import type { AssetFrame, EffectAsset } from '../../contract'

// Soft shafts converge at a single off-plane light source. Angular penumbra
// spreads naturally with distance; seeded suspended dust modulates their
// optical density, rather than drawing a moving line or flashing pixels.
const vertexShader = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`
const fragmentShader = /* glsl */ `
uniform float uSeed;
uniform float uPhase;
uniform vec3 uWarm;
uniform vec3 uCool;
varying vec2 vUv;

float hash(vec2 p){
  p=fract(p*vec2(.1031,.11369)+vec2(uSeed*.071,uSeed*.103));
  p+=dot(p,p.yx+31.32);
  return fract((p.x+p.y)*p.x);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
             mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
}
float beam(float angular,float axis,float width){
  float x=abs(angular-axis)/width;
  float center=exp(-x*x*2.7);
  float feather=1.-smoothstep(.28,1.72,x);
  return center*.66+feather*.34;
}
void main(){
  // All shafts share a point just above and left of the inset region. The
  // fan is angled in card-local UV, rather than changing the mesh bounds.
  vec2 source=vec2(-.23+.032*sin(uPhase),1.20+.012*cos(uPhase));
  vec2 d=vUv-source;
  float travel=max(-d.y,.05);
  float angular=d.x/travel;
  float sway=.044*sin(uPhase+.21*sin(uPhase*2.));
  float a=beam(angular,.37+sway,.090);
  float b=beam(angular,.69+sway,.125);
  float c=beam(angular,1.035+sway,.082);
#ifndef MOBILE_RAYS
  float fine=beam(angular,.835+sway,.028)*.27;
#else
  float fine=0.;
#endif
  // The non-emissive dust field moves very slowly and remains spatially
  // correlated; neither brightness nor visibility is randomly toggled.
  vec2 p=vUv*vec2(9.,16.)+vec2(.14*sin(uPhase),.20*cos(uPhase));
  float dust=.73+.27*noise(p);
  float hazy=.74+.26*noise(vUv*vec2(3.7,5.1)+vec2(12.,9.));
  float attenuation=exp(-travel*.67);
  float shaft=(a*.82+b+c*.57+fine)*attenuation*dust*hazy;
  float halo=beam(angular,.68+sway,.37)*.055*attenuation;
  vec2 edge=smoothstep(vec2(.0),vec2(.10,.095),vUv)*
            (1.-smoothstep(vec2(.90,.88),vec2(1.),vUv));
  float alpha=min(edge.x*edge.y*(shaft*.55+halo),.46);
  if(alpha<.002)discard;
  vec3 tint=mix(uWarm,uCool,clamp(.16+.50*c+.17*fine+.20*vUv.x,0.,.88));
  gl_FragColor=vec4(tint,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

const PERIOD=112
const TAU=Math.PI*2
function seeded(seed:number,back:boolean){
  let n=((seed>>>0)^(back?0x95265c91:0xa4bb817c))>>>0
  n=Math.imul(n^(n>>>16),0x7feb352d)>>>0
  n=Math.imul(n^(n>>>15),0x846ca68b)>>>0
  return ((n^(n>>>16))>>>0)/4294967296*113+.1
}
export default {
  kind:'effect',id:'light-rays',title:'Light Rays',
  create(ctx){
    const group=new THREE.Group()
    group.name='light-rays'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||
       w<.05||h<.05||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const pad=Math.min(w,h)*.025
    const mat=new THREE.ShaderMaterial({
      uniforms:{
        uPhase:{value:0},uSeed:{value:seeded(ctx.seed,ctx.mode==='back')},
        uWarm:{value:new THREE.Color('#f1d29d')},uCool:{value:new THREE.Color('#b8d8f4')}
      },
      defines:ctx.mobile?{MOBILE_RAYS:1}:{},vertexShader,fragmentShader,
      transparent:true,depthWrite:false,depthTest:true,blending:THREE.NormalBlending,
      side:THREE.FrontSide
    })
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(w-pad*2,h-pad*2),mat)
    plane.name='volumetric-light-fan';plane.renderOrder=5
    plane.position.set((minX+maxX)/2,(minY+maxY)/2,.78)
    group.add(plane)
    let phase=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))phase=(((frame.time%PERIOD)+PERIOD)%PERIOD)/PERIOD*TAU
      mat.uniforms.uPhase.value=phase
    }
    return {group,update}
  }
} satisfies EffectAsset
