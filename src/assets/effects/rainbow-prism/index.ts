import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

// The incoming near-white ray separates into ordered spectral rays after
// passing across a small triangular optical edge. The rays diverge, bend
// slightly, and feather out; this is a light impression, not a solid object.
const vertexShader = /* glsl */`
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`
const fragmentShader = /* glsl */`
varying vec2 vUv;
uniform float uPhase;
uniform float uSeed;

float lineDistance(vec2 p,vec2 a,vec2 b){
  vec2 ab=b-a;
  float t=clamp(dot(p-a,ab)/max(dot(ab,ab),.0001),0.0,1.0);
  return length(p-a-t*ab);
}
float beam(vec2 p,vec2 a,vec2 b,float thickness){
  return exp(-pow(lineDistance(p,a,b)/thickness,2.0));
}
vec3 spectrum(float s){
  if(s<.22)return mix(vec3(.82,.08,.12),vec3(.96,.43,.085),s/.22);
  if(s<.43)return mix(vec3(.96,.43,.085),vec3(.90,.75,.13),(s-.22)/.21);
  if(s<.61)return mix(vec3(.90,.75,.13),vec3(.13,.73,.31),(s-.43)/.18);
  if(s<.78)return mix(vec3(.13,.73,.31),vec3(.10,.46,.90),(s-.61)/.17);
  return mix(vec3(.10,.46,.90),vec3(.52,.19,.85),(s-.78)/.22);
}

void main(){
  vec2 p=vUv;
  float wobble=sin(uPhase+uSeed)*.034;
  float wobble2=cos(uPhase+uSeed*.6)*.022;
  vec2 entry=vec2(.40+wobble,.32);
  vec2 apex=entry+vec2(.12,.16);
  vec2 exitP=entry+vec2(.23,-.027);

  // Discrete optical boundary glints, nearly translucent; no opaque prism
  // silhouette. Its three line segments make the split origin legible.
  float prism=(beam(p,entry,apex,.012)+beam(p,apex,exitP,.012)+
      beam(p,entry,exitP,.010))*.075;
  float incident=beam(p,vec2(.04,.12+wobble2),entry,.030)*.17;
  incident+=beam(p,vec2(.04,.12+wobble2),entry,.073)*.065;
  float internalRay=beam(p,entry,exitP,.026)*.14;
  float base=prism+incident+internalRay;

  // The common source initially blends to nearly white. Separation grows
  // along the beam, leaving gaps and distinct chromatic rays near its end.
  float t=(p.y-exitP.y)/(.65);
  float fade=smoothstep(-.035,.085,t)*(1.0-smoothstep(.74,1.0,t));
  float k=clamp(t,0.0,1.0);
  vec3 weighted=vec3(.92,.88,.80)*base;
  float total=base;
#ifdef MOBILE_PRISM
  const int N=5;
#else
  const int N=7;
#endif
  for(int i=0;i<N;i++){
    float s=float(i)/float(N-1);
    float fan=(s-.5)*.67;
    float center=exitP.x+(-.10+fan+wobble2)*k+
       .043*sin(k*3.14159265)*sin(uPhase+uSeed+s*.4);
    float sigma=.020+.012*(1.0-k);
    float dx=p.x-center;
    float ray=exp(-pow(dx/sigma,2.0));
    float halo=exp(-pow(dx/(sigma*2.2),2.0));
    float weight=(ray*.17+halo*.033)*fade;
    // White near entry, a gentle visible color spread by the upper end.
    vec3 color=mix(vec3(.94,.90,.83),spectrum(s),smoothstep(.05,.58,k));
    weighted+=weight*color;
    total+=weight;
  }
  float edge=smoothstep(.012,.09,p.x)*(1.0-smoothstep(.91,.988,p.x))*
    smoothstep(.012,.08,p.y)*(1.0-smoothstep(.92,.988,p.y));
  float alpha=min(.46,total*edge);
  if(alpha<.0025)discard;
  gl_FragColor=vec4(weighted/max(total,.001),alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
const period=57
function seeded(seed:number,back:boolean){
  let n=((seed>>>0)^(back?0x00d5c818:0x3b718af2))>>>0
  n=Math.imul(n^(n>>>16),0x7feb352d)>>>0
  n=Math.imul(n^(n>>>15),0x846ca68b)>>>0
  return ((n^(n>>>16))>>>0)/4294967296*6.28318531
}

export default {
  kind:'effect', id:'rainbow-prism', title:'Rainbow Prism',
  create(ctx){
    const group=new THREE.Group()
    group.name='rainbow-prism'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const width=maxX-minX,height=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||
      width<=.05||height<=.05||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const inset=Math.min(width,height)*.015
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width-2*inset,height-2*inset),
      new THREE.ShaderMaterial({
        vertexShader,fragmentShader,
        uniforms:{uPhase:{value:0},uSeed:{value:seeded(ctx.seed,ctx.mode==='back')}},
        defines:ctx.mobile?{MOBILE_PRISM:1}:{},
        transparent:true,depthWrite:false,depthTest:true,
        blending:THREE.NormalBlending,side:THREE.FrontSide,
      }))
    mesh.name='prism-dispersed-light'
    mesh.position.set((minX+maxX)*.5,(minY+maxY)*.5,.78)
    mesh.renderOrder=5
    group.add(mesh)
    let phase=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time)){
        phase=((frame.time%period+period)%period)/period*(Math.PI*2)
      }
      mesh.material.uniforms.uPhase.value=phase
    }
    // All resources are reachable for host disposal. No per-frame heap work.
    return {group,update}
  }
} satisfies EffectAsset
