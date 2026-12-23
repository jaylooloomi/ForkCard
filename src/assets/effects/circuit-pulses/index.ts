import * as THREE from 'three'
import type { AssetFrame, EffectAsset } from '../../contract'

type Point = readonly [number, number]
/** Original circuit-board artwork; not a functional circuit or a schematic.
 * Trace metric is accumulated in world units so a pulse can travel continuously
 * from a trunk into every decorative spur at a junction. */
const vert = /* glsl */`
attribute vec4 aTrace; // distance along network, distance across stroke, kind, phase
varying vec4 vTrace;
varying vec2 vUV;
void main(){
  vTrace=aTrace;
  vUV=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const frag = /* glsl */`
uniform float uTime;
uniform float uGain;
uniform float uSpeed;
uniform float uPeriod;
uniform vec3 uCopper;
uniform vec3 uLight;
varying vec4 vTrace;
varying vec2 vUV;
void main(){
  // Modulated, broad packets rather than an abrupt blinking on/off signal.
  float d=mod(vTrace.x-uTime*uSpeed+vTrace.w+uPeriod*.5,uPeriod)-uPeriod*.5;
  float pulse=1.-smoothstep(.07*uPeriod,.30*uPeriod,abs(d));
  float edge,alpha;
  vec3 tint;
  if(vTrace.z<.5){
    float across=abs(vTrace.y);
    edge=1.-smoothstep(.22,1.,across);
    float core=1.-smoothstep(.08,.35,across);
    tint=mix(uCopper,uLight,pulse*.77*core);
    alpha=edge*(.12+.21*pulse);
  }else{
    float r=length(vUV*2.-1.);
    float band=smoothstep(.38,.56,r)*(1.-smoothstep(.78,1.,r));
    float dot=1.-smoothstep(.20,.37,r);
    tint=mix(uCopper,uLight,.55*pulse);
    alpha=band*(.22+.09*pulse)+dot*(.1+.18*pulse);
  }
  gl_FragColor=vec4(tint,min(.62,clamp(alpha,0.,.37)*uGain));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

function random(seed:number){
  let s=(seed^0x7db83c2f)>>>0
  return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}
}
function geometryFor(w:number,h:number,mobile:boolean,rng:()=>number){
  const pos:number[]=[],uv:number[]=[],trace:number[]=[],idx:number[]=[]
  const wide=w>5&&h>3,scale=Math.min(w,h), half=Math.min(wide?.032:.021,scale*.016)
  const padRadius=Math.min(wide?.066:.047,scale*.042)
  const lanes=wide?(mobile?4:5):(mobile?2:3), stages=wide?(mobile?5:7):(mobile?4:6)
  const px=(lane:number,u:number)=>((lane+u)/lanes-.5)*w*(wide?.90:.8)
  const py=(u:number)=>(u-.5)*h*(wide?.88:.78)
  const routes:Point[][]=[];const branches:Point[][]=[]
  function vertex(x:number,y:number,z:number,u:number,v:number,d:number,cross:number,kind:number,phase:number){
    pos.push(x,y,z);uv.push(u,v);trace.push(d,cross,kind,phase)
  }
  function quad(p:readonly Point[],d0:number,d1:number,kind:number,phase:number){
    const k=pos.length/3
    // Trace quads vary only longitudinally and across their thickness.  Pad UVs
    // are radial, and maintain the exact arrival metric at their center.
    vertex(p[0][0],p[0][1],0,0,0,d0,-1,kind,phase)
    vertex(p[1][0],p[1][1],0,0,1,d0,1,kind,phase)
    vertex(p[2][0],p[2][1],0,1,0,d1,-1,kind,phase)
    vertex(p[3][0],p[3][1],0,1,1,d1,1,kind,phase)
    idx.push(k,k+2,k+1,k+1,k+2,k+3)
  }
  function pad(x:number,y:number,d:number,phase:number){
    quad([[x-padRadius,y-padRadius],[x-padRadius,y+padRadius],[x+padRadius,y-padRadius],[x+padRadius,y+padRadius]],d,d,1,phase)
  }
  function segment(a:Point,b:Point,dist:number,phase:number){
    const dx=b[0]-a[0],dy=b[1]-a[1]
    const len=Math.hypot(dx,dy)
    if(len<1e-8)return dist
    const nx=-dy/len*half,ny=dx/len*half
    quad([[a[0]-nx,a[1]-ny],[a[0]+nx,a[1]+ny],[b[0]-nx,b[1]-ny],[b[0]+nx,b[1]+ny]],dist,dist+len,0,phase)
    return dist+len
  }
  for(let lane=0;lane<lanes;lane++){
    const phase=rng()*1.12
    let current:Point=[px(lane,.43),py(.035)]
    const route:Point[]=[current]
    let d=0;pad(current[0],current[1],d,phase)
    for(let stage=0;stage<stages;stage++){
      const span=(.93-.035)/stages
      const junctionY=py(.035+(stage+.47)*span)
      const jog:Point=[current[0],junctionY]
      d=segment(current,jog,d,phase);route.push(jog)
      const nextX=px(lane,(stage%2===0?.67:.33)+(rng()-.5)*.095)
      const elbow:Point=[nextX,junctionY]
      d=segment(jog,elbow,d,phase);route.push(elbow)
      // Branches share the precise same arrival metric as the trunk.
      const endX=px(lane,stage%2===0?.92:.08)
      const branchMid:Point=[endX,junctionY]
      const branchEnd:Point=[endX,py(.035+(stage+.76)*span)]
      let bdist=segment(elbow,branchMid,d,phase)
      bdist=segment(branchMid,branchEnd,bdist,phase)
      branches.push([elbow,branchMid,branchEnd]);pad(branchEnd[0],branchEnd[1],bdist,phase)
      if(stage%2===0)pad(elbow[0],elbow[1],d,phase)
      current=[nextX,py(.035+(stage+1)*span)]
      d=segment(elbow,current,d,phase);route.push(current)
    }
    pad(current[0],current[1],d,phase);routes.push(route)
  }
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  geometry.setAttribute('aTrace',new THREE.Float32BufferAttribute(trace,4))
  geometry.setIndex(idx)
  geometry.computeBoundingSphere()
  geometry.userData={routeCount:lanes,stageCount:stages,routes,branches}
  return geometry
}

