import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

const vertexShader=/* glsl */`
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const fragmentShader=/* glsl */`
varying vec2 vUv;
uniform float uLines;
uniform float uGain;
uniform float uSweep;
uniform float uOffset;
uniform float uColorPhase;
uniform vec3 uCool;
uniform vec3 uWarm;
void main(){
  // Stationary CRT-inspired rows with continuous subpixel smoothing. Unlike
  // a single moving laser, the entire field of delicate rows is always present.
  float coord=vUv.y*uLines+uOffset;
  float d=abs(fract(coord)-.5);
  float aa=clamp(fwidth(coord),.015,.24);
  float filament=1.-smoothstep(.075,.075+aa,d);
  // Suppress high-frequency detail at extreme zoom-out instead of aliasing.
  filament*=1.-smoothstep(.27,.74,fwidth(coord));
  float y=vUv.y-uSweep;
  float band=exp(-y*y*26.);
  float across=smoothstep(.035,.14,vUv.x)*(1.-smoothstep(.86,.965,vUv.x));
  float ends=smoothstep(.018,.09,vUv.y)*(1.-smoothstep(.91,.982,vUv.y));
  // A broad slowly traveling envelope only gently changes existing row contrast.
  float opacity=clamp(across*ends*(filament*(.047+.065*band)+.018*band),0.,.14);
  vec3 tint=mix(uCool,uWarm,.33+.20*sin(uColorPhase+vUv.y*.9));
  tint=mix(tint,vec3(.71,.84,.87),band*.14);
  gl_FragColor=vec4(tint,min(.26,opacity*uGain));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

const tau=Math.PI*2
function seeded(seed:number){
  let s=(seed^0xb739e16c)>>>0
  return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
}
export default {
  kind:'effect',id:'scanlines',title:'Scanlines',
  create(ctx){
    const group=new THREE.Group()
    group.name='scanlines'
    const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||
       w<.05||h<.05||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const rng=seeded(ctx.seed^(ctx.mode==='back'?0x31a87b4e:0))
    const wide=w>5&&h>3,period=(wide?14:26)+8*rng(),colorPeriod=43+10*rng()
    const phase=tau*rng(),colorPhase=tau*rng()
    const lines=Math.round(THREE.MathUtils.clamp(h*.94*(ctx.mobile?8.0:12.5),4,ctx.mobile?32:56))
    const geometry=new THREE.PlaneGeometry(w*.94,h*.94)
    const material=new THREE.ShaderMaterial({
      vertexShader,fragmentShader,
      uniforms:{
        uGain:{value:wide?1.8:1},uLines:{value:lines},uSweep:{value:.5},uOffset:{value:rng()},
        uColorPhase:{value:colorPhase},uCool:{value:new THREE.Color('#3D939F')},
        uWarm:{value:new THREE.Color('#9BA5BE')}
      },
      transparent:true,depthWrite:false,depthTest:true,blending:THREE.NormalBlending,
      side:THREE.FrontSide,toneMapped:true
    })
    const mesh=new THREE.Mesh(geometry,material)
    mesh.name='crt-horizontal-filaments'
    mesh.position.set((minX+maxX)/2,(minY+maxY)/2,.77)
    mesh.renderOrder=6
    group.add(mesh)
    let retained=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))retained=frame.time
      // Ease continuously from bottom to top and back. Minimum cycle is 26
      // seconds, and the row positions themselves never change or blink.
      const t=tau*((retained%period)/period)+phase
      material.uniforms.uSweep.value=.50+.38*Math.sin(t)
      material.uniforms.uColorPhase.value=tau*((retained%colorPeriod)/colorPeriod)+colorPhase
    }
    update({time:0,delta:0,motion:true})
    // Core group traversal owns both geometry and material.
    return {group,update}
  }
} satisfies EffectAsset
