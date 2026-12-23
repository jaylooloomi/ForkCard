import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`
const fragmentShader = /* glsl */ `
uniform float uPhase;
uniform float uSeed;
uniform float uWidthFactor;
uniform vec3 uDeep;
uniform vec3 uCyan;
uniform vec3 uFoam;
varying vec2 vUv;

// A narrow descending cascade widens only as it approaches the plunge
// pool. Motion is continuous downward, not a drifting fog overlay.
float sheet(float x,float y,float center,float phase,float seed){
  float radius=mix(.115,.23,pow(1.0-y,1.45))*uWidthFactor;
  float edge=abs(x-center);
  float curtain=1.0-smoothstep(radius*.76,radius,edge);
  float lane=(x-center)/max(radius,.001);
  float advect=y*30.0+phase*4.0;
  float ribbons=.50+.28*sin(lane*26.0+sin(advect*.25+seed))
               +.15*sin(lane*47.0+advect+seed);
  float broken=.5+.5*sin(advect+sin(lane*13.0+seed)*2.0);
  return curtain*max(.15,ribbons*.78+broken*.22);
}
float spray(vec2 p,float phase,float seed){
  // Each glint rises from the turbulent foot, fans outward, and
  // disperses. Fade at reset to preserve a seamless periodic loop.
  float value=0.0;
#ifdef WATERFALL_LIGHT
  const int NUM=5;
#else
  const int NUM=9;
#endif
  for(int i=0;i<NUM;i++){
    float f=float(i);
    float life=fract(phase/6.2831853*2.0+f*.6180339+seed*.17);
    float dir=sin(f*11.4+seed);
    vec2 c=vec2(.51+dir*life*.43,.125+.24*life*(1.0-life*.42));
    vec2 d=(p-c)*vec2(1.0,1.35);
    float r=mix(.008,.018,fract(f*.4142+seed));
    float envelope=smoothstep(0.0,.12,life)*(1.0-smoothstep(.62,1.0,life));
    value=max(value,(1.0-smoothstep(r*.18,r,length(d)))*envelope);
  }
  return value;
}
void main(){
  vec2 uv=vUv;
  float y=uv.y;
  float x=uv.x;
  float sway=.023*sin(y*7.0+uPhase+uSeed);
  float center=.42+sway;
  float curtain=max(sheet(x,y,center,uPhase,uSeed),.65*sheet(x,y,.73-sway*.7,uPhase*1.0,uSeed+4.1));
  float vertical=smoothstep(.085,.19,y)*(1.0-smoothstep(.865,.985,y));
  float flash=.5+.5*sin(y*38.0+uPhase*5.0+sin((x-center)*48.0+uSeed));
  float edge=smoothstep(.025,.11,x)*(1.0-smoothstep(.89,.975,x))
    *smoothstep(.018,.075,y)*(1.0-smoothstep(.94,.985,y));
  float current=curtain*vertical;
  vec3 water=mix(uDeep,uCyan,clamp(.23+current*.72,0.0,1.0));
  water=mix(water,uFoam,clamp(current*(.42+.35*flash),0.0,.85));

  // Foam is concentrated where falling water meets the base; diffuse
  // white mist billows independently above the lower edge.
  vec2 q=vec2((x-.5-sway*.6)*2.30,(y-.13)*6.6);
  float splash=exp(-dot(q,q)*2.0);
  float fanning=sin((x-.5)*29.0-uPhase*2.0+uSeed)*.16
               +sin((y-.08)*27.0+uPhase*3.0+uSeed*1.7)*.13;
  float vapor=clamp(splash*(.66+fanning),0.0,1.0)*(1.0-smoothstep(.25,.43,y));
  float glints=spray(uv,uPhase,uSeed)*(1.0-smoothstep(.32,.46,y));
  vec3 color=mix(water,uFoam,clamp(vapor*.88+glints*.95,0.0,1.0));
  float alpha=edge*clamp(current*(.24+.35*flash)+vapor*.26+glints*.32,0.0,.64);
  if(alpha<.003) discard;
  gl_FragColor=vec4(color,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
const period=9.6
const tau=2*Math.PI
function seedPhase(seed:number,back:boolean){
  let n=((seed>>>0)^(back?0x794f1d37:0x1fead32b))>>>0
  n=Math.imul(n^(n>>>16),0x7feb352d)>>>0
  n=Math.imul(n^(n>>>15),0x846ca68b)>>>0
  return ((n^(n>>>16))>>>0)/4294967296*tau
}

export default {
  kind:'effect',id:'waterfall-mist',title:'Waterfall Mist',
  create(ctx){
    const group=new THREE.Group()
    group.name='waterfall-mist'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||
      w<.075||h<.075||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const pad=Math.min(w,h)*.028
    const ww=w-2*pad,hh=h-2*pad
    const geo=new THREE.PlaneGeometry(ww,hh)
    const mat=new THREE.ShaderMaterial({
      uniforms:{
        uPhase:{value:0},uSeed:{value:seedPhase(ctx.seed,ctx.mode==='back')},
        uWidthFactor:{value:Math.min(1.15,Math.max(.28,hh/ww*.53))},
        uDeep:{value:new THREE.Color('#307886')},
        uCyan:{value:new THREE.Color('#85c9cd')},
        uFoam:{value:new THREE.Color('#e4f4f3')}
      },
      defines:ctx.mobile?{WATERFALL_LIGHT:1}:{},
      vertexShader,fragmentShader,
      transparent:true,depthWrite:false,depthTest:true,
      blending:THREE.NormalBlending,side:THREE.FrontSide
    })
    const plane=new THREE.Mesh(geo,mat)
    plane.name='descending-water-curtain';plane.renderOrder=5
    plane.position.set((minX+maxX)/2,(minY+maxY)/2,.78)
    group.add(plane)
    let phase=0
    return {group,update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))
        phase=(((frame.time%period)+period)%period)/period*tau
      mat.uniforms.uPhase.value=phase
    }}
  }
} satisfies EffectAsset
