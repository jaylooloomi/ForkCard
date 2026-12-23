import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

/** Distinct luminous cloud clusters: no texture downloads, no full-card pass. */
const vertexShader = /* glsl */ `
attribute vec3 aCloud;
varying vec3 vCloud;
varying vec2 vUv;
void main(){
  vUv=uv;
  vCloud=aCloud;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);
}`
const fragmentShader = /* glsl */ `
uniform float uPhase;
uniform vec3 uSilver;
uniform vec3 uShade;
uniform vec3 uSun;
varying vec3 vCloud;
varying vec2 vUv;

float smoothUnion(float a,float b,float k){
  float h=clamp(.5+.5*(b-a)/k,0.0,1.0);
  return mix(b,a,h)-k*h*(1.0-h);
}
// Ellipsoidal lobes approximate lit cotton-like volume. Smooth union models
// soft optical overlap; the separate normal terms preserve each puff's relief.
vec3 puff(vec2 p,vec2 center,vec2 radius){
  vec2 q=(p-center)/radius;
  float r=length(q);
  float sdf=(r-1.0)*min(radius.x,radius.y);
  float z=sqrt(max(0.0,1.0-dot(q,q)));
  vec3 n=normalize(vec3(q,max(.035,z)));
  float lit=.19+.81*max(0.0,dot(n,vec3(-.40,.65,.65)));
  float weight=1.0-smoothstep(.0,.11,sdf+.016);
  return vec3(sdf,lit,weight);
}
void main(){
  vec2 p=(vUv-.5)*2.0;
  float shape=.040*sin(uPhase*2.0+vCloud.x*6.2831853);
  float bend=.025*cos(uPhase+vCloud.x*6.2831853);
  vec3 a=puff(p,vec2(-.44,-.085),vec2(.39,.34));
  vec3 b=puff(p,vec2(-.18,.24+shape),vec2(.34,.43));
  vec3 c=puff(p,vec2(.14,.24-shape*.65),vec2(.37,.48));
  vec3 d=puff(p,vec2(.45,-.08+bend),vec2(.36,.35));
  float sdf=smoothUnion(smoothUnion(a.x,b.x,.078),smoothUnion(c.x,d.x,.072),.078);
  float weighted=a.y*a.z+b.y*b.z+c.y*c.z+d.y*d.z;
  float weights=a.z+b.z+c.z+d.z;
#ifndef CLOUD_LITE
  vec3 e=puff(p,vec2(.025,-.265),vec2(.47,.28));
  sdf=smoothUnion(sdf,e.x,.058);
  weighted+=e.y*e.z;
  weights+=e.z;
#endif
  float silhouette=1.0-smoothstep(-.065,.075,sdf);
  // Edges soften into the surrounding light; bright tops and blue-gray bottoms
  // read like a group of small suspended clouds, not an atmospheric noise sheet.
  float alpha=clamp(silhouette*vCloud.z,0.0,.78);
  if(alpha<.003)discard;
  float illumination=clamp(weighted/max(.001,weights),.0,1.0);
  float height=smoothstep(-.43,.60,p.y);
  float tone=.16+.54*illumination+.30*height;
  vec3 body=mix(uShade,uSilver,tone);
  body=mix(body,uSun,smoothstep(.62,.96,tone)*(.18+.14*vCloud.y));
  gl_FragColor=vec4(body,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
const TAU=Math.PI*2
const PERIOD=116
function seeded(seed:number,back:boolean){
  let n=((seed>>>0)^(back?0x68bc21eb:0x71bca52d))>>>0
  return ()=>{n=(n+0x6d2b79f5)>>>0;let t=Math.imul(n^(n>>>15),n|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}
}
const frac=(x:number)=>((x%1)+1)%1
type Cluster={phase:number;depth:number;width:number;height:number;row:number;drift:number;laneX:number}
export default {
  kind:'effect',id:'cloud-drift',title:'Cloud Drift',
  create(ctx){
    const group=new THREE.Group()
    group.name='cloud-drift'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||
       w<.05||h<.05||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const rand=seeded(ctx.seed,ctx.mode==='back')
    const count=ctx.mobile?4:5
    // Clusters occupy the upper 78% of the provided, already text/QR-safe strip.
    // Vertical lanes ensure isolated puffs with no blended occlusion across rows.
    const band=h*.78
    const lane=band/count
    const geo=new THREE.PlaneGeometry(1,1)
    const cloudAttr=new THREE.InstancedBufferAttribute(new Float32Array(count*3),3)
    geo.setAttribute('aCloud',cloudAttr)
    const mat=new THREE.ShaderMaterial({
      uniforms:{uPhase:{value:0},uSilver:{value:new THREE.Color('#e1ebf3')},
        uShade:{value:new THREE.Color('#748ca3')},uSun:{value:new THREE.Color('#f8f0df')}},
      defines:ctx.mobile?{CLOUD_LITE:1}:{},
      vertexShader,fragmentShader,transparent:true,depthWrite:false,depthTest:true,
      blending:THREE.NormalBlending,side:THREE.FrontSide
    })
    const clouds=new THREE.InstancedMesh(geo,mat,count)
    clouds.name='sculptural-cloud-clusters';clouds.frustumCulled=false;clouds.renderOrder=6
    clouds.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    const dummy=new THREE.Object3D(), clusters:Cluster[]=[]
    for(let i=0;i<count;i++){
      const depth=rand(),phase=rand(),cw=Math.min(w*(.53+.19*depth),lane*(w>3?3.60:1.75))
      const ch=Math.min(cw*(.59+.08*rand()),lane*.84)
      clusters.push({phase,depth,width:cw,height:ch,row:minY+h*.18+lane*(i+.5),drift:.07+.04*depth,laneX:(i+.5)/count})
      cloudAttr.setXYZ(i,phase,rand(),.60+.16*depth)
    }
    group.add(clouds)
    let t=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))t=frac(frame.time/PERIOD)*TAU
      mat.uniforms.uPhase.value=t
      for(let i=0;i<count;i++){
        const c=clusters[i],p=c.phase*TAU
        const wave=Math.sin(t+p)
        const sx=c.width*(1+.035*Math.sin(2*t+p))
        const sy=c.height*(1+.055*Math.cos(t+p))
        // Drift positively or negatively along a long period, lightly bob and
        // evolve the silhouette. Earlier math caps every corner inside its lane.
        const x=w>3?minX+sx/2+(w-sx)*Math.max(0,Math.min(1,c.laneX+.22*wave)):(minX+maxX)/2+w*c.drift*wave
        const y=c.row+lane*.035*Math.cos(t+p)
        dummy.position.set(x,y,.78+c.depth*.02)
        dummy.scale.set(sx,sy,1)
        dummy.updateMatrix()
        clouds.setMatrixAt(i,dummy.matrix)
      }
      clouds.instanceMatrix.needsUpdate=true
    }
    update({time:0,delta:0,motion:false})
    return {group,update}
  }
} satisfies EffectAsset
