import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

// Each tiny talisman is an original procedural line drawing: a broken outer
// orbit, a tilted lozenge and a trio of linked strokes. A slowly turning
// trailing arc gives a soft, continuous magical-wisp impression.
const vertexShader = /* glsl */ `
attribute float aPhase;
attribute float aTint;
varying vec2 vUv;
varying float vPhase;
varying float vTint;
void main(){
  vUv=uv;vPhase=aPhase;vTint=aTint;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
}`
const fragmentShader = /* glsl */ `
varying vec2 vUv;
varying float vPhase;
varying float vTint;
float stroke(vec2 p,vec2 a,vec2 b,float width){
  vec2 ab=b-a;
  float u=clamp(dot(p-a,ab)/dot(ab,ab),0.,1.);
  return 1.-smoothstep(width,width+.016,length(p-a-u*ab));
}
void main(){
  vec2 p=(vUv-.5)*2.;
  float r=length(p);
  float a=atan(p.y,p.x);
  float angle=vPhase*6.2831853;
  float ring=1.-smoothstep(.016,.052,abs(r-.49));
  ring*=smoothstep(-.22,.08,cos(3.*a+.65));
  float diamond=1.-smoothstep(.007,.034,abs(abs(p.x)*.92+abs(p.y)-.25));
  float links=max(stroke(p,vec2(-.24,.04),vec2(-.10,.16),.017),
    max(stroke(p,vec2(-.10,.16),vec2(.09,-.14),.017),
        stroke(p,vec2(.09,-.14),vec2(.23,-.02),.017)));
  float glyph=max(ring*.72,max(diamond*.82,links));
  // A single coherent orbit trail around each talisman, gradually vanishing
  // behind its leading tip; not a star-shaped sparkle or a flash.
  float tailPhase=mod(a-angle+6.2831853,6.2831853);
  float tailMask=(1.-smoothstep(.10,2.9,tailPhase))*smoothstep(.0,.10,tailPhase);
  float arc=exp(-pow((r-.72+.025*sin(2.*a+angle))/.054,2.))*tailMask;
  float aura=exp(-r*r*5.4)*(1.-smoothstep(.78,.99,r));
  vec3 teal=vec3(.18,.70,.61);
  vec3 violet=vec3(.55,.38,.90);
  vec3 gold=vec3(.93,.70,.32);
  vec3 color=(vTint<.5)?mix(teal,violet,vTint*2.):mix(violet,gold,(vTint-.5)*2.);
  color=mix(color,vec3(.92,.95,.86),glyph*.38);
  float breath=.91+.09*sin(angle);
  float opacity=clamp((glyph*.40+arc*.25+aura*.12)*breath,0.,.47);
  gl_FragColor=vec4(color,opacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

function rng(seed:number) {
  let n=(seed^0x91cb650b)>>>0
  return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}
}

type Mote={x:number;y:number;orbitX:number;orbitY:number;radius:number;phase:number;period:number;depth:number;roll:number}
const tau=Math.PI*2

export default {
  kind:'effect',id:'magic-motes',title:'Magic Motes',
  create(ctx) {
    const group=new THREE.Group();group.name='magic-motes'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||w<.06||h<.06||ctx.width<=0||ctx.height<=0)
      return {group,update(){}}
    const rand=rng(ctx.seed^(ctx.mode==='back'?0x45b17da3:0))
    const wide=w>5&&h>3,count=wide?(ctx.mobile?16:24):(ctx.mobile?10:16)
    const geometry=new THREE.PlaneGeometry(2,2)
    const phases=new THREE.InstancedBufferAttribute(new Float32Array(count),1).setUsage(THREE.DynamicDrawUsage)
    const tints=new THREE.InstancedBufferAttribute(new Float32Array(count),1)
    geometry.setAttribute('aPhase',phases);geometry.setAttribute('aTint',tints)
    const material=new THREE.ShaderMaterial({
      vertexShader,fragmentShader,transparent:true,depthWrite:false,depthTest:true,
      blending:THREE.NormalBlending,toneMapped:true,side:THREE.DoubleSide
    })
    material.forceSinglePass=true
    const mesh=new THREE.InstancedMesh(geometry,material,count)
    mesh.name='orbiting-runic-motes';mesh.frustumCulled=false;mesh.renderOrder=7
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(mesh)
    const maxRadius=Math.min(w*.105,h*.065,ctx.width*(wide?.029:.022))
    const motes:Mote[]=[]
    for(let i=0;i<count;i++){
      const cols=wide?4:2,row=Math.floor(i/cols),rows=Math.ceil(count/cols)
      const orbitX=.065+.075*rand(),orbitY=.035+.045*rand()
      motes.push({
        x:(i%cols+.27+.46*rand())/cols,
        y:(row+.24+.52*rand())/rows,
        orbitX,orbitY,radius:maxRadius*(.55+.45*rand()),phase:rand()*tau,
        period:(wide?8:12)+9*rand(),depth:rand(),roll:rand()*tau
      })
      tints.setX(i,(i%3)/2)
    }
    const pose=new THREE.Object3D()
    let lastTime=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))lastTime=frame.time
      for(let i=0;i<count;i++){
        const m=motes[i],angle=m.phase+tau*(lastTime%m.period)/m.period
        // Elliptical orbit, always inset far enough for all four quad corners.
        const margin=m.radius*Math.SQRT2+.00001
        const nx=THREE.MathUtils.clamp(m.x+m.orbitX*Math.cos(angle),0,1)
        const ny=THREE.MathUtils.clamp(m.y+m.orbitY*Math.sin(angle),0,1)
        pose.position.set(minX+margin+(w-2*margin)*nx,minY+margin+(h-2*margin)*ny,.72+.09*m.depth)
        pose.rotation.set(.17*Math.sin(angle),.22*Math.cos(angle),m.roll+.33*Math.sin(angle))
        pose.scale.setScalar(m.radius)
        pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
        phases.setX(i,((angle/tau)%1+1)%1)
      }
      mesh.instanceMatrix.needsUpdate=true;phases.needsUpdate=true
    }
    update({time:0,delta:0,motion:true})
    return {group,update}
  }
} satisfies EffectAsset

