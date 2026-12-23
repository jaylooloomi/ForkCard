import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`
const fragmentShader = /* glsl */ `
uniform float uPhase;
uniform float uSeed;
uniform vec2 uAspect;
uniform vec3 uDeep;
uniform vec3 uAquamarine;
uniform vec3 uFoam;
varying vec2 vUv;

// Sum travelling Gerstner-like height waves; slope and curvature are
// analytic, avoiding extra fragment texture samples and derivative cost.
void wave(in vec2 p,in vec2 dir,in float frequency,in float amplitude,
          in float speed,in float seed,inout float height,
          inout vec2 slope,inout float curvature){
  float arg=dot(dir,p)*frequency - speed*uPhase + seed;
  float s=sin(arg);
  float c=cos(arg);
  height+=amplitude*s;
  slope+=amplitude*frequency*c*dir;
  curvature-=amplitude*frequency*frequency*s;
}
void main(){
  vec2 uv=vUv;
  vec2 p=(uv-.5)*uAspect;
  float height=0.0;
  vec2 slope=vec2(0.0);
  float curvature=0.0;
  // Nonparallel swells and capillary waves: the crest network migrates
  // rather than translating a repeating image or sliding a layer of mist.
  wave(p,vec2(.940,.341),12.0,.026,1.0,uSeed,height,slope,curvature);
  wave(p,vec2(-.416,.909),19.0,.013,2.0,uSeed*1.73+.9,height,slope,curvature);
  wave(p,vec2(.530,-.848),30.0,.007,3.0,uSeed*.63+2.1,height,slope,curvature);
#ifndef LIGHT_RIPPLES
  wave(p,vec2(-.978,.209),43.0,.003,4.0,uSeed*1.13+3.7,height,slope,curvature);
#endif
  vec3 normal=normalize(vec3(-slope.x,-slope.y,1.0));
  float fresnel=pow(1.0-clamp(normal.z,0.0,1.0),2.0);
  vec3 lightHalf=normalize(vec3(-.37,.46,1.5));
  float glint=pow(max(dot(normal,lightHalf),0.0),24.0);
  // Bright sinuous convergences of differently oriented waves read as
  // light focused through the moving surface. The crest/curvature gate
  // suppresses flat patches and troughs, avoiding a flat bright overlay.
  float crest=smoothstep(.009,.031,height);
  float caustic=smoothstep(1.9,8.5,-curvature);
  float network=crest*caustic;
  float veil=smoothstep(.045,.19,uv.x)*(1.0-smoothstep(.81,.955,uv.x))
             *smoothstep(.025,.15,uv.y)*(1.0-smoothstep(.85,.975,uv.y));
  float tilt=clamp(.5+.41*normal.y+.24*normal.x,0.0,1.0);
  vec3 water=mix(uDeep,uAquamarine,tilt);
  water=mix(water,uFoam,min(.80,.67*network+.18*glint+.11*fresnel));
  float alpha=veil*clamp(.065+.13*network+.11*glint+.08*fresnel,0.0,.38);
  if(alpha<.004) discard;
  gl_FragColor=vec4(water,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
const period=13.8
const tau=2*Math.PI

function seedPhase(seed:number,back:boolean){
  let n=((seed>>>0)^(back?0x79da44e7:0x6cf09d33))>>>0
  n=Math.imul(n^(n>>>16),0x7feb352d)>>>0
  n=Math.imul(n^(n>>>15),0x846ca68b)>>>0
  n=(n^(n>>>16))>>>0
  return n/4294967296*tau
}

export default {
  kind:'effect',id:'ocean-ripples',title:'Ocean Ripples',
  create(ctx){
    const group=new THREE.Group()
    group.name='ocean-ripples'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||
      w<.075||h<.075||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const pad=Math.min(w,h)*.025
    const ww=w-2*pad,hh=h-2*pad
    const unit=Math.min(ww,hh)
    const geo=new THREE.PlaneGeometry(ww,hh)
    const mat=new THREE.ShaderMaterial({
      uniforms:{
        uPhase:{value:0},uSeed:{value:seedPhase(ctx.seed,ctx.mode==='back')},
        uAspect:{value:new THREE.Vector2(Math.min(ww/unit,3.5),Math.min(hh/unit,3.5))},
        uDeep:{value:new THREE.Color('#29758b')},
        uAquamarine:{value:new THREE.Color('#79c5c4')},
        uFoam:{value:new THREE.Color('#d4f2e8')}
      },
      defines:ctx.mobile?{LIGHT_RIPPLES:1}:{},
      vertexShader,fragmentShader,
      transparent:true,depthWrite:false,depthTest:true,
      blending:THREE.NormalBlending,side:THREE.FrontSide
    })
    const plane=new THREE.Mesh(geo,mat)
    plane.name='crossing-water-crests';plane.renderOrder=5
    plane.position.set((minX+maxX)/2,(minY+maxY)/2,.78)
    group.add(plane)
    let phase=0
    return {group,update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))
        phase=(((frame.time%period)+period)%period)/period*tau
      mat.uniforms.uPhase.value=phase
    }}
  }
} satisfies EffectAsset
