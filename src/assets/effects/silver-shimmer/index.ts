import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

/** A small scattering of real, bevelled silver-foil fragments. Their specular
 * highlights follow the facet normals as each fragment turns, rather than a
 * frame-dependent randomized flash or sprite swap. */
const vertexShader = /* glsl */ `
attribute float aPolish;
varying vec3 vNormalView;
varying vec3 vPositionView;
varying float vPolish;
void main(){
  vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.0);
  vPositionView=mv.xyz;
  // Uniform instance scale preserves this transformed normal.
  vNormalView=normalize(normalMatrix*mat3(instanceMatrix)*normal);
  vPolish=aPolish;
  gl_Position=projectionMatrix*mv;
}`
const fragmentShader = /* glsl */ `
varying vec3 vNormalView;
varying vec3 vPositionView;
varying float vPolish;
void main(){
  vec3 n=normalize(vNormalView);
  vec3 v=normalize(-vPositionView);
  vec3 r=reflect(-v,n);
  // Two broad, virtual studio softboxes in view space; cold silver reflects
  // their angles gradually. There is no additive bloom or randomized strobe.
  float panel1=pow(max(0.0,dot(r,normalize(vec3(-.42,.65,.78)))),6.0);
  float panel2=pow(max(0.0,dot(r,normalize(vec3(.61,-.32,.97)))),9.0);
  float highlight=clamp(.58*panel1+.42*panel2,0.0,1.0);
  float facing=abs(dot(n,v));
  float environment=.17+.15*facing;
  vec3 silver=mix(vec3(.28,.36,.45),vec3(.88,.93,.98),environment+highlight*.53);
  silver*=.82+.18*vPolish;
  gl_FragColor=vec4(silver,.76+.10*facing);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

// An elongated broken-foil hexagon, with a shallow bevel and a slightly
// asymmetric crown. Every triangle is a physical facet; back face is closed.
function foilGeometry(){
  const outline=[
    [-.90,-.12],[-.49,-.45],[.38,-.37],[.93,.09],[.45,.45],[-.29,.36]
  ]
  type Point=[number,number,number]
  const ring=(scale:number,z:number):Point[]=>outline.map(([x,y])=>[x*scale,y*scale,z])
  const edge=ring(1,0), upper=ring(.72,.105), lower=ring(.76,-.075)
  const positions:number[]=[]
  const tri=(a:Point,b:Point,c:Point)=>positions.push(...a,...b,...c)
  for(let i=0;i<edge.length;i++){
    const j=(i+1)%edge.length
    tri(edge[i],edge[j],upper[j]);tri(edge[i],upper[j],upper[i])
    tri(upper[i],upper[j],[.042,-.012,.155])
    tri(edge[j],edge[i],lower[i]);tri(edge[j],lower[i],lower[j])
    tri(lower[j],lower[i],[-.027,.018,-.11])
  }
  const geom=new THREE.BufferGeometry()
  geom.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geom.computeVertexNormals()
  geom.computeBoundingSphere()
  return geom
}
function rng(seed:number){
  let n=(seed^0x1a8e4b71)>>>0
  return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
}
type Flake={
  cx:number;cy:number;ax:number;ay:number;
  px:number;py:number;rz:number;rx:number;ry:number;
  speed:number;phase:number;size:number;depth:number
}
const tau=2*Math.PI

export default {
  kind:'effect',id:'silver-shimmer',title:'Silver Shimmer',
  create(ctx){
    const group=new THREE.Group();group.name='silver-shimmer'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||w<.06||h<.06||ctx.width<=0||ctx.height<=0)
      return {group,update(){}}
    const rand=rng(ctx.seed^(ctx.mode==='back'?0x2c75b3cd:0))
    const count=ctx.mobile?16:26
    const geom=foilGeometry()
    const polish=new THREE.InstancedBufferAttribute(new Float32Array(count),1)
    geom.setAttribute('aPolish',polish)
    const material=new THREE.ShaderMaterial({
      vertexShader,fragmentShader,transparent:true,depthWrite:false,depthTest:true,
      blending:THREE.NormalBlending,toneMapped:true,side:THREE.FrontSide
    })
    const mesh=new THREE.InstancedMesh(geom,material,count)
    mesh.name='bevelled-silver-foil';mesh.renderOrder=7;mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(mesh)
    const flakes:Flake[]=[]
    const broad=w>6,maxSize=Math.min(ctx.width*(broad?.025:.016),w*.095,h*.085)
    for(let i=0;i<count;i++){
      // Stratified height with seeded jitter reduces random bunching.
      const cy=(i+.25+.5*rand())/count, ax=.05+.085*rand()
      const ay=Math.min(cy,1-cy,.045+.06*rand())
      flakes.push({
        cx:broad?((i*7)%count+.07+.86*rand())/count:ax+(1-2*ax)*rand(),cy,ax,ay,
        px:rand()*tau,py:rand()*tau,rz:rand()*tau,rx:rand()*tau,ry:rand()*tau,
        speed:(.22+.16*rand())*(broad?1.30:1),phase:tau*rand(),size:maxSize*(.47+.53*rand()),depth:rand()
      })
      polish.setX(i,.57+.43*rand())
    }
    const pose=new THREE.Object3D()
    let lastTime=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))lastTime=frame.time
      const t=lastTime
      for(let i=0;i<count;i++){
        const f=flakes[i]
        const phase=f.phase+t*f.speed
        // Analytic, slow periodic drift; no jumps or random per-frame change.
        const nx=f.cx+f.ax*(.71*Math.sin(.37*phase+f.px)+.29*Math.sin(.77*phase+f.py))
        const ny=f.cy+f.ay*Math.cos(.42*phase+f.py)
        // All vertices lie within the radius-1.0 unit sphere. The margin
        // therefore bounds every rotated foil facet, not just the center.
        const margin=f.size*1.05
        pose.position.set(minX+margin+(w-2*margin)*THREE.MathUtils.clamp(nx,0,1),
          minY+margin+(h-2*margin)*THREE.MathUtils.clamp(ny,0,1),.71+.15*f.depth)
        pose.rotation.set(.95*Math.sin(phase+f.rx),1.05*Math.cos(.81*phase+f.ry),
          f.rz+.58*Math.sin(.63*phase+f.px))
        // Uniform scale is assumed by the vertex normal transform.
        pose.scale.setScalar(f.size)
        pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
      }
      mesh.instanceMatrix.needsUpdate=true
    }
    update({time:0,delta:0,motion:true})
    // Shared host traverses and disposes instancing buffer, geometry/material.
    return {group,update}
  }
} satisfies EffectAsset
