import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

// Two upright smoke columns made of advecting, buoyant sheets of density.
// The lower stem is narrow; entrainment broadens it into curling, fading
// lobes. No textures, additive glow, external artwork or screen-wide fog.
const vertexShader = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`

const fragmentShader = /* glsl */ `
uniform float uPhase;
uniform float uSeed;
uniform vec3 uPale;
uniform vec3 uDark;
varying vec2 vUv;

// A periodic vertical lattice allows the upward-flowing noise to wrap
// exactly at the animation period without a density jump.
float hash(vec2 p){
  p.y=mod(p.y,16.);
  p=fract(p*vec2(.1031,.11369)+uSeed*.018);
  p+=dot(p,p.yx+31.32);
  return fract(p.x*p.y);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
             mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
}
float density(vec2 p){
  float n=.66*noise(p)+.25*noise(p*2.+vec2(7.91,3.37));
#ifndef SMOKE_LITE
  n+=.09*noise(p*4.+vec2(13.81,6.22));
#else
  n+=.045;
#endif
  return n;
}
vec2 plume(vec2 uv,float x0,float phaseShift,float weight){
  float y=uv.y;
  float theta=uPhase*6.28318530718+phaseShift;
  // Two independent pressure/shear scales create coherent twisting as
  // the gas rises: vortex deflection strengthens with elevation.
  float drift=(sin(theta-y*12.2)+.34*sin(theta*2.-y*19.7))*.071*y;
  float eddy=(noise(vec2(phaseShift*3.2+y*2.3,y*8.-16.*uPhase))-.5)*.14*y;
  float center=x0+drift+eddy;
  float width=.034+.089*pow(y,.87);
  float dx=(uv.x-center)/width;
  vec2 flow=vec2((uv.x-center)*16.+phaseShift*2.6,
                 y*7.5-16.*uPhase);
  // Shear the advected sheet; the domain is periodic even in the fine
  // density octave, since all vertical scale factors are integers.
  flow.x+=.72*sin(y*17.1-theta)+.25*sin(y*29.2+theta*2.);
  float n=density(flow);
  float edge=exp(-dx*dx*1.55);
  float smallBreak=smoothstep(.21,.76,n);
  float fade=smoothstep(.012,.085,y)*(1.-smoothstep(.46,.985,y));
  float a=edge*smallBreak*fade*weight;
  float shade=smoothstep(.16,.78,n)*.68+.32*clamp(dx*.5+.5,0.,1.);
  return vec2(a,shade);
}
void main(){
  vec2 uv=vUv;
  vec2 left=plume(uv,.29,1.13,.43);
#ifndef SMOKE_LITE
  vec2 right=plume(uv,.71,4.48,.32);
#else
  vec2 right=plume(uv,.72,4.48,.27);
#endif
  // Taper both plume margins to transparent before reaching reserved bounds.
  float border=smoothstep(.018,.115,uv.x)*(1.-smoothstep(.885,.982,uv.x))
               *smoothstep(.005,.04,uv.y)*(1.-smoothstep(.90,.99,uv.y));
  float alpha=min(.42,border*(1.-(1.-left.x)*(1.-right.x)));
  if(alpha<.002) discard;
  float tint=(left.x*left.y+right.x*right.y)/(left.x+right.x+.0001);
  gl_FragColor=vec4(mix(uPale,uDark,tint),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

const period=44
function makeSeed(seed:number,mode:'front'|'back'){
  let v=((seed>>>0)^(mode==='back'?0x9b13d92f:0x4265cda1))>>>0
  v=Math.imul(v^(v>>>16),0x7feb352d)>>>0
  v=Math.imul(v^(v>>>15),0x846ca68b)>>>0
  return ((v^(v>>>16))>>>0)/4294967296*97+.31
}

export default {
  kind:'effect',id:'smoke',title:'Smoke',
  create(ctx){
    const group=new THREE.Group()
    group.name='smoke'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||
       w<.05||h<.05||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const pad=Math.min(w,h)*.018
    const geometry=new THREE.PlaneGeometry(w-2*pad,h-2*pad)
    const material=new THREE.ShaderMaterial({
      uniforms:{
        uPhase:{value:0},uSeed:{value:makeSeed(ctx.seed,ctx.mode)},
        uPale:{value:new THREE.Color('#c9c5be')},
        uDark:{value:new THREE.Color('#606872')}
      },
      defines:ctx.mobile?{SMOKE_LITE:1}:{},
      vertexShader,fragmentShader,transparent:true,
      depthWrite:false,depthTest:true,blending:THREE.NormalBlending,
      side:THREE.FrontSide
    })
    const mesh=new THREE.Mesh(geometry,material)
    mesh.name='two-rising-smoke-plumes'
    mesh.position.set((minX+maxX)/2,(minY+maxY)/2,.78)
    mesh.renderOrder=5
    group.add(mesh)
    let phase=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))
        phase=(((frame.time%period)+period)%period)/period
      material.uniforms.uPhase.value=phase
    }
    // Host disposal owns the visible mesh/material/geometry. No hidden
    // resources, external sprites, or timers are retained.
    return {group,update}
  }
} satisfies EffectAsset