export default {
  kind:'effect',id:'circuit-pulses',title:'Circuit Pulses',
  create(ctx){
    const group=new THREE.Group();group.name='circuit-pulses'
    const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height,ctx.seed].every(Number.isFinite)||w<.06||h<.06||ctx.width<=0||ctx.height<=0)return{group,update(){}}
    const rng=random(ctx.seed^(ctx.mode==='back'?0x53259e17:0))
    const geometry=geometryFor(w,h,ctx.mobile,rng)
    const copper=new THREE.Color().setRGB(.48+.13*rng(),.25+.10*rng(),.095+.035*rng())
    const light=new THREE.Color().setRGB(.24+.09*rng(),.58+.1*rng(),.61+.10*rng())
    const period=Math.max(.5,Math.min(w,h)*1.3)
    const material=new THREE.ShaderMaterial({vertexShader:vert,fragmentShader:frag,
      uniforms:{uTime:{value:0},uGain:{value:w>5?1.5:1},uSpeed:{value:period/(w>5?6+3*rng():9+5*rng())},uPeriod:{value:period},uCopper:{value:copper},uLight:{value:light}},
      transparent:true,depthTest:true,depthWrite:false,toneMapped:true,side:THREE.DoubleSide,blending:THREE.NormalBlending})
    material.forceSinglePass=true
    const mesh=new THREE.Mesh(geometry,material);mesh.name='decorative-orthogonal-traces'
    mesh.position.set((minX+maxX)/2,(minY+maxY)/2,.77);mesh.renderOrder=7;group.add(mesh)
    let retained=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))retained=frame.time
      material.uniforms.uTime.value=retained
    }
    return{group,update}
  }
} satisfies EffectAsset

