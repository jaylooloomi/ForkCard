import * as THREE from 'three'
import type { EffectAsset } from '../../contract'

// Quiet airborne dust photographed in a shallow beam of neutral light. Each
// tiny mote has a soft halo and an intentionally different focus distance.
// One procedural instanced draw, without textures, external media or bloom.
const vertexShader = /* glsl */ `
attribute float aVisibility;
attribute float aDepth;
attribute float aCoolness;
varying vec2 vUv;
varying float vVisibility;
varying float vDepth;
varying float vCoolness;
void main(){
  vUv=uv*2.0-1.0;
  vVisibility=aVisibility;
  vDepth=aDepth;
  vCoolness=aCoolness;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);
}`
const fragmentShader = /* glsl */ `
uniform vec3 pearl;
uniform vec3 cool;
uniform vec3 muted;
varying vec2 vUv;
varying float vVisibility;
varying float vDepth;
varying float vCoolness;
void main(){
  float radius=length(vUv);
  if(radius>=1.0 || vVisibility<0.0001)discard;
  float r2=radius*radius;
  // Blur profiles differ by focus depth; there are no sharp star points,
  // disco twinkles, outlines, symbols, or opaque discs.
  float focus=1.0-abs(vDepth-0.53)*1.65;
  float diffuse=exp(-mix(3.0,5.0,focus)*r2);
  float core=exp(-mix(9.0,26.0,focus)*r2);
  float edge=1.0-smoothstep(0.64,1.0,radius);
  float alpha=vVisibility*edge*(0.34*diffuse+0.76*core);
  // A very soft slate edge preserves visibility on white paper; cool pearly
  // cores remain legible on dark finishes without additive overexposure.
  vec3 halo=mix(muted,cool,vCoolness);
  vec3 light=mix(pearl,cool,0.45*vCoolness);
  vec3 rgb=mix(halo,light,clamp(0.22+0.75*core,0.0,1.0));
  gl_FragColor=vec4(rgb,clamp(alpha,0.0,0.78));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

type Mote={ phase:number; cycle:number; x:number; y:number; depth:number; radius:number; aspect:number; swing:number; heading:number; wobble:number; brightness:number }
function seededRandom(seed:number){
  let state=(seed^0xb4827c51)>>>0
  return ()=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return state/4294967296
  }
}
const fract=(x:number)=>((x%1)+1)%1
const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x))

export default {
  kind:'effect',id:'floating-particles',title:'Floating particles',
  create(ctx){
    const group=new THREE.Group()
    group.name='floating-particles'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const width=maxX-minX,height=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||width<0.06||height<0.06||ctx.width<=0||ctx.height<=0)return{group,update(){}}
    const rand=seededRandom(ctx.seed^(ctx.mode==='back'?0x77921af3:0))
    const count=ctx.mobile?40:64
    const geometry=new THREE.PlaneGeometry(2,2)
    const visibility=new THREE.InstancedBufferAttribute(new Float32Array(count),1).setUsage(THREE.DynamicDrawUsage)
    const depths=new THREE.InstancedBufferAttribute(new Float32Array(count),1)
    const coolness=new THREE.InstancedBufferAttribute(new Float32Array(count),1)
    geometry.setAttribute('aVisibility',visibility)
    geometry.setAttribute('aDepth',depths)
    geometry.setAttribute('aCoolness',coolness)
    const material=new THREE.ShaderMaterial({
      uniforms:{pearl:{value:new THREE.Color('#f4f8ff')},cool:{value:new THREE.Color('#a5c6dc')},muted:{value:new THREE.Color('#718097')}},
      vertexShader,fragmentShader,transparent:true,depthTest:true,depthWrite:false,toneMapped:true,side:THREE.FrontSide
    })
    const mesh=new THREE.InstancedMesh(geometry,material,count)
    mesh.name='floating-particles-instanced';mesh.renderOrder=7;mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    group.add(mesh)
    const motes:Mote[]=[]
    const broad=width>6,maximum=Math.min(width*.055,height*.035,ctx.width*(broad?.0105:.0055))
    for(let i=0;i<count;i++){
      const depth=rand()
      // Fine background particles dominate; occasional foreground dust is
      // a few pixels wider, not an obvious decorative bubble or snowflake.
      const radius=maximum*(broad?.30+.70*Math.pow(rand(),1.7):.18+.82*Math.pow(rand(),2.9))*(.68+.32*depth)
      motes.push({phase:(i/count+rand()*.13)%1,cycle:broad?9+rand()*13:12+rand()*17,
        x:broad?(i%8+.13+.74*rand())/8:rand(),y:broad?(Math.floor(i/8)+.13+.74*rand())/Math.ceil(count/8):rand(),depth,radius,aspect:.88+rand()*.23,
        swing:.38+rand()*.6,heading:rand()*Math.PI*2,wobble:rand()*Math.PI*2,
        brightness:.38+.42*rand()})
      depths.setX(i,depth);coolness.setX(i,rand())
    }
    const tmp=new THREE.Object3D()
    let lastTime=0
    function update(frame:{time:number;delta:number;motion:boolean}){
      // Static reduced-motion composition freezes where it was seen instead
      // of changing the visible theme or resetting a user's position.
      if(frame.motion)lastTime=Number.isFinite(frame.time)?frame.time:0
      const t=lastTime
      for(let i=0;i<count;i++){
        const mote=motes[i]
        const phase=fract(mote.phase+t/mote.cycle)
        // Lateral and vertical drift are small compared with the safe strip;
        // depth layers move at different rates and directions. No gravity-like
        // fall or one-way bubble rise. Fade a mote before it wraps to a new age.
        const motionScale=.45+.55*mote.depth
        const progress=phase-.5
        const margin=mote.radius*1.16
        const freeWidth=width-2*margin,freeHeight=height-2*margin
        const driftX=freeWidth*.19*motionScale*Math.cos(mote.heading)*progress
        const driftY=freeHeight*.16*motionScale*Math.sin(mote.heading)*progress
        const waveX=freeWidth*.038*mote.swing*Math.sin(t*.19+mote.wobble)
        const waveY=freeHeight*.024*mote.swing*Math.cos(t*.16+mote.wobble*.83)
        // Clamp the entire quad, not just its luminous center.
        const x=clamp(minX+margin+mote.x*freeWidth+driftX+waveX,minX+margin,maxX-margin)
        const y=clamp(minY+margin+mote.y*freeHeight+driftY+waveY,minY+margin,maxY-margin)
        const fade=THREE.MathUtils.smoothstep(phase,0,.15)*(1-THREE.MathUtils.smoothstep(phase,.79,1))
        // No pronounced flashing: this slow variation simulates crossing a
        // diffuse beam rather than glitter or heartbeat-like pulsing.
        const light=.88+.12*Math.sin(t*.23+mote.wobble)
        tmp.position.set(x,y,.70+.20*mote.depth)
        tmp.rotation.set(0,0,0)
        tmp.scale.set(mote.radius*mote.aspect,mote.radius,1)
        tmp.updateMatrix();mesh.setMatrixAt(i,tmp.matrix)
        visibility.setX(i,fade*light*mote.brightness)
      }
      mesh.instanceMatrix.needsUpdate=true;visibility.needsUpdate=true
    }
    update({time:0,delta:0,motion:true})
    // The host's disposeArt releases geometry, shader and mesh once.
    return {group,update}
  }
} satisfies EffectAsset
