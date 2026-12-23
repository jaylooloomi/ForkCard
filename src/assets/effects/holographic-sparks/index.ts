import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

// A fractured holographic film triangle, with a shallow fold and a seam.
// Each triangle uses its physical normal and barycentric distance to the edge;
// slow orientation drives the hue rather than white flashes or additive bloom.
const vertexShader = /* glsl */ `
attribute vec3 aBarycentric;
attribute float aPhase;
attribute float aTint;
varying vec3 vBarycentric;
varying vec3 vNormalView;
varying vec3 vViewPosition;
varying float vPhase;
varying float vTint;
void main() {
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vNormalView = normalize(normalMatrix * mat3(instanceMatrix) * normal);
  vViewPosition = mv.xyz;
  vBarycentric = aBarycentric;
  vPhase = aPhase;
  vTint = aTint;
  gl_Position = projectionMatrix * mv;
}`
const fragmentShader = /* glsl */ `
varying vec3 vBarycentric;
varying vec3 vNormalView;
varying vec3 vViewPosition;
varying float vPhase;
varying float vTint;
void main() {
  vec3 n = normalize(vNormalView) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 eye = normalize(-vViewPosition);
  float facing = abs(dot(n, eye));
  float grazing = 1.0-facing;
  // Thin film: the optical path length changes with the facet orientation.
  // The broad colour curves keep the chroma subtle under rotation.
  float angle = 6.2831853 * (vTint + .17*vPhase + .43*grazing + .11*n.x);
  vec3 spectrum = .50 + .50*cos(angle + vec3(0.0, 2.0943951, 4.1887902));
  vec3 tint = mix(vec3(.76,.86,.94), spectrum, .64);
  float d = min(vBarycentric.x, min(vBarycentric.y, vBarycentric.z));
  float edge = 1.0-smoothstep(.012,.060,d);
  float panel = pow(max(0.0,dot(reflect(-eye,n),normalize(vec3(.40,.55,.82)))),3.0);
  // A restrained glow with transparent interior, smooth 10–18 second motion.
  float alpha = clamp(.095 + .12*facing + .11*panel + .14*edge,0.0,.465);
  vec3 colour = mix(tint,vec3(.89,.94,.98),.13 + .22*edge + .16*panel);
  gl_FragColor=vec4(colour,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

function shardGeometry() {
  type P=[number,number,number]
  const a:P=[-.84,-.42,0],b:P=[.89,-.21,.02],c:P=[-.18,.88,-.015]
  const crease:P=[-.085,-.06,.27]
  const pos:number[]=[],bary:number[]=[]
  for(const tri of [[a,b,crease],[b,c,crease],[c,a,crease]] as [P,P,P][]) {
    for(let i=0;i<3;i++) {
      pos.push(...tri[i])
      bary.push(i===0?1:0,i===1?1:0,i===2?1:0)
    }
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  g.setAttribute('aBarycentric',new THREE.Float32BufferAttribute(bary,3))
  g.computeVertexNormals();g.computeBoundingSphere()
  return g
}
function rng(seed:number) {
  let n=(seed^0xba4231eb)>>>0
  return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}
}
type Shard = {
  x:number;y:number;driftX:number;driftY:number;depth:number;size:number;
  phase:number;phaseX:number;phaseY:number;period:number;rz:number;
}
const tau=Math.PI*2

export default {
  kind:'effect',id:'holographic-sparks',title:'Holographic Sparks',
  create(ctx) {
    const group=new THREE.Group();group.name='holographic-sparks'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||w<.06||h<.06||ctx.width<=0||ctx.height<=0)
      return {group,update(){}}
    const rand=rng(ctx.seed^(ctx.mode==='back'?0x1be7ab43:0))
    const wide=w>5&&h>3,count=wide?(ctx.mobile?20:32):(ctx.mobile?12:20)
    const geom=shardGeometry()
    const phases=new THREE.InstancedBufferAttribute(new Float32Array(count),1).setUsage(THREE.DynamicDrawUsage)
    const tints=new THREE.InstancedBufferAttribute(new Float32Array(count),1)
    geom.setAttribute('aPhase',phases);geom.setAttribute('aTint',tints)
    const mat=new THREE.ShaderMaterial({
      vertexShader,fragmentShader,transparent:true,depthWrite:false,depthTest:true,
      blending:THREE.NormalBlending,toneMapped:true,side:THREE.DoubleSide
    })
    const mesh=new THREE.InstancedMesh(geom,mat,count)
    // Double-sided transparent film, but not rendered twice for each shard.
    mat.forceSinglePass=true
    mesh.name='translucent-holographic-shards';mesh.renderOrder=7;mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(mesh)
    const sizeCap=Math.min(w*.10,h*.08,ctx.width*(wide?.023:.015))
    const shards:Shard[]=[]
    for(let i=0;i<count;i++) {
      const driftX=.05+.075*rand(),driftY=.035+.055*rand()
      const cols=wide?4:2,col=i%cols,row=Math.floor(i/cols),rows=Math.ceil(count/cols)
      const depth=rand()
      shards.push({
        x:driftX+(1-2*driftX)*(col+.15+.70*rand())/cols,
        y:driftY+(1-2*driftY)*(row+.18+.64*rand())/rows,
        driftX,driftY,depth,size:sizeCap*(.52+.48*rand()),
        phase:rand()*tau,phaseX:rand()*tau,phaseY:rand()*tau,period:(wide?7:10)+8*rand(),rz:rand()*tau
      })
      tints.setX(i,rand())
    }
    const pose=new THREE.Object3D()
    let lastTime=0
    function update(frame:AssetFrame) {
      if(frame.motion&&Number.isFinite(frame.time))lastTime=frame.time
      for(let i=0;i<count;i++) {
        const s=shards[i],phase=s.phase+tau*(lastTime%s.period)/s.period
        const nx=s.x+s.driftX*(.72*Math.sin(phase+s.phaseX)+.28*Math.sin(2*phase+s.phaseY))
        const ny=s.y+s.driftY*Math.cos(phase+s.phaseY)
        // Radius of every local vertex is <1.0. Uniform scale+rotation preserves
        // this, so the margin bounds even the corners during full 3D orientation.
        const margin=1.02*s.size
        pose.position.set(minX+margin+(w-2*margin)*THREE.MathUtils.clamp(nx,0,1),
          minY+margin+(h-2*margin)*THREE.MathUtils.clamp(ny,0,1),.73+.12*s.depth)
        pose.rotation.set(.66*Math.sin(phase+s.phaseX),.93*Math.cos(phase+s.phaseY),s.rz+.43*Math.sin(phase))
        pose.scale.setScalar(s.size)
        pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
        phases.setX(i,.5+.5*Math.sin(phase))
      }
      mesh.instanceMatrix.needsUpdate=true;phases.needsUpdate=true
    }
    update({time:0,delta:0,motion:true})
    // Host handles all reachable geometry, materials and instance buffers.
    return {group,update}
  }
} satisfies EffectAsset

