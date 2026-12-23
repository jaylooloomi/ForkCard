import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** A river of gold leaf dust poured through a sunbeam: dense fine grain in the current, tumbling flakes near the lens. */
const RIVER=/* glsl */`
/* Centre line of the current and its half width; u 0 left … 1 right. */
vec2 river(float u){return vec2(mix(-5.3,5.3,u),-1.78+.80*sin(u*5.3-.75+.12*sin(uTime*.23))+.26*sin(u*11.+uTime*.19)+.50*u);}
float bank(float u){return mix(.42,1.05,.5+.5*sin(u*6.6+1.2+uTime*.13));}
/* A leaf flake is a mirror: dark umber edge-on, amber in fill light, pale gold when it faces the sun. */
vec3 leaf(float l){return l<.5?mix(vec3(.47,.24,.04),vec3(.80,.47,.07),l*2.):mix(vec3(.80,.47,.07),vec3(1.,.86,.46),l*2.-1.);}
`
export default {
 kind:'effect',id:'golden-dust',title:'Golden dust',
 create:ctx=>createFx(ctx,'golden-dust',fx=>{
  fx.field(RIVER+/* glsl */`vec4 fx(vec2 p){
   float u=(p.x+5.3)/10.6;vec2 c=river(u);float w=bank(u),d=(p.y-c.y)/w;
   vec2 q=vec2(p.x*.7-uTime*.17,d*.9);q+=curl(q*.9)*.45;float n=fbm(q*1.7);
   float veil=exp(-d*d*1.1)*smoothstep(.22,.80,n),core=exp(-d*d*5.)*smoothstep(.35,.85,n);
   vec4 k=body(vec3(.42,.22,.04),veil*mix(.42,.20,uDark));
   return over(k,glow(vec3(1.,.66,.20),veil*.34+core*.30,core*.10));}`)
  const flow=/* glsl */`varying float vLit;varying float vSoft;
  void drift(float u,float across,float seed,out vec2 p){vec2 c=river(u);p=c+vec2(0.,across*bank(u));vec2 k=vec2(p.x*.55-uTime*.13,p.y*.7+seed*.6);p+=curl(k)*vec2(.30,.42)+curl(k*2.7+seed*3.)*.10;}`
  /* fine grain: brightness decides who you see, so the stream sparkles instead of dotting */
  fx.sprites(900,RIVER+flow+/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float u=fract(s.x+uTime*mix(.018,.040,s.w)),g=(s.y+s.z+fract(s.y*17.3)-1.5)*1.15;vec2 p;drift(u,g,s.w,p);pos=vec3(p,0.);
   float spin=cos(uTime*mix(1.2,3.8,s.z)+s.w*60.),r=mix(.013,.040,pow(s.w,3.));vLit=.5+.5*spin;vSoft=0.;
   size=vec2(r*(.45+.55*abs(spin)),r)*1.5;angle=s.y*6.28+uTime*(s.z-.5);fade=smoothstep(0.,.05,u)*smoothstep(1.,.95,u)*mix(1.,.45,smoothstep(.4,1.4,abs(g)));}`,
  RIVER+/* glsl */`varying float vLit;vec4 fx(vec2 q,vec4 s,float fade){
   vec2 a=abs(q);float f=max(a.x*.86+a.y*.5,a.y),face=smoothstep(.68,.52,f),flash=pow(vLit,14.),bloom=pow(max(0.,1.-length(q)),2.5);
   vec4 b=body(leaf(vLit*.92),face*fade);return over(glow(vec3(1.,.72,.24),bloom*(.25*uDark+.5*flash)*fade,0.),over(b,vec4(vec3(1.,.97,.82),1.)*face*flash*fade));}`)
  /* mid flakes: crumpled leaf with a bright fold and its own shadow on the card */
  fx.sprites(64,RIVER+flow+/* glsl */`varying float vA;varying vec2 vPose;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float u=fract(s.x+uTime*mix(.022,.046,s.w)),g=(s.y+s.z-1.)*1.25;vec2 p;drift(u,g,s.w,p);pos=vec3(p,0.);
   float r=mix(.07,.17,s.w*s.w*i);vPose=vec2(cos(uTime*mix(.7,1.7,s.z)+s.y*40.),cos(uTime*mix(.5,1.3,s.y)+s.x*40.));vLit=.5+.5*vPose.x*vPose.y;vSoft=smoothstep(.86,1.,i);
   size=vec2(r*1.5);angle=0.;vA=s.z*6.28+uTime*(s.x-.5)*1.2;fade=smoothstep(0.,.05,u)*smoothstep(1.,.95,u);}`,
  RIVER+/* glsl */`varying float vLit;varying float vA;varying vec2 vPose;varying float vSoft;
  float flake(vec2 q,vec4 s){q=rot(vA)*q;q/=vec2(.30+.70*abs(vPose.x),.45+.55*abs(vPose.y));float a=atan(q.y,q.x);return length(q)-(.52+.09*sin(a*3.+s.x*9.)+.06*sin(a*5.+s.y*20.)+.03*sin(a*11.+s.z*30.));}
  vec4 fx(vec2 q,vec4 s,float fade){
   float e=mix(.05,.34,vSoft),d=flake(q,s),face=smoothstep(e,-e,d),sh=smoothstep(.26,-.12,flake(q-vec2(.16,-.24),s));
   vec2 r=rot(vA)*q;float fold=vnoise(r*3.4+s.xy*20.),crease=pow(1.-abs(fold-.5)*2.,6.),lit=clamp(vLit*.75+(fold-.45)*.9+r.y*.12*sign(vPose.x),0.,1.);
   vec4 c=body(vec3(.22,.11,.03),sh*.30*(1.-.6*uDark)*(1.-vSoft)*fade);
   c=over(c,body(leaf(lit)+crease*vec3(.35,.27,.12),face*fade*mix(1.,.55,vSoft)));
   return over(c,vec4(vec3(1.,.96,.80),1.)*face*pow(lit,9.)*fade*.8);}`)
  /* a few four-point glints riding the brightest part of the stream */
  fx.sprites(16,RIVER+flow+/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float n=floor(uTime*.32+s.x),t=fract(uTime*.32+s.x),u=fract(h11(n*1.7+s.y*91.)*.92+.04);vec2 p;drift(u,(h11(n+s.z*57.)-.5)*1.1,s.w,p);pos=vec3(p,0.);size=vec2(mix(.16,.42,s.w*s.w));angle=.2;fade=pow(sin(t*3.1416),4.);}`,
  /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){vec2 a=abs(q);float d=length(q),x=exp(-a.y*30.)*pow(max(0.,1.-a.x),2.5)+exp(-a.x*30.)*pow(max(0.,1.-a.y),2.5);return glow(vec3(1.,.70,.22),(x*.7+pow(max(0.,1.-d),3.)*.5)*fade,(exp(-d*d*90.)+x*.75)*fade);}`)
 },6)
} satisfies EffectAsset
