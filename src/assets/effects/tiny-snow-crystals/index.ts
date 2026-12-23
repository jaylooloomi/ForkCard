import type { Mesh, ShaderMaterial } from 'three'
import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Six-fold growth: every flake is a distance field grown from its own seed (plate, sector or fern dendrite). */
const FLAKE=/* glsl */`
float seg(vec2 p,vec2 a,vec2 b,float r0,float r1){vec2 d=b-a;float h=clamp(dot(p-a,d)/dot(d,d),0.,1.);return mix(r0,r1,h)-length(p-a-d*h);}
/* Positive inside the ice, in units of the arm length. */
float ice(vec2 q,vec4 s){
 float a=atan(q.y,q.x),k=1.0472;a=abs(mod(a+k*.5,k)-k*.5);vec2 p=length(q)*vec2(cos(a),sin(a));
 float plate=mix(.16,.34,s.x*s.x),hexD=plate-p.x,d=max(hexD,seg(p,vec2(0.),vec2(.95,0.),.036,.020));
 vec2 dir=vec2(.5,.8660);
 for(int i=0;i<6;i++){float f=float(i),r=h11(f*3.1+floor(s.y*997.)),x=.27+f*.118,len=(.40-abs(x-mix(.44,.60,s.z))*.62)*mix(.55,1.,r)*step(plate-.02,x);
  if(len>.02){vec2 o=vec2(x,0.);d=max(d,seg(p,o,o+dir*len,.024,.012));if(s.w>.4)d=max(d,seg(p,o+dir*len*.55,o+dir*len*.55+vec2(len*.36,0.),.014,.008));}}
 float tip=.075*mix(.6,1.4,s.w)-max(abs(p.x-.90)*.80+p.y*.55,p.y);return max(d,tip);}
/* Etched ridges and hexagonal growth rings inside the solid ice. */
float relief(vec2 q,vec4 s){float d=ice(q,s),a=atan(q.y,q.x),k=1.0472;a=abs(mod(a+k*.5,k)-k*.5);vec2 p=length(q)*vec2(cos(a),sin(a));
 return min(d,.030)+.010*smoothstep(.012,.0,p.y)+.007*smoothstep(.012,.004,abs(p.x-.10-.05*s.x))+.006*smoothstep(.010,.003,abs(p.x-.20));}
`
/** Flakes leave through the masked card edge instead of collecting along it. */
const sail=<T extends Mesh>(m:T)=>{const s=m.material as ShaderMaterial;s.vertexShader=s.vertexShader.replace('p.xy=clamp(p.xy,-lim,lim);','');return m}
/** Macro photograph of falling snow: stellar crystals turning slowly until a facet catches the light. */
export default {
 kind:'effect',id:'tiny-snow-crystals',title:'Tiny snow crystals',
 create:ctx=>createFx(ctx,'tiny-snow-crystals',fx=>{
  const place=(shadow:boolean)=>/* glsl */`varying vec3 vT;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float near=smoothstep(.90,.93,i);float r=mix(mix(.07,.36,pow(i/.92,2.2)),.78,near)*mix(.85,1.15,s.w);
   float t=fract(i*11.7+s.y+uTime*mix(.018,.040,i)),x=mix(-4.9,4.9,fract(i*5.618+s.x*.2));if(near>.5)x=mix(-4.4,1.2,fract(i*31.+s.z));
   pos=vec3(x+.35*sin(uTime*.35+s.z*30.)*(.5+i)-.7*(t-.5),mix(3.1+r,-3.1-r,t),0.);
   float a=uTime*mix(.35,.8,s.x)+s.z*50.;vec2 tl=vec2(.95*sin(a),.75*cos(a*.8+s.w*9.));vT=vec3(tl,near);
   size=vec2(r*cos(tl.x)*.98+r*.02,r*cos(tl.y));angle=s.w*6.28+uTime*(s.x-.5)*.5;fade=smoothstep(0.,.05,t)*smoothstep(1.,.95,t)*(1.-mix(.30,.96,near)*(1.-smoothstep(1.,2.,pos.x))*smoothstep(-2.0,-.2,pos.y));
   ${shadow?'pos.xy+=vec2(.15,-.21)*r*(1.+near*.6);size*=1.04;':''}}`
  fx.field(/* glsl */`vec4 fx(vec2 p){float n=fbm(p*vec2(.38,.55)+vec2(uTime*.03,uTime*.06)),v=smoothstep(.30,.85,n+.16*(length(p*vec2(.2,.32))-.5));return body(mix(vec3(.38,.56,.80),vec3(.22,.38,.62),uDark),v*mix(.22,.20,uDark));}`)
  const shade=sail(fx.sprites(76,FLAKE+place(true),FLAKE+/* glsl */`varying vec3 vT;vec4 fx(vec2 q,vec4 s,float fade){if(length(q)>1.)return vec4(0.);float a=smoothstep(-.07,.05,ice(q,s));return body(vec3(.14,.22,.40),a*fade*mix(.30,.30,uDark));}`))
  const ice=sail(fx.sprites(76,FLAKE+place(false),FLAKE+/* glsl */`varying vec3 vT;
  vec4 fx(vec2 q,vec4 s,float fade){
   if(length(q)>1.06)return vec4(0.);float d=ice(q,s),w=fwidth(d)*.9+.002+vT.z*.035,a=smoothstep(-w,w,d);if(a<.004)return vec4(0.);
   float e=.012,h=relief(q,s);vec2 g=vec2(relief(q+vec2(e,0.),s)-h,relief(q+vec2(0.,e),s)-h)/e;
   vec3 n=normalize(vec3(-g*1.1+vec2(sin(vT.x),sin(vT.y))*.75,1.)),L=normalize(vec3(-.45,.62,.66));
   float dif=clamp(dot(n,L),0.,1.),spec=pow(clamp(dot(n,normalize(L+vec3(0.,0.,1.))),0.,1.),38.),facet=pow(clamp(.5+.5*sin(vT.x*5.+vT.y*4.+s.y*20.),0.,1.),7.);
   float edge=smoothstep(.022,.0,d)*(1.-vT.z*.6);
   vec3 deep=mix(vec3(.22,.42,.68),vec3(.36,.60,.88),uDark),mid=mix(vec3(.62,.81,.95),vec3(.70,.88,1.),uDark);
   vec3 c=mix(deep,mid,smoothstep(.15,.75,dif));c=mix(c,vec3(.97,.995,1.),smoothstep(.55,.92,dif));c=mix(c,deep*.82,edge*mix(.85,.08,uDark)*(1.-dif*.45));
   c+=vec3(1.)*(spec*.55+facet*.38)+(hue(fract(dot(q,vec2(.6,.4))+vT.x*.6))-.4)*spec*.35;
   return body(min(c,1.),a*fade*mix(.95,.90,uDark));}`))
  ice.geometry.setAttribute('aSeed',shade.geometry.getAttribute('aSeed').clone())
  fx.sprites(90,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){float t=fract(s.y+uTime*mix(.03,.06,s.x));pos=vec3(mix(-4.9,4.9,s.z)+.25*sin(uTime*.5+s.w*30.),mix(3.1,-3.1,t),0.);size=vec2(mix(.018,.045,s.w*s.w));angle=0.;fade=smoothstep(0.,.06,t)*smoothstep(1.,.94,t)*(.55+.45*sin(uTime*2.+s.x*70.));}`,
  /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q);return mix(over(body(vec3(.22,.40,.68),smoothstep(1.,.3,d)*.6*fade),body(vec3(1.),smoothstep(.55,.25,d)*fade)),body(vec3(.86,.95,1.),smoothstep(1.,.2,d)*fade*.85),uDark);}`)
 })
} satisfies EffectAsset
