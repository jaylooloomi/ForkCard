import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

// A small distant electrically lit storm inside the card's reserved strip.
// Normal blending and a single rounded pulse avoid intrusive white flashes.
const strokeVertex=/* glsl */`
attribute float aAcross;
attribute float aStrength;
varying float vAcross;
varying float vStrength;
void main(){
  vAcross=aAcross;
  vStrength=aStrength;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`
const strokeFragment=/* glsl */`
uniform float uPulse;
uniform vec3 uInner;
uniform vec3 uOuter;
varying float vAcross;
varying float vStrength;
void main(){
  float a=abs(vAcross);
  float feather=1.0-smoothstep(.72,1.0,a);
  float center=exp(-a*a*19.0);
  float halo=exp(-a*a*3.5)*.40;
  float opacity=clamp((center*.72+halo)*feather*vStrength*uPulse,0.0,.43);
  if(opacity<.003)discard;
  vec3 rgb=mix(uOuter,uInner,center*.86);
  gl_FragColor=vec4(rgb,opacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
const ambientVertex=/* glsl */`
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`
const ambientFragment=/* glsl */`
varying vec2 vUv;
uniform float uPulse;
uniform vec3 uTint;
uniform vec2 uCenter;
void main(){
  vec2 p=(vUv-uCenter)*vec2(2.5,2.8);
  float r=dot(p,p);
  float soft=exp(-r*2.1);
  float feather=smoothstep(.015,.17,vUv.x)*(1.0-smoothstep(.83,.985,vUv.x))
    *smoothstep(.015,.17,vUv.y)*(1.0-smoothstep(.83,.985,vUv.y));
  float alpha=clamp(uPulse*soft*feather*.24,0.0,.16);
  if(alpha<.002)discard;
  gl_FragColor=vec4(uTint,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
type Point={x:number;y:number}
type Path={points:Point[];weight:number;primary:boolean}
const period=8.4
const still=.22
const clamp=THREE.MathUtils.clamp
const smooth=THREE.MathUtils.smoothstep
function randomFrom(seed:number){
  let state=(seed^0x28a49bc5)>>>0
  return ()=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0
    return state/4294967296
  }
}
function boltPaths(random:()=>number,mobile:boolean):Path[]{
  const sign=random()<.5?-1:1
  const count=mobile?9:13
  // A coherent descending leader, not a random point cloud. A seeded
  // zigzag varies the local step length and x displacement.
  const main:Point[]=[]
  for(let i=0;i<=count;i++){
    const t=i/count
    const x=.48+sign*(.17*t-.085)+(.14+.055*Math.sin(t*Math.PI))*(random()-.5)
    const y=.90-.79*t+(i===0||i===count?0:(random()-.5)*.021)
    main.push({x,y})
  }
  const paths:Path[]=[{points:main,weight:1,primary:true}]
  const roots=mobile?[.22,.47,.69]:[.17,.32,.49,.62,.76]
  roots.forEach((f,index)=>{
    const point=main[Math.round(f*count)]
    const dir=index%2===0?sign:-sign
    const tip={x:clamp(point.x+dir*(.20+.14*random()),.13,.87),
      y:Math.max(.075,point.y-(.11+.16*random()))}
    const sub:Point[]=[point]
    const cuts=mobile?3:4
    for(let j=1;j<cuts;j++){
      const t=j/cuts
      sub.push({x:THREE.MathUtils.lerp(point.x,tip.x,t)+.095*(random()-.5),
        y:THREE.MathUtils.lerp(point.y,tip.y,t)+.046*(random()-.5)})
    }
    sub.push(tip)
    paths.push({points:sub,weight:.57-index*.035,primary:false})
    if(!mobile&&index<3){
      // A smaller fork begins at an actual junction and dies out, rather
      // than detached luminous dashes.
      const s=sub[2]
      paths.push({points:[s,{x:clamp(s.x-dir*.055,.12,.88),y:Math.max(.09,s.y-.055)},
        {x:clamp(s.x-dir*.13,.12,.88),y:Math.max(.07,s.y-.115)}],
        weight:.27,primary:false})
    }
  })
  return paths
}
function makeRibbons(paths:Path[],w:number,h:number){
  const p:number[]=[], across:number[]=[], power:number[]=[],idx:number[]=[]
  const base=Math.min(w,h)*.033
  const world=(v:Point)=>new THREE.Vector2((v.x-.5)*w,(v.y-.5)*h)
  for(const path of paths){
    const pts=path.points.map(world)
    const first=p.length/3
    pts.forEach((v,i)=>{
      const t=i/(pts.length-1)
      const previous=pts[Math.max(i-1,0)],next=pts[Math.min(i+1,pts.length-1)]
      const n=next.clone().sub(previous)
      if(n.lengthSq()<1e-12)n.set(0,-1)
      n.normalize()
      const taper=path.primary?(.68+.32*Math.sin(t*Math.PI)):(1-.78*t)
      const radius=base*(path.primary?1:.68)*taper
      const start=path.primary?smooth(t,0,.13):1
      const fade=(1-smooth(t,path.primary?.83:.56,1))*start*path.weight
      for(const side of [-1,1]){
        p.push(v.x+side*n.y*radius,v.y-side*n.x*radius,0)
        across.push(side)
        power.push(fade)
      }
      if(i<pts.length-1){
        const a=first+i*2
        idx.push(a,a+1,a+2,a+1,a+3,a+2)
      }
    })
  }
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3))
  geo.setAttribute('aAcross',new THREE.Float32BufferAttribute(across,1))
  geo.setAttribute('aStrength',new THREE.Float32BufferAttribute(power,1))
  geo.setIndex(idx)
  geo.computeBoundingSphere()
  return geo
}

