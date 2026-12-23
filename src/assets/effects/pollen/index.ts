import * as THREE from 'three'
import type { EffectAsset } from '../../contract'

// One instanced quad per grain. The projected relief is procedural rather
// than a glow sprite: a scalloped exine, radial ridge lines and soft casting
// shadows over a spherical pollen core, with warm olive-to-ochre coloration.
const vertexShader = /* glsl */ `
attribute float grainSeed;
attribute float grainDepth;
attribute float grainFade;
varying vec2 vPoint;
varying float vSeed;
varying float vDepth;
varying float vFade;
void main(){
  vPoint=uv*2.0-1.0;
  vSeed=grainSeed;
  vDepth=grainDepth;
  vFade=grainFade;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
}`
const fragmentShader = /* glsl */ `
uniform vec3 amber;
uniform vec3 olive;
uniform vec3 ivory;
uniform vec3 shaded;
varying vec2 vPoint;
varying float vSeed;
varying float vDepth;
varying float vFade;
void main(){
  vec2 p=vPoint;
  float r=length(p);
  float a=atan(p.y,p.x+0.00001);
  float lobe=cos(12.0*a+vSeed*6.2831853);
  float tiny=cos(24.0*a+vSeed*12.56637);
  // Smooth spined contour: the narrow spikes remain perceptible at modest
  // scale; the shallow radiating furrows stay dark, not self-luminous.
  float ridge=pow(max(0.,lobe),3.0);
  float rim=.65+.14*ridge+.013*tiny;
  float blur=mix(.10,.036,vDepth);
  float silhouette=1.0-smoothstep(rim-blur,rim+blur,r);
  if(silhouette<.005) discard;
  float z=sqrt(max(.0,1.-min(dot(p,p)/.48,1.)));
  vec3 n=normalize(vec3(p/.73,z+.02));
  float light=max(.0,dot(n,normalize(vec3(-.42,.64,.71))));
  float inner=1.0-smoothstep(.35,.74,r);
  float grooves=1.-.18*pow(max(0.,-lobe),1.7)*smoothstep(.17,.48,r);
  float pores=.85+.15*cos(29.*p.x+2.*vSeed)*cos(23.*p.y-3.*vSeed);
  vec3 pigment=mix(olive,amber,vSeed);
  vec3 body=mix(shaded,pigment,.49+.39*light)*grooves;
  body=mix(body,ivory,.20*light*inner)*mix(.93,pores,.30);
  // Translucent limb and varied focus, never additive or time-pulsed.
  float translucence=smoothstep(.43,.74,r);
  body=mix(body,pigment,.18*translucence);
  float alpha=clamp(silhouette*vFade*mix(.45,.76,vDepth)*mix(.91,.71,translucence),0.,.72);
  gl_FragColor=vec4(body,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
function seeded(seed:number){
  let s=seed>>>0
  return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}
}
const TAU=2*Math.PI
const clamp=THREE.MathUtils.clamp
type Grain={x:number;y:number;w:number;h:number;speed:number;lag:number;spin:number;size:number;depth:number}
export default {
  kind:'effect',id:'pollen',title:'Pollen',
  create(ctx){
    const group=new THREE.Group();group.name='pollen'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||w<.06||h<.06||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const rnd=seeded(ctx.seed^(ctx.mode==='back'?0xd21abf61:0x76ab21))
    const count=ctx.mobile?24:40
    const geometry=new THREE.PlaneGeometry(2,2)
    const grainSeed=new THREE.InstancedBufferAttribute(new Float32Array(count),1)
    const grainDepth=new THREE.InstancedBufferAttribute(new Float32Array(count),1)
    const grainFade=new THREE.InstancedBufferAttribute(new Float32Array(count),1).setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute('grainSeed',grainSeed)
    geometry.setAttribute('grainDepth',grainDepth)
    geometry.setAttribute('grainFade',grainFade)
    const material=new THREE.ShaderMaterial({
      vertexShader,fragmentShader,transparent:true,depthWrite:false,depthTest:true,
      blending:THREE.NormalBlending,
      uniforms:{amber:{value:new THREE.Color('#c4a15d')},olive:{value:new THREE.Color('#9ca451')},
        ivory:{value:new THREE.Color('#f4e8bc')},shaded:{value:new THREE.Color('#756c3c')}}
    })
    const mesh=new THREE.InstancedMesh(geometry,material,count)
    mesh.name='pollen-grains';mesh.frustumCulled=false;mesh.renderOrder=7
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(mesh)
    const broad=w>6,maxSize=Math.min(w*.065,h*.035,ctx.width*(broad?.0145:.0095))
    const grains:Grain[]=[]
    for(let i=0;i<count;i++){
      const depth=rnd(), wx=.08+.06*rnd(),hy=.10+.13*rnd()
      const cols=6,rows=Math.ceil(count/cols),cx=(i%cols+.1+.8*rnd())/cols,cy=(Math.floor(i/cols)+.1+.8*rnd())/rows
      grains.push({x:wx+(1-2*wx)*(broad?cx:rnd()),y:hy+(1-2*hy)*(broad?cy:rnd()),w:wx,h:hy,
        speed:(.045+.055*depth)*(broad?1.5:1),lag:TAU*rnd(),spin:(rnd()-.5)*.11,size:maxSize*(.49+.51*depth),depth})
      grainSeed.setX(i,rnd());grainDepth.setX(i,depth)
    }
    const dummy=new THREE.Object3D()
    const paint=(t:number)=>{
      for(let i=0;i<count;i++){
        const g=grains[i],theta=t*g.speed+g.lag
        const x=clamp(g.x+g.w*(.71*Math.sin(theta)+.29*Math.cos(theta*.43+g.lag)),0,1)
        const y=clamp(g.y+g.h*(.66*Math.cos(theta*.73)+.34*Math.sin(theta*.31+g.lag)),0,1)
        // The full rotated quad stays inside the text/QR-safe strip.
        const margin=g.size*1.42
        dummy.position.set(minX+margin+(w-2*margin)*x,minY+margin+(h-2*margin)*y,.78+.13*g.depth)
        dummy.scale.set(g.size,g.size*(.92+.08*g.depth),1)
        dummy.rotation.set(0,0,g.lag+t*g.spin+.18*Math.sin(theta*.82))
        dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)
        grainFade.setX(i,.56+.44*g.depth)
      }
      mesh.instanceMatrix.needsUpdate=true;grainFade.needsUpdate=true
    }
    paint(0)
    // Host owns the instancing buffer, geometry and material, and releases
    // them through disposeArt. No private resources or extra GPU passes.
    return {group,update(frame){if(frame.motion&&Number.isFinite(frame.time))paint(frame.time)}}
  }
} satisfies EffectAsset
