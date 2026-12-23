import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** An arcade sprite sheet coming apart: a dithered block bank in the corner sheds chunky pixels, hearts, coins and stars into the wind. */
const BITS=/* glsl */`uniform float uBack;
/* 5-stop sunset ramp with a cyan spark colour */
vec3 arcade(float x){x=floor(clamp(x,0.,.999)*5.);return x<1.?vec3(.23,.11,.42):x<2.?vec3(.56,.14,.55):x<3.?vec3(.95,.25,.42):x<4.?vec3(1.,.55,.23):vec3(1.,.84,.36);}
/* How solid the bank is at p; it frays along a wandering edge. */
float bank(vec2 p){float b=mix(1.,.72,uBack);return .98*b-(p.x+5.)*.205-(p.y+3.1)*mix(.40,.62,uBack)+.62*(vnoise(p*.95+vec2(-uTime*.10,uTime*.04))-.5)+.05*sin(uTime*.5);}
/* moulded block: lit top-left bevel, shaded lower-right */
vec3 bevel(vec3 c,vec2 q){float e=.70;float hi=step(e,q.y)*step(-q.x,q.y)+step(e,-q.x)*step(q.y,-q.x)*0.7,lo=step(e,-q.y)*step(q.x,-q.y)+step(e,q.x)*step(-q.y,q.x)*.8;return mix(mix(c,vec3(1.),.38*min(hi,1.)),c*.52,min(lo,1.)*.75);}
`
export default {
 kind:'effect',id:'pixel-particles',title:'Pixel particles',
 create:ctx=>{
  const uBack={value:ctx.mode==='back'?1:0}
  return createFx(ctx,'pixel-particles',fx=>{
  fx.field(BITS+/* glsl */`vec4 fx(vec2 p){
   const float g=.20;vec4 c=vec4(0.);
   for(float k=0.;k<2.;k++){
    vec2 q=p+(k<1.?vec2(-.07,.11):vec2(0.)),id=floor(q/g),f=(fract(q/g)-.5)*2.;float m=bank((id+.5)*g),h=h21(id),dither=mod(id.x+id.y*2.,4.)/4.;
    float on=step(h*.62+dither*.20,m*1.25);if(on<.5)continue;
    if(k<1.)c=over(c,body(vec3(.13,.05,.22),.30));
    else{float beat=floor(uTime*3.+h*8.),wink=step(.965,h21(id+beat*.37));vec3 col=arcade(1.02-m*.92+(h-.5)*.22);col=mix(col,vec3(.36,.90,.94),wink);c=over(c,body(bevel(col,f),1.));}}
   return c;}`,{uBack})
  fx.sprites(230,BITS+/* glsl */`varying float vKind;varying float vHeat;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float life=mix(5.,10.,s.y),t=fract(s.x+uTime/life);
   vec2 o=vec2(mix(-4.7,-.2,s.z),0.);o.y=-3.05+max(.1,(.90*mix(1.,.72,uBack)-(o.x+5.)*.205)/mix(.40,.62,uBack))*mix(.35,1.05,s.w);
   /* tear off slowly, then the wind takes over */
   float a=t*t*(1.6-.6*t);vec2 p=o+vec2(mix(2.4,7.4,s.y)*a,mix(.25,2.5,s.w)*a+.24*sin(t*7.+s.z*20.)*t);p+=curl(p*.6+uTime*.06)*.28*t;
   vKind=i>.965?1.:i>.93?2.:i>.90?3.:0.;vHeat=mix(.30,1.,t)+(s.z-.5)*.35;
   float step0=vKind>0.?.21:(t<.40?.10:t<.72?.075:.05)*(s.w>.8?1.45:1.);pos=vec3(p,0.);size=vec2(step0)*1.5;angle=0.;fade=step(.02,t)*(t>.90?(fract(uTime*3.+s.x)>.5?.0:1.):1.)*step(t,.97);}`,
  BITS+/* glsl */`varying float vKind;varying float vHeat;
  /* 7 × 7 one-bit art */
  float bit(vec2 q){ivec2 c=ivec2(floor((q*.5+.5)*7.));if(c.x<0||c.y<0||c.x>6||c.y>6)return 0.;int y=6-c.y,r;
   if(vKind<1.5)r=y==0?54:y==1?127:y==2?127:y==3?127:y==4?62:y==5?28:8;
   else if(vKind<2.5)r=y==0?8:y==1?8:y==2?28:y==3?127:y==4?28:y==5?8:8;
   else r=y==0?28:y==1?62:y==2?127:y==3?127:y==4?127:y==5?62:28;
   return float((r>>(6-c.x))&1);}
  float solid(vec2 q){return vKind>.5?bit(q):step(max(abs(q.x),abs(q.y)),1.);}
  vec4 fx(vec2 q,vec4 s,float fade){q*=1.5;q+=vec2(.12,-.18);float on=solid(q),sh=solid(q+vec2(-.30,.42));vec3 c;
   if(vKind>.5){vec2 f=(fract((q*.5+.5)*7.)-.5)*2.;c=vKind<1.5?vec3(.95,.22,.38):vKind<2.5?vec3(.36,.90,.94):vec3(1.,.74,.20);c=mix(c,vec3(1.),step(.4,q.y)*step(q.x,-.15)*step(-.75,q.x)*.65);c*=q.y<-.35?.74:1.;if(vKind>2.5&&abs(q.x)<.15&&abs(q.y)<.45)c*=.62;}
   else c=bevel(s.w>.93?vec3(.36,.90,.94):arcade(vHeat),q);
   return over(body(vec3(.13,.05,.22),sh*.24*fade),body(c,on*fade));}`,{uBack})
 },4)}
} satisfies EffectAsset
