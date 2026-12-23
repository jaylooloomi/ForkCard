import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

// A miniature auroral sky confined to the host's decoration-only strip.
// Analytic folds and vertical filaments create translucent luminous curtains,
// rather than a rainbow stripe, uniformly glowing particles or a laser beam.
const vertexShader=/* glsl */`
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`
const fragmentShader=/* glsl */`
varying vec2 vUv;
uniform float uPhase;
uniform float uSeed;
uniform vec3 uGreen;
uniform vec3 uTeal;
uniform vec3 uViolet;

vec2 sheet(vec2 uv,float offset,float base,float height,float phaseShift,float amp){
  float phi=uPhase+phaseShift;
  float nx=uv.x;
  // Project a gently folded, meandering sheet into card space. A crowded
  // fold has a brighter ray, as with the line of sight through real aurora.
  float fold=sin(nx*10.5+uSeed+sin(phi)*.75)
       +.38*sin(nx*23.0+offset+cos(phi)*.55);
  float arc=base+.10*sin(nx*4.6+offset+.45*sin(phi))+
    .035*sin(nx*12.0+uSeed*.73+.4*cos(phi))+.022*fold;
  float v=(uv.y-arc)/height;
  float low=smoothstep(-.045,.025,v);
  float high=1.0-smoothstep(.40,1.0,v);
  float len=clamp(v,0.0,1.0);
  // Narrow vertical striations become less contrasted high in the curtain.
  float rayField=sin(nx*88.0+uSeed+fold*1.8+.25*cos(phi))
        *.5+.5;
#ifndef MOBILE_AURORA
  rayField=.72*rayField+.28*(sin(nx*151.0+offset+.9*fold)*.5+.5);
#endif
  float rays=.40+.60*rayField*(1.0-.50*len);
  float foldLight=.67+.33*smoothstep(-.6,1.15,fold);
  float hem=exp(-pow((v-.045)*13.0,2.0));
  float ripple=.89+.11*sin(nx*8.7+cos(phi)*.48+offset);
  float opacity=clamp((low*high*rays*foldLight*.85+hem*.36)*amp*ripple,0.0,1.0);
  return vec2(opacity,len);
}
vec3 hue(float h){
  // Green is strongest at the lower oxygen line; teal and dim violet
  // develop upward through the curtain, rather than lateral rainbow stripes.
  vec3 bottom=mix(uGreen,uTeal,smoothstep(.16,.58,h));
  return mix(bottom,uViolet,smoothstep(.50,.98,h));
}
void main(){
  vec2 uv=vUv;
  float edge=smoothstep(.012,.13,uv.x)*(1.0-smoothstep(.87,.988,uv.x))
            *smoothstep(.012,.06,uv.y)*(1.0-smoothstep(.91,.988,uv.y));
  vec2 a=sheet(uv,1.7,.13,.75,.3,.62);
  vec2 b=sheet(uv,5.9,.28,.65,1.7,.49);
  vec3 c=hue(a.y)*a.x+hue(b.y)*b.x;
  float weight=a.x+b.x;
  float opacity=1.0-(1.0-a.x)*(1.0-b.x);
#ifndef MOBILE_AURORA
  vec2 d=sheet(uv,3.2,.43,.52,3.5,.30);
  c+=hue(d.y)*d.x;
  weight+=d.x;
  opacity=1.0-(1.0-opacity)*(1.0-d.x);
#endif
  // Ordinary alpha blending is intentional: on both dark and light material
  // choices this reads as colored light without clipping white or flashing.
  float alpha=min(.66,opacity*edge);
  if(alpha<.003)discard;
  gl_FragColor=vec4(c/max(weight,.001),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
const period=92
function seeded(seed:number,back:boolean){
  let n=((seed>>>0)^(back?0x768e6bed:0x21416333))>>>0
  n=Math.imul(n^(n>>>15),0x2c1b3c6d)>>>0
  n=Math.imul(n^(n>>>12),0x297a2d39)>>>0
  return ((n^(n>>>15))>>>0)/4294967296*61+1.23
}

export default {
  kind:'effect',id:'aurora',title:'Aurora',
  create(ctx){
    const group=new THREE.Group()
    group.name='aurora'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const width=maxX-minX,height=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||
       width<=.05||height<=.05||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const inset=Math.min(width,height)*.015
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width-2*inset,height-2*inset),new THREE.ShaderMaterial({
      vertexShader,fragmentShader,
      uniforms:{
        uPhase:{value:0},uSeed:{value:seeded(ctx.seed,ctx.mode==='back')},
        uGreen:{value:new THREE.Color('#27d28e')},
        uTeal:{value:new THREE.Color('#278f9b')},
        uViolet:{value:new THREE.Color('#8a6dbf')}
      },
      defines:ctx.mobile?{MOBILE_AURORA:1}:{},
      transparent:true,depthWrite:false,depthTest:true,
      blending:THREE.NormalBlending,side:THREE.FrontSide,
    }))
    mesh.name='folded-aurora-curtains'
    mesh.position.set((minX+maxX)*.5,(minY+maxY)*.5,.78)
    mesh.renderOrder=5
    group.add(mesh)
    let phase=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time)){
        phase=((frame.time%period+period)%period)/period*(Math.PI*2)
      }
      mesh.material.uniforms.uPhase.value=phase
    }
    // Geometry, material and all uniforms are directly reachable by
    // host disposal; no unmanaged texture or per-frame allocation.
    return {group,update}
  }
} satisfies EffectAsset
