import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

// Blue-black pigment suspended in water. An angular/radial advection
// field rolls broad feathery pigment sheets into calligraphic tendrils.
// Unlike an emitter, no new material rises continuously from a source.
const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}
`

const fragmentShader = /* glsl */ `
uniform float uPhase;
uniform float uSeed;
uniform vec2 uMetric;
uniform vec3 uWash;
uniform vec3 uInk;
varying vec2 vUv;

float hash(vec2 p) {
  vec2 q = fract(p * vec2(.1031, .11369) + uSeed * .013);
  q += dot(q, q.yx + 31.32);
  return fract(q.x * q.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1.,0.)), f.x),
             mix(hash(i+vec2(0.,1.)), hash(i+vec2(1.,1.)), f.x), f.y);
}

// Opposing spiral circulation stretches a pigment ribbon into two
// countercurved arms. Periodic deformation and radial thinning keep
// the ink suspended and diffusing rather than emitting smoke or sparks.
vec2 eddy(vec2 uv, vec2 origin, float radius, float handedness, float shift) {
  float t = uPhase * 6.28318530718;
  float theta = t + shift + uSeed * .17;
  vec2 center = origin
    + vec2(.047*sin(theta), .018*cos(theta*2. + .38)) / uMetric;
  vec2 p = (uv-center)*uMetric/radius;
  float r = length(p);
  float angle = atan(p.y, p.x+.000001);
  float softRoll = handedness*(4.9-1.25*r)*log(r+.18);
  float deformed = angle + softRoll + .31*sin(theta+r*5.2)
                  + .16*sin(theta*2.-r*9.7);
  vec2 spun = vec2(cos(deformed),sin(deformed))*r;
  float watery = noise(spun*6.2+vec2(cos(theta),sin(theta))*1.3);
  float edgeGrain = noise(spun*14.+vec2(sin(theta*2.),cos(theta*2.)));
#ifndef INK_LITE
  edgeGrain = .68*edgeGrain+.32*noise(spun*27.+vec2(cos(theta*3.),sin(theta*3.)));
#endif
  float fold = sin(deformed*2.+r*4.1+.52*(watery-.5));
  float band = exp(-fold*fold*(5.5+3.8*r));
  float core = exp(-pow((r-.055)/.23,2.));
  float diluted = exp(-pow(r/.77,2.));
  float envelope = 1.-smoothstep(.54,1.07+r*0.0,r+.15*(edgeGrain-.5));
  float rag = smoothstep(.12,.92,watery*.73+edgeGrain*.27);
  float pigmentation = envelope*(.23*core + .69*band*diluted*rag);
  float tone = clamp(.36*core+.76*band*rag,0.,1.);
  return vec2(pigmentation,tone);
}

void main() {
  vec2 uv = vUv;
  vec2 a = eddy(uv, vec2(.48,.28), .48, 1., .7);
  vec2 b = eddy(uv, vec2(.52,.72), .45,-1., 4.02);
  float combined = a.x+b.x;
  float weighted = a.x*a.y+b.x*b.y;
#ifndef INK_LITE
  vec2 c = eddy(uv, vec2(.45,.50), .29, 1., 2.31)*vec2(.58,1.);
  combined += c.x;
  weighted += c.x*c.y;
#endif
  // Dilute to clear water at every edge of the host-reserved strip.
  float border = smoothstep(.025,.15,uv.x)*(1.-smoothstep(.85,.975,uv.x))
               *smoothstep(.018,.095,uv.y)*(1.-smoothstep(.905,.982,uv.y));
  float alpha = min(.32,border*(1.-exp(-combined*1.35)));
  if(alpha<.002) discard;
  float pigment=clamp(weighted/(combined+.0001),0.,1.);
  gl_FragColor=vec4(mix(uWash,uInk,pigment),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

const PERIOD = 76
function seedFor(seed:number,face:'front'|'back') {
  let s=((seed>>>0)^(face==='back'?0xbe7194b7:0x25ad4eb1))>>>0
  s=Math.imul(s^(s>>>16),0x7feb352d)>>>0
  s=Math.imul(s^(s>>>15),0x846ca68b)>>>0
  return ((s^(s>>>16))>>>0)/4294967296*95+.37
}

export default {
  kind:'effect',
  id:'ink-swirls',
  title:'Ink Swirls',
  create(ctx) {
    const group=new THREE.Group()
    group.name='ink-swirls'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)
      || w<.05 || h<.05 || ctx.width<=0 || ctx.height<=0)
      return {group,update(){}}
    const pad=.021*Math.min(w,h)
    const width=w-2*pad,height=h-2*pad
    const scale=Math.min(width,height)
    const geometry=new THREE.PlaneGeometry(width,height)
    const material=new THREE.ShaderMaterial({
      vertexShader,fragmentShader,
      defines:ctx.mobile?{INK_LITE:1}:{},
      uniforms:{
        uPhase:{value:0},uSeed:{value:seedFor(ctx.seed,ctx.mode)},
        uMetric:{value:new THREE.Vector2(width/scale,height/scale)},
        uWash:{value:new THREE.Color('#9daebb')},
        uInk:{value:new THREE.Color('#30435b')}
      },
      transparent:true,depthWrite:false,depthTest:true,
      blending:THREE.NormalBlending,side:THREE.FrontSide
    })
    const mesh=new THREE.Mesh(geometry,material)
    mesh.name='diffusing-pigment-eddies'
    mesh.position.set((minX+maxX)/2,(minY+maxY)/2,.78)
    mesh.renderOrder=5
    group.add(mesh)
    let phase=0
    function update(frame:AssetFrame) {
      if(frame.motion&&Number.isFinite(frame.time))
        phase=((frame.time%PERIOD+PERIOD)%PERIOD)/PERIOD
      material.uniforms.uPhase.value=phase
    }
    // Geometry and material are reachable and are released by host disposeArt.
    return {group,update}
  }
} satisfies EffectAsset
