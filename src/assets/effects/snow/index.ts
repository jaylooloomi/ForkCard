import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** First quiet snowfall: fat clumped flakes drift past near, mid and far, settling into a moonlit bank. */
export default {
 kind:'effect',id:'snow',title:'Snow',
 create:ctx=>createFx(ctx,'snow',fx=>{
  const flake=(size:string,speed:string,soft:string)=>/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float life=uTime*(${speed})+s.y,t=fract(life),c=floor(life),r=${size},g=.35*sin(uTime*.23)+.25*sin(uTime*.11+1.);
   pos=vec3(mix(-5.,5.,h11(c*2.3+i*797.))+g*(1.+r*4.)+.22*sin(t*9.+s.x*30.)+.10*sin(t*21.+s.z*40.),3.1-t*5.95+.05*sin(t*18.+s.x*30.),0.);
   size=vec2(r);angle=uTime*(s.w-.5)*.9+s.x*6.3;fade=smoothstep(0.,.08,t)*smoothstep(1.,.93,t)*smoothstep(4.95,4.6,abs(pos.x))*${soft};}`
  // Winter air and the bank. The bank is drawn before the nearer flakes so they fall in front of it.
  const sink=fx.face==='back'?'-.38':'0.'
  fx.field(/* glsl */`
  float crest(float x,float s){return .62+.24*sin(x*.52+s)+.13*sin(x*1.13+s*2.3)+.05*sin(x*2.7+s*5.);}
  vec4 bank(vec4 c,vec2 p,float s,float lift,vec3 shade,vec3 lit){
   float y=p.y+3.1,h=crest(p.x,s)+lift,d=h-y;h+=(fbm(p*vec2(5.,2.)+s)-.5)*.07;d=h-y;float e=.022+.02*vnoise(p*22.);float a=smoothstep(-e,e,d);if(a<=0.)return c;
   float slope=(crest(p.x+.05,s)-crest(p.x-.05,s))/.1,l=clamp(.62-slope*1.1+(fbm(rot(.35)*p*vec2(1.3,3.6)+s)-.5)*1.1+(vnoise(p*34.)-.5)*.16,0.,1.);
   vec3 k=mix(shade,lit,l*smoothstep(1.15,.0,d));k=mix(k,vec3(1.),smoothstep(.16,.0,d)*.45);
   vec2 g=p*17.,i=floor(g);float h0=h21(i+s*9.),sp=smoothstep(.3,.0,length(fract(g)-.2-.6*h22(i)))*step(.90,h0)*pow(.5+.5*sin(uTime*(.8+h0)+h0*90.),6.);
   return over(c,body(mix(k,vec3(1.),sp),a*.97));}
  vec4 fx(vec2 p){
   float y=p.y+3.1,n=fbm(rot(.5)*vec2(p.x*.32-uTime*.05,y*.5));float air=smoothstep(4.8,.4,y)*(.35+.9*n);
   vec4 c=body(mix(vec3(.46,.66,.92),vec3(.20,.30,.46),uDark),air*mix(.50,.5,uDark));
   if(y<1.7){c=bank(c,p,1.3,.22+(${sink}),mix(vec3(.62,.73,.88),vec3(.20,.29,.44),uDark),mix(vec3(.84,.90,.97),vec3(.42,.54,.72),uDark));
    c=bank(c,p,4.1,-.08+(${sink})*.6,mix(vec3(.66,.77,.92),vec3(.32,.43,.62),uDark),mix(vec3(.97,.98,1.),vec3(.72,.82,.95),uDark));}
   return c;}`)
  const dot=/* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q),a=smoothstep(1.,.35,d),sh=smoothstep(1.,.45,length(q-vec2(.1,-.16)));
   return over(body(vec3(.32,.45,.64),sh*.42*(1.-uDark)),body(vec3(1.),a*mix(1.,.85,uDark)))*fade;}`
  fx.sprites(240,flake('mix(.028,.055,s.z)','mix(.055,.085,s.x)','.9'),dot)
  // Mid flakes are clumps of dendrites: six feathered arms, lit from the upper left.
  fx.sprites(74,flake('mix(.10,.20,s.z*s.z)','mix(.085,.13,s.x)','1.'),/* glsl */`
  float arms(vec2 q,float k){float a=atan(q.y,q.x),r=length(q);a=mod(a+.5236,1.0472)-.5236;vec2 u=abs(vec2(cos(a),sin(a))*r);
   float d=u.y-.055*(1.15-u.x);for(int j=0;j<3;j++){float x0=.28+float(j)*.21;vec2 v=u-vec2(x0,0.);float l=(.30-.06*float(j))*k;float w=clamp(dot(v,vec2(.5,.866)),0.,l);d=min(d,length(v-vec2(.5,.866)*w)-.036);}
   return max(d,r-.88);}
  vec4 fx(vec2 q,vec4 s,float fade){
   float e=fwidth(q.x)*1.1+.015,d=arms(q,.7+.6*s.w),a=smoothstep(e,-e,d),fuzz=smoothstep(.75,.05,length(q))*.42;
   vec2 o=rot(-(uTime*(s.w-.5)*.9+s.x*6.3))*vec2(.07,-.11);float sh=max(smoothstep(e+.12,-e,arms(q-o,.7+.6*s.w)),smoothstep(.95,.1,length(q-o))*.45);
   vec4 c=body(vec3(.27,.40,.60),sh*.55*(1.-uDark*.55));return over(c,body(mix(vec3(.93,.97,1.),vec3(1.),a),max(a,fuzz)))*fade;}`)
  fx.sprites(13,flake('mix(.26,.50,s.z)','mix(.13,.19,s.x)','mix(.45,.75,s.w)'),/* glsl */`vec4 fx(vec2 q,vec4 s,float fade){
   float d=length(q)*(1.+.03*sin(atan(q.y,q.x)*2.+s.x*20.)),a=smoothstep(1.,.25,d);vec4 c=body(vec3(.36,.49,.68),smoothstep(1.,.3,length(q-vec2(.05,-.12)))*.32*(1.-uDark));
   return over(c,body(mix(vec3(.86,.92,1.),vec3(1.),a),a*.85))*fade;}`)
 },4.6)
} satisfies EffectAsset
