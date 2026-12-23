import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

const TAU=Math.PI*2
const tailVertex=/* glsl */`
attribute float aAcross;
attribute float aAge;
attribute float aTint;
varying float vAcross;
varying float vAge;
varying float vTint;
void main(){
  vAcross=aAcross;vAge=aAge;vTint=aTint;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const tailFragment=/* glsl */`
varying float vAcross;
varying float vAge;
varying float vTint;
void main(){
  // A small pearl nucleus continuously leaves a widening dusty wake. The
  // broad golden dust fan and narrow blue ion core have different falloffs.
  float age=clamp(vAge,0.,1.);
  float edge=1.-smoothstep(.64,1.,abs(vAcross));
  float broad=exp(-vAcross*vAcross*3.6)*edge;
  float inner=exp(-pow((vAcross+.12*age)/(.19+.18*age),2.));
  float fade=(1.-smoothstep(.68,1.,age))*exp(-age*2.6);
  float grain=.87+.13*sin(38.*age+9.*vAcross+vTint*5.);
  float alpha=clamp((broad*.23+inner*.29)*fade*grain,0.,.50);
  vec3 dust=mix(vec3(.62,.77,.87),vec3(.90,.73,.49),vTint);
  vec3 ion=mix(vec3(.75,.92,1.),vec3(1.,.90,.71),.35*vTint);
  gl_FragColor=vec4(mix(dust,ion,clamp(inner*.82,0.,1.)),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
const headVertex=/* glsl */`
attribute float aTint;
varying vec2 vP;
varying float vTint;
void main(){vP=uv*2.-1.;vTint=aTint;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`
const headFragment=/* glsl */`
varying vec2 vP;
varying float vTint;
void main(){
  float r=length(vP);
  float corona=exp(-r*r*5.)*(1.-smoothstep(.65,1.,r));
  float nucleus=1.-smoothstep(.22,.37,r);
  float sheen=exp(-dot(vP+vec2(.08,.10),vP+vec2(.08,.10))*28.);
  vec3 outer=mix(vec3(.60,.78,.91),vec3(.91,.72,.46),vTint);
  vec3 pearl=vec3(.96,.95,.90)+vec3(.03)*sheen;
  gl_FragColor=vec4(mix(outer,pearl,nucleus),clamp(.29*corona+.69*nucleus,0.,.73));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
function seeded(seed:number) {
  let s=(seed^0x50bfec42)>>>0
  return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}
}
type Comet={phase:number;period:number;span:number;rx:number;ry:number;drift:number;depth:number;tint:number;width:number;headSize:number}
export default {
  kind:'effect',id:'comet-trails',title:'Comet Trails',
  create(ctx){
    const group=new THREE.Group();group.name='comet-trails'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,w,h,ctx.width,ctx.height].every(Number.isFinite)||w<.06||h<.06||ctx.width<=0||ctx.height<=0)
      return {group,update(){}}
    const random=seeded(ctx.seed^(ctx.mode==='back'?0xd72a481c:0))
    const wide=w>5&&h>3,count=wide?(ctx.mobile?2:3):(ctx.mobile?1:2),steps=ctx.mobile?48:64,stride=(steps+1)*2
    const size=Math.min(w,h,ctx.width*(wide?.33:.26)),cx=(minX+maxX)*.5,cy=(minY+maxY)*.5
    const positions=new Float32Array(count*stride*3),ages=new Float32Array(count*stride),
      across=new Float32Array(count*stride),tints=new Float32Array(count*stride),indices=new Uint16Array(count*steps*6)
    const geometry=new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage))
    geometry.setAttribute('aAge',new THREE.BufferAttribute(ages,1))
    geometry.setAttribute('aAcross',new THREE.BufferAttribute(across,1))
    geometry.setAttribute('aTint',new THREE.BufferAttribute(tints,1))
    const headGeometry=new THREE.PlaneGeometry(2,2)
    const headTint=new THREE.InstancedBufferAttribute(new Float32Array(count),1)
    headGeometry.setAttribute('aTint',headTint)
    const comets:Comet[]=[]
    let ix=0
    for(let k=0;k<count;k++){
      const t=k===0?.17+.18*random():.65+.19*random()
      comets.push({phase:TAU*(k*.46+.16*random()),period:(wide?17:34)+(wide?7:10)*random()+k*4,
        span:(wide?2.05:1.65)+.48*random(),rx:w*((wide?.39:.355)-.055*k),ry:h*((wide?.40:.386)-.05*k),
        drift:.035+.021*random(),depth:.80+k*.027,tint:t,width:size*((wide?.064:.054)-.006*k),
        headSize:size*(.069-.009*k)})
      headTint.setX(k,t)
      for(let j=0;j<=steps;j++){
        const v=k*stride+j*2
        ages[v]=ages[v+1]=j/steps;across[v]=-1;across[v+1]=1;tints[v]=tints[v+1]=t
        if(j<steps){indices[ix++]=v;indices[ix++]=v+2;indices[ix++]=v+1;indices[ix++]=v+1;indices[ix++]=v+2;indices[ix++]=v+3}
      }
    }
    geometry.setIndex(new THREE.BufferAttribute(indices,1))
    const opts={transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,
      blending:THREE.NormalBlending,toneMapped:true} as const
    const tailMaterial=new THREE.ShaderMaterial({...opts,vertexShader:tailVertex,fragmentShader:tailFragment})
    tailMaterial.forceSinglePass=true
    const tail=new THREE.Mesh(geometry,tailMaterial);tail.name='comet-dust-and-ion-tails';tail.frustumCulled=false;tail.renderOrder=7;group.add(tail)
    const headMaterial=new THREE.ShaderMaterial({...opts,vertexShader:headVertex,fragmentShader:headFragment})
    headMaterial.forceSinglePass=true
    const heads=new THREE.InstancedMesh(headGeometry,headMaterial,count)
    heads.name='comet-pearl-nuclei';heads.renderOrder=8;heads.frustumCulled=false
    heads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(heads)
    const pose=new THREE.Object3D(),p=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3()
    let clock=0
    function path(c:Comet,t:number,out:THREE.Vector3){
      // A smooth ellipse with a small stationary harmonic bend, not a straight
      // falling star. Bound its entire wake relative to the reserved rectangle.
      out.set(cx+c.rx*Math.cos(t)*(1+c.drift*Math.sin(2*t)),
        cy+c.ry*Math.sin(t)*(1+c.drift*Math.cos(3*t)),c.depth+.021*Math.sin(t))
    }
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))clock=frame.time
      for(let k=0;k<count;k++){
        const c=comets[k],head=c.phase+TAU*(clock%c.period)/c.period
        for(let j=0;j<=steps;j++){
          const u=j/steps,t=head-u*c.span
          path(c,t,p);path(c,t-.003,a);path(c,t+.003,b)
          const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1
          const broadening=.32+.68*Math.sqrt(u)
          const tailTip=1-.85*Math.pow(u,5)
          const width=c.width*broadening*tailTip
          const nx=-dy/len*width,ny=dx/len*width
          const v=(k*stride+j*2)*3
          positions[v]=p.x-nx;positions[v+1]=p.y-ny;positions[v+2]=p.z
          positions[v+3]=p.x+nx;positions[v+4]=p.y+ny;positions[v+5]=p.z
        }
        path(c,head,p);pose.position.set(p.x,p.y,p.z+.015)
        pose.scale.set(c.headSize,c.headSize,1);pose.updateMatrix();heads.setMatrixAt(k,pose.matrix)
      }
      geometry.getAttribute('position').needsUpdate=true;heads.instanceMatrix.needsUpdate=true
    }
    update({time:0,delta:0,motion:true})
    return {group,update}
  }
} satisfies EffectAsset
