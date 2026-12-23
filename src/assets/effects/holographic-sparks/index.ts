import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** A foil fountain: white-hot sparks arc and bounce under gravity while their trails split into diffraction colours, with slivers of hologram foil tumbling among them. */
const FOIL=/* glsl */`uniform float uBack;
/* Diffraction order colour: saturated but pearly, never raw RGB. */
vec3 holo(float x){return .56+.44*cos(6.2832*(x+vec3(.0,.36,.68)));}
/* Ballistic arc with air drag and one soft bounce off the card's lower edge. */
vec2 arc(vec2 e,vec2 v,float a){float k=.55;vec2 p=e+v*(1.-exp(-k*a))/k-vec2(0.,1.15*a*a);float f=-2.86;if(p.y<f){float over=f-p.y;p.y=f+over*.34*exp(-over*.55);}return p;}
/* Each spark relights with a fresh throw every cycle. */
void toss(vec4 s,float i,out float age,out vec2 e,out vec2 v){float life=mix(1.5,2.7,s.y),c=uTime/life+s.x,n=floor(c);age=fract(c)*life;vec4 r=vec4(h11(n*1.31+s.z*97.),h11(n*2.17+s.w*83.),h11(n*3.7+s.y*71.),0.);
 e=vec2(mix(-3.05,-3.6,uBack),mix(-2.72,-2.72,uBack));float a=mix(.32,1.95,pow(r.x,.85)),q=mix(2.8,8.2,r.y*r.y)*mix(1.,.82,uBack);v=vec2(cos(a),sin(a))*q;}
`
export default {
 kind:'effect',id:'holographic-sparks',title:'Holographic sparks',
 create:ctx=>{
  const uBack={value:ctx.mode==='back'?1:0}
  return createFx(ctx,'holographic-sparks',fx=>{
  fx.field(FOIL+/* glsl */`vec4 fx(vec2 p){
   vec2 e=vec2(mix(-3.05,-3.6,uBack),-2.72),v=p-e;float L=length(v),a=atan(v.y,v.x);
   /* Hologram haze: grating bands bending round the source, broken by drifting smoke */
   float n=fbm(p*1.1+vec2(-uTime*.12,uTime*.05)),band=L*.42+.22*sin(a*3.+uTime*.3)*smoothstep(0.,.8,L)*smoothstep(-.1,.6,v.y)+n*.55-uTime*.05+uLook.x*.2;
   float m=exp(-L*mix(.95,.60,uDark))*smoothstep(.18,.75,n)*smoothstep(-.55,.45,v.y),core=exp(-L*3.4);
   vec4 c=body(vec3(.13,.09,.26),m*mix(.80,.35,uDark));
   return over(c,glow(holo(band),m*mix(.42,.62,uDark),core*.9));}`,{uBack})
  /* foil slivers */
  fx.sprites(44,FOIL+/* glsl */`varying float vA;varying vec2 vT;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float age;vec2 e,v;toss(s,i,age,e,v);age*=1.25;float life=mix(1.5,2.7,s.y)*1.25;vec2 p=arc(e,v*.92,age*.80);pos=vec3(p,0.);
   vT=vec2(cos(uTime*mix(2.,4.5,s.z)+s.w*50.),cos(uTime*mix(1.4,3.,s.w)+s.z*50.));vA=s.x*6.28+uTime*(s.w-.5)*5.;size=vec2(mix(.12,.34,s.w*s.w));angle=0.;fade=smoothstep(0.,.10,age)*smoothstep(life,life*.72,age);}`,
  FOIL+/* glsl */`varying float vA;varying vec2 vT;
  float shard(vec2 q,vec4 s){q=rot(vA)*q;q/=vec2(.25+.75*abs(vT.x),1.);float d=dot(q,normalize(vec2(.9,.35+s.x)));d=max(d,dot(q,normalize(vec2(-.8,.5-s.y*.4))));d=max(d,dot(q,normalize(vec2(-.1+s.z*.3,-1.))));return d-.36;}
  vec4 fx(vec2 q,vec4 s,float fade){float d=shard(q,s),f=smoothstep(.05,-.03,d),sh=smoothstep(.22,-.08,shard(q-vec2(.14,-.22),s));vec2 r=rot(vA)*q;
   float l=.5+.5*vT.x*vT.y,fl=pow(l,8.);vec3 c=mix(vec3(.82,.84,.92),holo(r.y*.75+r.x*.35+vT.x*.8+s.z),.72)*(.50+.62*l);c=mix(c,vec3(1.),fl*.85+.35*smoothstep(-.10,-.02,d));
   return over(body(vec3(.12,.08,.22),sh*.32*(1.-.5*uDark)*fade),body(min(c,1.),f*fade));}`,{uBack})
  /* streaks: oriented along true velocity, longer when faster */
  fx.sprites(260,FOIL+/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float age;vec2 e,v;toss(s,i,age,e,v);float life=mix(1.5,2.7,s.y);vec2 p=arc(e,v,age),b=arc(e,v,max(0.,age-.035)),d=p-b;float sp=length(d)/.035;angle=atan(d.x,d.y);
   float r=mix(.045,.095,s.w*s.w);size=vec2(r,clamp(sp*.11,r*1.2,.80));pos=vec3(p-normalize(d+1e-5)*size.y*.6,0.);fade=smoothstep(0.,.05,age)*pow(1.-age/life,.5)*(.7+.3*sin(uTime*(14.+9.*s.x)+s.z*50.));}`,
  FOIL+/* glsl */`vec4 fx(vec2 q,vec4 s,float fade){
   float u=.5+.5*q.y,taper=mix(.10,.85,u*u)*smoothstep(1.,.90,u),x=abs(q.x)/max(taper,.02),line=smoothstep(1.,.35,x)*smoothstep(0.,.25,u),core=smoothstep(.55,.1,x)*smoothstep(.55,.92,u);
   vec3 c=holo(u*.85+s.z*.8+q.x*.18+uTime*.1);return glow(c,line*fade*(.55+.45*u),core*fade);}`,{uBack})
  /* where a spark burns out it pops into a tiny rainbow star */
  fx.sprites(34,FOIL+/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float age;vec2 e,v;toss(s,i,age,e,v);float life=mix(1.5,2.7,s.y),k=age/life;pos=vec3(arc(e,v,min(age,life*.72)),0.);size=vec2(mix(.16,.40,s.w*s.w)*smoothstep(.70,.80,k));angle=s.z*1.5;fade=smoothstep(.70,.78,k)*pow(1.-k,.7)*1.6;}`,
  FOIL+/* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q);vec2 a=abs(q),b=abs(rot(.785)*q);float x=exp(-a.y*30.)*pow(max(0.,1.-a.x),1.6)+exp(-a.x*30.)*pow(max(0.,1.-a.y),1.6)+.5*exp(-b.y*30.)*pow(max(0.,1.-b.x*1.6),2.)+.5*exp(-b.x*30.)*pow(max(0.,1.-b.y*1.6),2.);
   return glow(holo(d*1.2+s.x),(x*.9+.25*pow(max(0.,1.-d),2.))*fade,(exp(-d*d*70.)+x*.25*smoothstep(.5,.1,d))*fade);}`,{uBack})
 },3)}
} satisfies EffectAsset