export default {
  kind:'effect',id:'lightning-glow',title:'Lightning glow',
  create(ctx){
    const group=new THREE.Group()
    group.name='lightning-glow'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,w,h,ctx.width,ctx.height].every(Number.isFinite)
      ||w<.06||h<.06||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const random=randomFrom(ctx.seed^(ctx.mode==='back'?0x4eb8db31:0))
    const offset=random()*period
    const inset=Math.min(w,h)*.045
    const ww=w-inset*2,hh=h-inset*2
    const paths=boltPaths(random,ctx.mobile)
    const pulse={value:still}
    const centerX=(minX+maxX)*.5,centerY=(minY+maxY)*.5
    const ambient=new THREE.Mesh(new THREE.PlaneGeometry(ww,hh),new THREE.ShaderMaterial({
      uniforms:{uPulse:pulse,uTint:{value:new THREE.Color('#83a5d5')},
        uCenter:{value:new THREE.Vector2(paths[0].points[0].x,.66)}},
      vertexShader:ambientVertex,fragmentShader:ambientFragment,
      transparent:true,depthWrite:false,depthTest:true,blending:THREE.NormalBlending
    }))
    ambient.name='distant-storm-radial-glow'
    ambient.position.set(centerX,centerY,.75);ambient.renderOrder=5
    const ribbon=new THREE.Mesh(makeRibbons(paths,ww,hh),new THREE.ShaderMaterial({
      uniforms:{uPulse:pulse,uInner:{value:new THREE.Color('#dce6ff')},uOuter:{value:new THREE.Color('#7e93b7')}},
      vertexShader:strokeVertex,fragmentShader:strokeFragment,
      transparent:true,depthWrite:false,depthTest:true,blending:THREE.NormalBlending,
      side:THREE.DoubleSide
    }))
    ribbon.name='lightning-leader-and-forks'
    ribbon.position.set(centerX,centerY,.77);ribbon.renderOrder=6
    group.add(ambient,ribbon)
    return {group,update(frame:AssetFrame){
      if(!frame.motion){pulse.value=still;return}
      if(!Number.isFinite(frame.time))return
      const t=(((frame.time+offset)%period)+period)%period
      // One slow swell per 8.4 seconds: a .95-second ramp and 2.2-second
      // fade, no sudden flashes, no repeated return strokes.
      pulse.value=still+.48*smooth(t,.3,1.25)*(1-smooth(t,1.42,3.62))
    }}
    // All reachable mesh/geometry/materials are disposed by the host.
  }
} satisfies EffectAsset

