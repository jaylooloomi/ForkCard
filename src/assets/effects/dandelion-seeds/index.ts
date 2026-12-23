import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** One dandelion clock at the card's corner, caught as the wind takes it: seeds tear loose and parachute away across the sky. */
const CLOCK=/* glsl */`uniform vec3 uClock;uniform float uBack;
vec2 heart(){return uClock.xy+vec2(.055*sin(uTime*.9)+.03*sin(uTime*2.1),.02*sin(uTime*1.3));}
/* A pappus: fine rays from a hub. ry squashes it as the parasol turns edge-on. */
float pappus(vec2 q,float n,float ph){float d=length(q),a=atan(q.y,q.x),k=(a/6.2832+.5)*n,cell=floor(k),h=h11(cell+ph*37.),f=abs(fract(k)-.5-(h-.5)*.35)*6.2832/n*d,len=mix(.80,1.,h);
 float w=mix(.020,.034,smoothstep(0.,1.,d));return smoothstep(w,w*.25,f)*smoothstep(len,len-.12,d);}
`
export default {
 kind:'effect',id:'dandelion-seeds',title:'Dandelion seeds',
 create:ctx=>{
  const back=ctx.mode==='back',uniforms={uBack:{value:back?1:0},uClock:{value:back?[-4.0,-1.75,.84]:[-3.62,-1.86,1.06]}}
  return createFx(ctx,'dandelion-seeds',fx=>{
  fx.field(CLOCK+/* glsl */`vec4 fx(vec2 p){
   /* meadow air: gives white silk something to stand against on pale stock */
   float n=fbm(p*vec2(.45,.7)+vec2(-uTime*.06,2.)),low=smoothstep(1.2,-3.1,p.y+1.2*(n-.5)),copy=1.-smoothstep(1.4,2.3,p.x)*.65;
   vec4 c=body(mix(mix(vec3(.55,.76,.84),vec3(.38,.62,.50),low),vec3(.05,.10,.11),uDark),low*mix(.62,.45,uDark)*copy*(1.-.5*uBack));
   vec2 h=heart(),v=p-h;float R=uClock.z,L=length(v);
   c=over(c,glow(vec3(1.,.86,.58),exp(-L*L/(R*R)*.9)*.30*uDark,0.));c=over(c,body(vec3(1.,.98,.90),exp(-L*L/(R*R)*1.4)*.42*(1.-uDark)));
   /* stem: bends more towards the head, one lit side */
   float s=clamp((h.y-p.y)/(h.y+3.1),0.,1.),sx=h.x+.34*s*s-.10*s,dx=p.x-sx,wd=.040+.014*s;
   if(p.y<h.y){float a=smoothstep(wd+.012,wd-.006,abs(dx));c=over(c,body(vec3(.13,.17,.10),(1.-uDark)*.25*smoothstep(.12,.0,abs(dx-.07))));c=over(c,body(mix(vec3(.24,.36,.14),vec3(.66,.78,.40),smoothstep(wd,-wd,dx)),a));}
   /* beaks: seeds still standing on the head */
   float a=atan(v.y,v.x),k=a*13.,f=abs(fract(k)-.5)/13.*L,beak=smoothstep(.014,.003,f)*smoothstep(R*.86,R*.7,L)*step(.10,L);
   c=over(c,body(mix(vec3(.52,.47,.38),vec3(.86,.82,.70),uDark),beak*.55));
   float core=length(v*vec2(1.,1.1)),bump=vnoise(v*46.);
   c=over(c,body(mix(vec3(.24,.15,.08),vec3(.68,.50,.28),clamp(.45+(-v.x+v.y)*3.4+bump*.35,0.,1.)),smoothstep(.155,.135,core+.02*bump)));
   return c;}`,uniforms)
  /* the globe: parasols on a Fibonacci sphere, far side first; the lee side has already gone bald */
  fx.sprites(118,CLOCK+/* glsl */`varying float vZ;varying vec2 vR;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float z=i*2.-1.,a=i*170.*2.39996,r=sqrt(max(0.,1.-z*z)),br=1.+.012*sin(uTime*1.7+s.x*20.);vec2 d=vec2(cos(a),sin(a))*r;vec2 h=heart();pos=vec3(h+d*uClock.z*.84*br,0.);vZ=z;
   float k=uClock.z*.335;size=vec2(k,k*mix(.30,1.,abs(z)));angle=atan(d.x,d.y);vR=d;fade=step(d.x*.75+d.y*.62+.35*(s.y-.5),.46);}`,
  CLOCK+/* glsl */`varying float vZ;varying vec2 vR;vec4 fx(vec2 q,vec4 s,float fade){
   float d=length(q),p=pappus(q,17.,s.x),front=smoothstep(-1.,1.,vZ),lit=clamp(.5+.5*dot(normalize(vec3(vR,vZ+.2)),vec3(-.5,.65,.57)),0.,1.);
   vec3 c=mix(mix(vec3(.46,.50,.52),vec3(1.,.995,.97),lit),mix(vec3(.42,.46,.50),vec3(1.,.97,.88),lit),uDark);float silk=smoothstep(1.,.3,d)*.14;
   vec4 under=body(vec3(.24,.27,.27),pappus(q-vec2(.05,-.06),17.,s.x)*.34*(1.-uDark)*front);
   return over(under,body(c,(p*mix(.45,.98,front)+silk)*fade))*fade;}`,uniforms)
  /* flyers: whole seeds hanging under their parasols, swinging on gusts */
  fx.sprites(34,CLOCK+/* glsl */`varying float vTurn;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float near=i*i,life=mix(15.,9.,s.y),t=fract(s.x+uTime/life);vec2 h=heart()+uClock.z*.8*normalize(vec2(1.,mix(-.2,1.2,s.z)));
   float e=t*t*(1.8-.8*t);vec2 p=h+vec2(e*(9.2),(mix(-.95,3.2,s.w)*mix(1.,.72,uBack))*pow(e,.8)+.22*sin(uTime*.8+s.z*30.)*t);p+=curl(p*.5-vec2(uTime*.12,0.)+s.w)*.40*smoothstep(0.,.3,t);
   pos=vec3(p,0.);size=vec2(mix(.17,.56,near)*mix(.55,1.,smoothstep(0.,.10,t)));float gust=sin(uTime*(.9+.5*s.y)+s.x*40.);angle=.42+.34*gust-.5*(1.-smoothstep(0.,.2,t));vTurn=.5+.5*sin(uTime*.5+s.z*30.);
   fade=smoothstep(0.,.05,t)*smoothstep(1.,.92,t)*smoothstep(4.9,4.3,p.x);}`,
  CLOCK+/* glsl */`varying float vTurn;
  float seedMask(vec2 q,vec4 s,out float nut,out float hub){
   vec2 o=q-vec2(0.,.34);float sq=mix(.30,.52,vTurn);
   /* parasol from the side: rays rise and spread, near rim closing the ellipse */
   float a=atan(o.x,o.y+.02),L=length(o),n=19.,k=(a/2.5+.5)*n,h=h11(floor(k)+s.x*31.),f=abs(fract(k)-.5-(h-.5)*.3)*2.5/n*L,open=smoothstep(1.22,1.10,abs(a));
   float rim=mix(.46,.60,h)*(1.-.22*(1.-cos(a)));float rays=smoothstep(.020,.005,f)*smoothstep(rim,rim-.05,L)*open;
   vec2 e=o-vec2(0.,.30);float crown=pappus(e/vec2(.60,.60*sq)*1.02,21.,s.y)*.85;rays=max(rays,crown);
   float bend=q.x-.045*sin((q.y+.7)*2.2),stalk=smoothstep(.017,.006,abs(bend))*step(-.72,q.y)*step(q.y,.35);
   vec2 u=vec2(bend,q.y+.80);float wd=.052*pow(max(0.,1.-pow(abs(u.y)/.17,1.6)),.7);nut=smoothstep(.010,-.010,abs(u.x)-wd)*step(abs(u.y),.17);hub=smoothstep(.040,.02,length(o));
   return max(rays,stalk);}
  vec4 fx(vec2 q,vec4 s,float fade){float nut,hub,n2,h2;float m=seedMask(q,s,nut,hub),sh=max(seedMask(q-vec2(.055,-.075),s,n2,h2),n2);
   vec3 silk=mix(vec3(.99,.985,.96),vec3(1.,.97,.89),uDark);vec4 c=body(vec3(.20,.23,.25),sh*mix(.46,.0,uDark)*fade);
   float d=length(q-vec2(0.,.60));c=over(c,glow(vec3(1.,.9,.7),uDark*.20*smoothstep(.45,0.,d)*fade,0.));c=over(c,body(vec3(1.),(1.-uDark)*.22*smoothstep(.40,.05,d)*fade));
   c=over(c,body(silk,m*fade*.96));c=over(c,body(mix(vec3(.27,.16,.08),vec3(.74,.54,.30),clamp(.5-q.x*9.,0.,1.)),max(nut,hub*.8)*fade));return c;}`,uniforms)
 },4)}
} satisfies EffectAsset
