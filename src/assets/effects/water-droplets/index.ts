import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

// Surface-attached water beads with an analytic curved-water normal and optical reflection.
// The backdrop is not sampled: highlights and the compressed bright/dark bands are a
// deliberately economical approximation of the bent light inside a millimetric droplet.
const vertexShader = /* glsl */ `
attribute float aVisibility;
attribute float aSlide;
varying vec2 vUv;
varying float vVisibility;
varying float vSlide;
void main() {
  vUv=uv*2.0-1.0;
  vVisibility=aVisibility;
  vSlide=aSlide;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);
}
`
const fragmentShader = /* glsl */ `
varying vec2 vUv;
varying float vVisibility;
varying float vSlide;
uniform vec3 uIce;
uniform vec3 uDark;
uniform vec3 uLamp;
void main() {
  // A hanging drop narrows above the large rounded lower body during a slip.
  vec2 p=vUv;
  float taper=1.0-.20*vSlide*smoothstep(-.10,.92,p.y);
  p.x/=taper;
  float r2=dot(p,p);
  if(r2>=1.0||vVisibility<.001) discard;
  float r=sqrt(r2);
  float nz=sqrt(max(0.0,1.0-r2));
  vec3 n=normalize(vec3(p,nz));
  float edge=1.0-smoothstep(.96,1.0,r);
  float fresnel=.02+.98*pow(1.0-nz,4.0);
  float rim=smoothstep(.72,.92,r)*(1.0-smoothstep(.94,1.0,r));
  vec3 key=normalize(vec3(-.45,.56,.69));
  float soft=pow(max(0.0,dot(n,key)),9.0);
  float pin=pow(max(0.0,dot(n,key)),85.0);
  // Two curved studio reflections and a narrow lower caustic: unlike an air
  // bubble, the drop has a compressed bright belly and a substantial dark rim.
  float topStripe=exp(-pow((p.y-.51+.15*p.x*p.x)/.072,2.0))
    * exp(-pow((p.x+.21)/.43,4.0));
  float lowerArc=exp(-pow((p.y+.57-.18*p.x*p.x)/.10,2.0))
    * (1.0-smoothstep(.22,.67,abs(p.x)));
  float darkBelly=exp(-pow((p.y+.20)/.24,2.0))*(1.0-smoothstep(.13,.8,abs(p.x)));
  float lowerRim=rim*(1.0-smoothstep(-.82,-.12,p.y));
  float bright=min(1.0,.30*soft+.88*pin+.58*topStripe+.66*lowerArc);
  vec3 rgb=mix(uIce,uDark,min(.92,.31*darkBelly+.72*lowerRim+.34*fresnel));
  rgb=mix(rgb,uLamp,bright);
  float alpha=edge*vVisibility*clamp(.035+.13*darkBelly+.37*rim+
     .18*fresnel+.58*bright,0.0,.84);
  gl_FragColor=vec4(rgb,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

type Pair={x:number;y:number;radius:number;upperRadius:number;phase:number;speed:number;travel:number;lean:number}
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v))
const smooth=THREE.MathUtils.smoothstep
const wrap=(n:number)=>((n%1)+1)%1
function rng(seed:number) {
  let state=(seed^0xa7a6c458)>>>0
  return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
}

const waterDroplets={
  kind:'effect',id:'water-droplets',title:'Water droplets',
  create(ctx){
    const group=new THREE.Group()
    group.name='water-droplets'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const sx=maxX-minX,sy=maxY-minY
    if(![minX,maxX,minY,maxY].every(Number.isFinite)||sx<.10||sy<.10)return {group,update(){}}
    const cols=ctx.mobile?2:3,rows=ctx.mobile?5:6
    const pairCount=cols*rows,count=pairCount*2
    const cw=sx/cols,ch=sy/rows
    const rand=rng(ctx.seed^(ctx.mode==='back'?0x9a4af314:0x33a24b9f))
    const geometry=new THREE.PlaneGeometry(2,2)
    const visibility=new THREE.InstancedBufferAttribute(new Float32Array(count),1)
    const slide=new THREE.InstancedBufferAttribute(new Float32Array(count),1)
    visibility.setUsage(THREE.DynamicDrawUsage)
    slide.setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute('aVisibility',visibility)
    geometry.setAttribute('aSlide',slide)
    const material=new THREE.ShaderMaterial({
      vertexShader,fragmentShader,
      uniforms:{uIce:{value:new THREE.Color('#c8e6e9')},uDark:{value:new THREE.Color('#49666d')},uLamp:{value:new THREE.Color('#fffaf0')}},
      transparent:true,depthWrite:false,depthTest:true,side:THREE.FrontSide,
      blending:THREE.NormalBlending,toneMapped:true
    })
    const mesh=new THREE.InstancedMesh(geometry,material,count)
    mesh.name='condensation-paired-beads'
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.frustumCulled=false
    mesh.renderOrder=8
    group.add(mesh)
    const pairs:Pair[]=[]
    const maxR=Math.min(cw*.20,ch*.14,ctx.width*.024)
    for(let i=0;i<pairCount;i++){
      const col=i%cols,row=Math.floor(i/cols)
      const radius=maxR*(.43+.57*Math.pow(rand(),.72))
      pairs.push({
        x:minX+(col+.50+(rand()-.5)*.18)*cw,
        y:minY+(row+.36+(rand()-.5)*.12)*ch,
        radius,upperRadius:radius*(.55+.17*rand()),
        phase:wrap(i/pairCount+rand()*.24),speed:1/(10+5*rand()),
        travel:ch*(.27+.08*rand()),lean:(rand()-.5)*.18*cw
      })
    }
    const o=new THREE.Object3D()
    function place(i:number,x:number,y:number,rx:number,ry:number,z:number,alpha:number,slip:number){
      // No rotation: exact quad bounds stay inside the host's assigned safe strip.
      o.position.set(clamp(x,minX+rx,maxX-rx),clamp(y,minY+ry,maxY-ry),z)
      o.scale.set(rx,ry,1)
      o.updateMatrix()
      mesh.setMatrixAt(i,o.matrix)
      visibility.setX(i,alpha)
      slide.setX(i,slip)
    }
    function update(frame:AssetFrame){
      // Reduced motion freezes the current pose instead of running a hidden timer.
      if(!frame.motion||!Number.isFinite(frame.time))return
      const time=frame.time
      for(let i=0;i<pairCount;i++){
        const b=pairs[i],phase=wrap(b.phase+time*b.speed)
        const appear=smooth(phase,0,.14)*(1-smooth(phase,.90,1))
        const approach=smooth(phase,.41,.72)
        const joined=smooth(phase,.64,.78)
        // Both beads cling to a stable location; only the small upper bead slides
        // during roughly one third of its cycle. Its volume enlarges the lower bead.
        const lowerR=b.radius*Math.sqrt(1+joined*(b.upperRadius/b.radius)**2)
        const lowerY=b.y-.017*ch*joined
        const sliding=smooth(phase,.39,.50)*(1-smooth(phase,.67,.77))
        const upperRx=b.upperRadius*(1-.20*sliding)*(1-.28*joined)
        const upperRy=b.upperRadius*(1+.33*sliding)*(1-.28*joined)
        const upperY=lowerY+(1-approach)*b.travel
        const upperX=b.x+(1-approach)*b.lean
        place(i*2,b.x,lowerY,lowerR,lowerR*(1+.045*joined),.77,appear*.88,.14)
        place(i*2+1,upperX,upperY,upperRx,upperRy,.79,appear*(1-joined)*.9,sliding)
      }
      visibility.needsUpdate=true
      slide.needsUpdate=true
      mesh.instanceMatrix.needsUpdate=true
    }
    update({time:0,delta:0,motion:true})
    return {group,update}
  }
} satisfies EffectAsset
export default waterDroplets
