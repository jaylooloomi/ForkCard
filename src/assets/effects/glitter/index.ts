import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

// Individual micro-facets scattered through the safe trim. Each reflects
// light according to a slowly rocking facet normal rather than a random
// blinking timer. Procedural silhouette and prismatic thin edges; no textures.
const vertexShader = /* glsl */ `
attribute float aReflectance;
attribute float aTint;
varying vec2 vUv;
varying float vReflectance;
varying float vTint;
void main(){
  vUv=uv*2.0-1.0;
  vReflectance=aReflectance;
  vTint=aTint;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);
}`
const fragmentShader = /* glsl */ `
uniform vec3 white;
uniform vec3 violet;
uniform vec3 mint;
uniform vec3 coral;
varying vec2 vUv;
varying float vReflectance;
varying float vTint;
void main(){
  vec2 p=vUv;
  float r=length(p);
  if(r>.96)discard;
  // A small diamond facet with four angled planes and a faint crossed
  // optical glint. The outer diffraction tails are much fainter than the facet.
  float diamond=1.0-smoothstep(.28,.38,abs(p.x)+abs(p.y));
  float edge=(1.0-smoothstep(.018,.058,abs(abs(p.x)+abs(p.y)-.31)))*diamond;
  float facet= .58+.42*smoothstep(-.27,.27,p.y-.45*p.x);
  float vertical=exp(-abs(p.x)*29.0-abs(p.y)*5.3);
  float horizontal=exp(-abs(p.y)*29.0-abs(p.x)*5.3);
  float halo=exp(-11.0*r*r);
  float taper=1.0-smoothstep(.54,.96,r);
  float reflectance=clamp(vReflectance,0.0,1.0);
  vec3 prism=mix(violet,mint,smoothstep(.02,.65,vTint));
  prism=mix(prism,coral,smoothstep(.67,.99,vTint));
  vec3 hue=mix(white,prism,.28+.22*edge);
  float body=diamond*facet*(.095+.30*reflectance);
  float diffraction=(vertical+horizontal)*.074*reflectance*taper;
  float glow=halo*.045*reflectance*taper;
  float alpha=clamp(body+diffraction+glow+edge*.05*reflectance,0.0,.67);
  if(alpha<.001)discard;
  gl_FragColor=vec4(hue,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
type Flake={
  cx:number;cy:number;ax:number;ay:number;phaseX:number;phaseY:number;
  phaseR:number;speed:number;size:number;depth:number;tilt:number;hue:number
}
const tau=Math.PI*2
const clamp=THREE.MathUtils.clamp
function random(seed:number){
  let n=(seed^0x9c536e12)>>>0
  return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}
}
export default {
  kind:'effect',id:'glitter',title:'Glitter',
  create(ctx){
    const group=new THREE.Group();group.name='glitter'
    const b=ctx.bounds,w=b.maxX-b.minX,h=b.maxY-b.minY
    if(![b.minX,b.maxX,b.minY,b.maxY,ctx.width,ctx.height].every(Number.isFinite)||w<.06||h<.06||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const rand=random(ctx.seed^(ctx.mode==='back'?0x61c0ff74:0))
    const count=ctx.mobile?36:58
    const geometry=new THREE.PlaneGeometry(2,2)
    const reflections=new THREE.InstancedBufferAttribute(new Float32Array(count),1).setUsage(THREE.DynamicDrawUsage)
    const tints=new THREE.InstancedBufferAttribute(new Float32Array(count),1)
    geometry.setAttribute('aReflectance',reflections);geometry.setAttribute('aTint',tints)
    const material=new THREE.ShaderMaterial({
      uniforms:{white:{value:new THREE.Color('#fff9e9')},violet:{value:new THREE.Color('#b2b4ff')},
        mint:{value:new THREE.Color('#a8e5d8')},coral:{value:new THREE.Color('#f8cec4')}},
      vertexShader,fragmentShader,transparent:true,depthWrite:false,depthTest:true,
      blending:THREE.NormalBlending,toneMapped:true,side:THREE.FrontSide
    })
    const mesh=new THREE.InstancedMesh(geometry,material,count)
    mesh.name='glitter-microfacets';mesh.frustumCulled=false;mesh.renderOrder=7
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(mesh)
    const flakes:Flake[]=[]
    const broad=w>6,r=Math.min(w*.043,h*.021,ctx.width*(broad?.0095:.0055))
    for(let i=0;i<count;i++){
      const depth=rand(),ax=.025+.04*rand(),ay=.04+.06*rand()
      const col=i%4,row=Math.floor(i/4),rows=Math.ceil(count/4)
      flakes.push({
        cx:ax+(1-2*ax)*(col+.16+.68*rand())/4,
        cy:ay+(1-2*ay)*(row+.22+.56*rand())/rows,
        ax,ay,phaseX:tau*rand(),phaseY:tau*rand(),phaseR:tau*rand(),
        speed:tau/(broad?6.3+6.2*rand():8.3+7.6*rand()),size:r*(.42+.58*depth),depth,
        tilt:.35+.4*rand(),hue:rand()
      })
      tints.setX(i,flakes[i].hue)
    }
    const pose=new THREE.Object3D(),normal=new THREE.Vector3()
    const softbox=new THREE.Vector3(.35,.48,.8).normalize()
    const secondaryBox=new THREE.Vector3(-.5,-.25,.83).normalize()
    let last=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))last=frame.time
      const t=last
      for(let i=0;i<count;i++){
        const f=flakes[i],phase=t*f.speed+f.phaseR
        const nx=f.cx+f.ax*(.73*Math.sin(.54*phase+f.phaseX)+.27*Math.sin(.28*phase+f.phaseY))
        const ny=f.cy+f.ay*(.64*Math.sin(.41*phase+f.phaseY)+.36*Math.cos(.26*phase+f.phaseX))
        const margin=1.42*f.size
        pose.position.set(b.minX+margin+(w-2*margin)*clamp(nx,0,1),b.minY+margin+(h-2*margin)*clamp(ny,0,1),.72+.13*f.depth)
        pose.rotation.set(0,0,f.phaseR+.18*Math.sin(.64*phase))
        pose.scale.set(f.size,f.size,1)
        pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix)
        // A broad softbox on the virtual microplane. 8–16s rocking cycles
        // and a wide reflection lobe avoid any hard onset, flicker or strobe.
        normal.set(f.tilt*Math.cos(phase),f.tilt*Math.sin(phase+f.phaseX),1).normalize()
        const light=Math.pow(Math.max(0,normal.dot(softbox)),3)
        const fill=Math.pow(Math.max(0,normal.dot(secondaryBox)),3)
        reflections.setX(i,clamp(.10+.65*light+.25*fill,0,1))
      }
      mesh.instanceMatrix.needsUpdate=true;reflections.needsUpdate=true
    }
    update({time:0,delta:0,motion:true})
    // The core disposes all reachable geometry, material and instance buffers.
    return {group,update}
  }
} satisfies EffectAsset

