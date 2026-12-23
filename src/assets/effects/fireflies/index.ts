import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

// A small nocturnal swarm: each insect has a winged silhouette, a soft
// bioluminescent abdomen, and its own rhythm. One instanced draw, procedural
// GLSL, no image assets, no bloom pass and no additional scene lights.
const vertexShader = /* glsl */ `
attribute float aPulse;
attribute float aTemperature;
attribute float aFlutter;
varying vec2 vUv;
varying float vPulse;
varying float vTemperature;
varying float vFlutter;
void main(){
  vUv=uv*2.0-1.0;
  vPulse=aPulse;
  vTemperature=aTemperature;
  vFlutter=aFlutter;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);
}`
const fragmentShader = /* glsl */ `
uniform vec3 lime;
uniform vec3 golden;
uniform vec3 ivory;
uniform vec3 shell;
varying vec2 vUv;
varying float vPulse;
varying float vTemperature;
varying float vFlutter;
float oval(vec2 p,vec2 center,vec2 axes){
  return 1.0-smoothstep(0.85,1.0,length((p-center)/axes));
}
void main(){
  vec2 p=vUv;
  float r=length(p-vec2(0.0,-0.09));
  if(r>=0.91)discard;
  vec3 biolume=mix(lime,golden,vTemperature);
  // Diffuse halo is almost absent in the dark beat of the pulse;
  // smoother than flashing a point light and brighter only at the abdomen.
  float halo=(0.15*exp(-5.4*r*r)+0.40*exp(-28.0*r*r))
       *vPulse*(1.0-smoothstep(0.68,0.91,r));
  float head=oval(p,vec2(0.0,0.235),vec2(0.073,0.068));
  float thorax=oval(p,vec2(0.0,0.085),vec2(0.091,0.125));
  float abdomen=oval(p,vec2(0.0,-0.096),vec2(0.096,0.157));
  float lantern=oval(p,vec2(0.0,-0.15),vec2(0.078,0.075));
  float wingReach=0.11+0.085*vFlutter;
  float wing=oval(p,vec2(-wingReach,0.045),vec2(0.12,0.055))
           +oval(p,vec2(wingReach,0.045),vec2(0.12,0.055));
  float body=max(max(head,thorax),abdomen)*0.78;
  float wingAlpha=min(wing,1.0)*(0.12+0.08*vFlutter);
  float glow=lantern*(0.15+0.84*vPulse);
  float wingOver=wingAlpha*(1.0-halo);
  float bodyOver=body*(1.0-glow);
  float preAlpha=halo*(1.0-wingAlpha)*(1.0-body)*(1.0-glow)+wingOver*(1.0-body)*(1.0-glow)+bodyOver+glow;
  vec3 premul=biolume*halo*(1.0-wingAlpha)*(1.0-body)*(1.0-glow)
       +mix(shell,ivory,0.64)*wingOver*(1.0-body)*(1.0-glow)
       +shell*bodyOver+mix(biolume,ivory,0.31*vPulse)*glow;
  if(preAlpha<0.0001)discard;
  gl_FragColor=vec4(premul/preAlpha,clamp(preAlpha,0.0,0.97));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

type Fly={
  phase:number;period:number;double:boolean;gap:number;
  cx:number;cy:number;ax:number;ay:number;vx:number;vy:number;
  px:number;py:number;radius:number;depth:number;wing:number
}
function rng(seed:number){
  let n=(seed^0x7bb34219)>>>0
  return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
}
const tau=2*Math.PI
const fract=(x:number)=>((x%1)+1)%1
const clamp=THREE.MathUtils.clamp
const smooth=THREE.MathUtils.smoothstep
function pulse(phase:number,start:number,duration:number){
  const a=fract(phase-start)
  return smooth(a,0,duration*.32)*(1-smooth(a,duration*.55,duration))
}

export default {
  kind:'effect',id:'fireflies',title:'Fireflies',
  create(ctx){
    const group=new THREE.Group()
    group.name='fireflies'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||w<.06||h<.06||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const rand=rng(ctx.seed^(ctx.mode==='back'?0x1bc7da33:0))
    const count=ctx.mobile?14:22
    const geometry=new THREE.PlaneGeometry(2,2)
    const pulses=new THREE.InstancedBufferAttribute(new Float32Array(count),1).setUsage(THREE.DynamicDrawUsage)
    const temperatures=new THREE.InstancedBufferAttribute(new Float32Array(count),1)
    const flutters=new THREE.InstancedBufferAttribute(new Float32Array(count),1).setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute('aPulse',pulses)
    geometry.setAttribute('aTemperature',temperatures)
    geometry.setAttribute('aFlutter',flutters)
    const material=new THREE.ShaderMaterial({
      uniforms:{
        lime:{value:new THREE.Color('#a7de47')},
        golden:{value:new THREE.Color('#eedb70')},
        ivory:{value:new THREE.Color('#ffffe2')},
        shell:{value:new THREE.Color('#363a22')}
      },
      vertexShader,fragmentShader,transparent:true,depthWrite:false,
      depthTest:true,toneMapped:true,side:THREE.FrontSide
    })
    const mesh=new THREE.InstancedMesh(geometry,material,count)
    mesh.name='firefly-swarm';mesh.frustumCulled=false;mesh.renderOrder=7
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    group.add(mesh)
    const flies:Fly[]=[]
    const broad=w>6,maxR=Math.min(w*.092,h*.072,ctx.width*(broad?.019:.012))
    for(let i=0;i<count;i++){
      const depth=rand()
      const ax=.09+.12*rand(),ay=.08+.12*rand()
      const cols=4,rows=Math.ceil(count/cols),cx=(i%cols+.12+.76*rand())/cols,cy=(Math.floor(i/cols)+.12+.76*rand())/rows
      flies.push({
        phase:fract(i/count+rand()*.17),period:4.6+3.8*rand(),
        double:rand()<.4,gap:.22+.07*rand(),cx:broad?cx:ax+(1-2*ax)*rand(),cy:broad?cy:ay+(1-2*ay)*rand(),
        ax,ay,vx:(.28+.31*rand())*(broad?1.25:1),vy:(.21+.29*rand())*(broad?1.25:1),px:tau*rand(),py:tau*rand(),
        radius:maxR*(.52+.48*depth),depth,wing:tau*rand()
      })
      temperatures.setX(i,rand())
    }
    const obj=new THREE.Object3D()
    let lastTime=0
    function update(frame:AssetFrame){
      // A reduced-motion request freezes all positions, orientations and
      // lantern phases; it does not replace the effect with a strobing preset.
      if(frame.motion&&Number.isFinite(frame.time))lastTime=frame.time
      const t=lastTime
      for(let i=0;i<count;i++){
        const f=flies[i]
        const phase=fract(f.phase+t/f.period)
        const main=pulse(phase,.08,.17)
        const echo=f.double?.65*pulse(phase,.08+f.gap,.14):0
        const intensity=(broad?.16:.055)+(broad?.84:.945)*Math.max(main,echo)
        // Two incommensurate harmonic paths and bounded amplitude form a
        // hover/loop meander. Curvature is continuous with no wrap teleport.
        const a=t*f.vx+f.px,b=t*f.vy+f.py
        const nx=f.cx+f.ax*(.69*Math.sin(a)+.31*Math.sin(.47*a+f.py))
        const ny=f.cy+f.ay*(.72*Math.cos(b)+.28*Math.sin(.63*b+f.px))
        const dx=f.ax*f.vx*(.69*Math.cos(a)+.31*.47*Math.cos(.47*a+f.py))
        const dy=f.ay*f.vy*(-.72*Math.sin(b)+.28*.63*Math.cos(.63*b+f.px))
        // 1.42 radii contains all four corners of a rotated unit quad.
        const margin=1.42*f.radius
        const safeW=w-2*margin,safeH=h-2*margin
        obj.position.set(minX+margin+safeW*clamp(nx,0,1),minY+margin+safeH*clamp(ny,0,1),.70+.19*f.depth)
        const heading=Math.atan2(dy*safeH,dx*safeW)-Math.PI/2
        obj.rotation.set(0,0,heading+.18*Math.sin(t*1.17+f.wing))
        obj.scale.set(f.radius,f.radius,1)
        obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix)
        pulses.setX(i,intensity)
        flutters.setX(i,.5+.5*Math.sin(t*(7.4+2.6*f.depth)+f.wing))
      }
      mesh.instanceMatrix.needsUpdate=true;pulses.needsUpdate=true;flutters.needsUpdate=true
    }
    update({time:0,delta:0,motion:true})
    // Geometry, material and instancing buffer are disposed by host disposeArt.
    return {group,update}
  }
} satisfies EffectAsset
