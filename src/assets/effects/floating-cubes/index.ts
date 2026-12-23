import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

/** Closed, physically chamfered micro-cubes, not billboards or pixel sprites.
 * Virtual broad studio reflections follow the true rotating facet normals.
 * Opacity is intentionally restrained; we simulate tinted translucency rather
 * than using a second transmission-screen render pass on mobile. */
const vertexShader=/* glsl */`
attribute vec3 aTint;
attribute float aOptical;
varying vec3 vN;
varying vec3 vP;
varying vec3 vTint;
varying float vOptical;
void main(){
  vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.0);
  vP=mv.xyz; vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);
  vTint=aTint; vOptical=aOptical;
  gl_Position=projectionMatrix*mv;
}`
const fragmentShader=/* glsl */`
varying vec3 vN;
varying vec3 vP;
varying vec3 vTint;
varying float vOptical;
void main(){
  vec3 n=normalize(vN), v=normalize(-vP);
  vec3 light=normalize(vec3(-.52,.68,.8));
  vec3 reflected=reflect(-v,n);
  float softbox1=pow(max(.0,dot(reflected,normalize(vec3(-.50,.7,1.0)))),5.0);
  float softbox2=pow(max(.0,dot(reflected,normalize(vec3(.72,-.16,.82)))),7.0);
  float spec=clamp(.65*softbox1+.35*softbox2,.0,1.0);
  float diffuse=.40+.41*max(.0,dot(n,light));
  float fresnel=pow(1.0-clamp(abs(dot(n,v)),.0,1.0),2.2);
  vec3 pale=vec3(.82,.90,.95);
  vec3 tint=vTint*diffuse;
  vec3 reflection=mix(tint,pale,.13+.33*spec+.19*fresnel);
  float alpha=mix(.56,.85,vOptical)+.07*fresnel;
  gl_FragColor=vec4(reflection,clamp(alpha,.0,.92));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

type Point=[number,number,number]
/** Six inset square faces, twelve planar chamfers and eight triangular corners.
 * Face winding is explicitly outward. Uniform scale preserves faceted normals. */
function cube(chamfer=.10){
  const h=.5,q=h-chamfer
  const out:number[]=[]
  function tri(a:Point,b:Point,c:Point){
    const normal=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).cross(new THREE.Vector3(...c).sub(new THREE.Vector3(...a)))
    if(normal.dot(new THREE.Vector3(...a))<0)out.push(...a,...c,...b)
    else out.push(...a,...b,...c)
  }
  function quad(a:Point,b:Point,c:Point,d:Point){tri(a,b,c);tri(a,c,d)}
  function p(i:number,x:number,j:number,y:number,k:number,z:number):Point{
    const a:Point=[0,0,0];a[i]=x;a[j]=y;a[k]=z;return a
  }
  for(let i=0;i<3;i++){
    const j=(i+1)%3,k=(i+2)%3
    for(const s of [-1,1]){
      const x=s*h
      quad(p(i,x,j,-q,k,-q),p(i,x,j,q,k,-q),p(i,x,j,q,k,q),p(i,x,j,-q,k,q))
    }
  }
  for(let i=0;i<3;i++){
    const j=(i+1)%3,k=(i+2)%3
    for(const s of [-1,1])for(const u of [-1,1]){
      quad(p(i,s*h,j,u*q,k,-q),p(i,s*h,j,u*q,k,q),
           p(i,s*q,j,u*h,k,q),p(i,s*q,j,u*h,k,-q))
    }
  }
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
    tri([x*h,y*q,z*q],[x*q,y*h,z*q],[x*q,y*q,z*h])
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(out,3))
  g.computeVertexNormals();g.computeBoundingSphere()
  return g
}

function rng(seed:number){
  let x=(seed^0x5c28a31f)>>>0
  return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}
}
const tau=2*Math.PI
type Particle={x:number;y:number;ax:number;ay:number;phi:number;psi:number;
  rx:number;ry:number;rz:number;vx:number;vy:number;vz:number;size:number;depth:number}
const palettes=['#a8c9d7','#7898a6','#d4c4a2','#aeb8cd','#90b8ad','#cad5da']
export default {
  kind:'effect',id:'floating-cubes',title:'Floating Cubes',
  create(ctx){
    const group=new THREE.Group();group.name='floating-cubes'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||w<.06||h<.06||ctx.width<=0||ctx.height<=0)
      return {group,update(){}}
    const rand=rng(ctx.seed^(ctx.mode==='back'?0x5e8379a1:0))
    const wide=w>5&&h>3,count=wide?(ctx.mobile?14:24):(ctx.mobile?8:14)
    const g=cube()
    const colors=new THREE.InstancedBufferAttribute(new Float32Array(count*3),3)
    const optical=new THREE.InstancedBufferAttribute(new Float32Array(count),1)
    g.setAttribute('aTint',colors);g.setAttribute('aOptical',optical)
    const mat=new THREE.ShaderMaterial({vertexShader,fragmentShader,
      transparent:true,depthWrite:false,depthTest:true,side:THREE.FrontSide,
      blending:THREE.NormalBlending,toneMapped:true})
    const mesh=new THREE.InstancedMesh(g,mat,count)
    mesh.name='closed-chamfered-micro-cubes'
    mesh.frustumCulled=false;mesh.renderOrder=7
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    group.add(mesh)
    const particles:Particle[]=[]
    const sizeMax=Math.min(ctx.width*(wide?.034:.025),w*.18,h*.13)
    const color=new THREE.Color()
    for(let i=0;i<count;i++){
      const ay=Math.min(.075,.36/count)*(.65+.35*rand())
      const columns=wide?4:1, rows=Math.ceil(count/columns),y=(Math.floor(i/columns)+.23+.54*rand())/rows
      particles.push({
        x:wide?(i%columns+.18+.64*rand())/columns:.17+.66*rand(),y,ax:.055+.085*rand(),ay,
        phi:tau*rand(),psi:tau*rand(),rx:tau*rand(),ry:tau*rand(),rz:tau*rand(),
        vx:(wide?.19:.12)+.13*rand(),vy:(wide?.18:.12)+.18*rand(),vz:.09+.12*rand(),
        size:sizeMax*(.45+.55*rand()),depth:rand()
      })
      color.set(palettes[Math.floor(rand()*palettes.length)])
      colors.setXYZ(i,color.r,color.g,color.b)
      optical.setX(i,.13+.87*rand())
    }
    const pose=new THREE.Object3D()
    let last=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))last=frame.time
      const t=last
      for(let i=0;i<count;i++){
        const c=particles[i]
        const nx=c.x+c.ax*(.73*Math.sin(c.vx*t+c.phi)+.27*Math.cos(.49*c.vy*t+c.psi))
        const ny=c.y+c.ay*Math.sin(.8*c.vy*t+c.psi)
        // All vertices are within the unchamfered cube's radius sqrt(3)/2.
        // This circumscribed margin is therefore valid at every orientation.
        const margin=c.size*.90
        pose.position.set(minX+margin+(w-2*margin)*THREE.MathUtils.clamp(nx,0,1),
          minY+margin+(h-2*margin)*THREE.MathUtils.clamp(ny,0,1),
          .75+.10*c.depth+.018*Math.sin(c.vz*t+c.phi))
        pose.rotation.set(c.rx+.56*Math.sin(c.vx*t+c.phi),
          c.ry+.78*Math.sin(c.vy*t+c.psi),c.rz+c.vz*t)
        pose.scale.setScalar(c.size)
        pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
      }
      mesh.instanceMatrix.needsUpdate=true
    }
    update({time:0,delta:0,motion:true})
    // The host traverses the group and owns geometry/material/instance resources.
    return {group,update}
  }
} satisfies EffectAsset
