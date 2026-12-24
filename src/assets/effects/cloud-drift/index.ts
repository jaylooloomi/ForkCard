import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

const NOISE=/* glsl */`
float gn(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
 float a=dot(h22(i)*2.-1.,f),b=dot(h22(i+vec2(1,0))*2.-1.,f-vec2(1,0)),c=dot(h22(i+vec2(0,1))*2.-1.,f-vec2(0,1)),d=dot(h22(i+vec2(1,1))*2.-1.,f-vec2(1,1));
 return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
float gf(vec2 p){float a=.6,v=0.;for(int i=0;i<FX_OCTAVES-1;i++){v+=a*gn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}`

/** A high summer sky passing overhead: sunlit cumulus in three depths, sun on their shoulders, shade in their folds. */
export default {
 kind:'effect',id:'cloud-drift',title:'Cloud drift',
 create:ctx=>createFx(ctx,'cloud-drift',fx=>{
  fx.field(NOISE+/* glsl */`
  float puff(vec2 p){float a=.52,v=0.;for(int i=0;i<FX_OCTAVES;i++){float n=gn(p);v+=a*sqrt(n*n+.004)*2.3;p=mat2(1.6,1.2,-1.2,1.6)*p*1.08+3.7;a*=.5;}return v;}
  /* Optical depth of one deck: broad islands, flat-bottomed, broken up by round lobes. */
  float den(vec2 p,float s){float isl=gn(vec2(p.x*.34,p.y*.60)+s)*1.95+gn(vec2(p.x*.8,p.y*1.2)+s+5.)*.30;return isl+puff(p*.80+s)*.72-.50;}
  vec4 deck(vec4 c,vec2 p,float s,float cover,float a,float haze){
   vec2 q=p+.16*vec2(gn(p*1.3+s),gn(p*1.3+s+6.));float d=den(q,s)-cover;if(d<=0.)return c;
   vec2 sun=normalize(vec2(-.42,.90));float occ=max(0.,den(q+sun*.13,s)-cover)*.75+max(0.,den(q+sun*.34,s)-cover)*.95+max(0.,den(q+sun*.72,s)-cover)*.80;
   float T=exp(-occ*1.55),cov=1.-exp(-d*mix(5.2,3.4,haze)),lining=exp(-d*5.)*.35;
   vec3 sh=mix(vec3(.42,.56,.82),vec3(.075,.105,.20),uDark),md=mix(vec3(.80,.87,.96),vec3(.22,.28,.43),uDark),hi=mix(vec3(1.,.995,.965),vec3(.52,.59,.74),uDark);
   float l=clamp(T*1.12+lining*T,0.,1.);vec3 col=mix(mix(sh,md,smoothstep(.06,.48,l)),hi,smoothstep(.42,.98,l));col=mix(col,mix(vec3(.70,.83,.97),vec3(.12,.17,.30),uDark),haze);
   return over(c,body(col,cov*a));}
  vec4 fx(vec2 p){
   float t=uTime+40.;vec2 l=uLook*.06;
   float n=.5+gf(rot(.5)*vec2(p.x*.25-t*.02,p.y*.4));vec4 c=mix(body(vec3(.36,.64,.93),smoothstep(3.4,-2.2,p.y)*(.34+.6*n)*.78),body(vec3(.09,.15,.30),smoothstep(3.6,-2.6,p.y)*(.3+.6*n)*.75),uDark);
   /* The clouds part in front of the picture. */
   vec2 open=(p-vec2(2.55,.25))*vec2(.62,.72);
   float calm=.30*smoothstep(2.4,.2,p.x)*smoothstep(-.9,1.,p.y)+.13*smoothstep(1.5,2.4,p.x)+${fx.face==='back'?'.03':'.80*exp(-dot(open,open))'};
   c=deck(c,(p+l)*1.75+vec2(-t*.075,1.),2.,.0+calm,.62,.55);c=deck(c,(p+l*2.)*1.12+vec2(-t*.095,2.),8.,-.06+calm,.90,.18);
   c=deck(c,(p+l*4.)*.66+vec2(-t*.11,0.),21.,-.05+calm,.96,0.);return c*${fx.face==='back'?'.72':'1.'};}`)
 },6)
} satisfies EffectAsset
