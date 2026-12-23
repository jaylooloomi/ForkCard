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
uniform float uScan;
uniform float uGain;
uniform float uDirection;
uniform float uSpot;
uniform float uHorizontal;
uniform float uCore;
uniform float uTrail;
uniform float uSpotWidth;
uniform vec3 uTint;
void main(){
  // Travel along the longest free dimension. The perpendicular segment
  // never extends beyond the reserved region.
  float travel=mix(vUv.x,vUv.y,uHorizontal);
  float across=mix(vUv.y,vUv.x,uHorizontal);
  float d=travel-uScan;
  float core=exp(-pow(d/uCore,2.));
  float halo=exp(-pow(d/(uCore*5.4),2.));
  float behind=d*uDirection;
  float tail=exp(-pow(d/uTrail,2.))*(
    .5-.5*(2./(1.+exp(clamp(-2.*behind/(uCore*2.),-30.,30.)))-1.));
  float endFade=smoothstep(.035,.145,across)*
    (1.-smoothstep(.855,.965,across));
  float spot=exp(-pow(d/(uCore*3.),2.)
    -pow((across-uSpot)/uSpotWidth,2.));
  // A single soft scanner point and narrow cyan optical line.
  // Normal-alpha and a hard opacity ceiling keep the accent understated.
  float a=clamp(endFade*(.19*core+.065*halo+.060*tail+.125*spot),0.,.34);
  vec3 rgb=mix(uTint,vec3(.78,.94,1.),clamp(.52*core+.25*spot,0.,.8));
  gl_FragColor=vec4(rgb,min(.52,a*uGain));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

const tau=Math.PI*2
function seeded(seed:number){
  let s=(seed^0x45f2d8a1)>>>0
  return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}
}

export default {
  kind:'effect',id:'laser-sweep',title:'Laser Sweep',
  create(ctx){
    const group=new THREE.Group();group.name='laser-sweep'
    const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||
      w<.06||h<.06||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const horizontal=h>=w
    const rng=seeded(ctx.seed^(ctx.mode==='back'?0x19f27bca:0))
    const wide=w>5&&h>3,period=(wide?10:18)+6*rng(),phase=tau*rng(),spotPhase=tau*rng()
    const tint=new THREE.Color().setRGB(.12+.04*rng(),.52+.09*rng(),.67+.10*rng())
    const travelSize=(horizontal?h:w)*.94
    const crossSize=(horizontal?w:h)*.94
    const core=THREE.MathUtils.clamp((wide?.025:.007)/travelSize,wide?.004:.0021,.016)
    const trail=THREE.MathUtils.clamp(.105/travelSize,.035,.12)
    const spotWidth=THREE.MathUtils.clamp(.035/crossSize,.021,.13)
    const geometry=new THREE.PlaneGeometry(w*.94,h*.94)
    const material=new THREE.ShaderMaterial({
      vertexShader,fragmentShader,
      uniforms:{uGain:{value:wide?1.5:1},uScan:{value:.5},uDirection:{value:0},uSpot:{value:.5},
        uHorizontal:{value:horizontal?1:0},uCore:{value:core},
        uTrail:{value:trail},uSpotWidth:{value:spotWidth},uTint:{value:tint}},
      transparent:true,depthWrite:false,depthTest:true,toneMapped:true,
      blending:THREE.NormalBlending,side:THREE.DoubleSide
    })
    material.forceSinglePass=true
    const mesh=new THREE.Mesh(geometry,material)
    mesh.name='optical-scan-strip';mesh.position.set((minX+maxX)/2,(minY+maxY)/2,.77)
    mesh.renderOrder=7;group.add(mesh)
    let retained=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))retained=frame.time
      const t=tau*((retained%period)/period)+phase
      // Smooth bidirectional sweep with zero velocity at the turnarounds.
      material.uniforms.uScan.value=.5+(wide?.40:.32)*Math.sin(t)
      material.uniforms.uDirection.value=Math.cos(t)
      material.uniforms.uSpot.value=.51+.18*Math.sin(tau*(retained%43)/43+spotPhase)
    }
    update({time:0,delta:0,motion:true})
    return {group,update}
  }
} satisfies EffectAsset

