import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Craft glitter spilled in one generous swoosh: thousands of hexagonal mirrors, each catching a travelling light on its own beat. */
const SPILL=/* glsl */`uniform float uBack;
/* 1 in the thick of the spill → 0 on bare card */
float spill(vec2 p){float x=(p.x+5.)/10.,m=-3.1+.62*exp(-pow((x-.40)/.17,2.))+.20*sin(p.x*1.3+.6),w=(.42+.50*exp(-pow((x-.34)/.26,2.))+.16*sin(p.x*.9+1.))*mix(1.,.62,uBack);
 float d=(p.y-m)/w;float n=vnoise(p*1.7)*.8+vnoise(p*5.1)*.45;return clamp(exp(-d*d*(d>0.?.85:.35))*1.25+(n-.62)*.75,0.,1.)*smoothstep(1.9,.1,d);}
vec3 foil(float k,float l){vec3 a=k<.52?vec3(.99,.60,.57):k<.86?vec3(1.,.80,.50):k<.95?vec3(.86,.36,.62):vec3(.52,.84,.94);vec3 dk=a*a*vec3(.80,.66,.74);return mix(dk,mix(a,vec3(1.,.97,.93),smoothstep(.55,1.,l)),smoothstep(.0,.55,l));}
`
export default {
 kind:'effect',id:'glitter',title:'Glitter',
 create:ctx=>{
  const uBack={value:ctx.mode==='back'?1:0}
  return createFx(ctx,'glitter',fx=>{
  fx.field(SPILL+/* glsl */`
  float hex(vec2 p){p=abs(p);return max(p.x*.866+p.y*.5,p.y);}
  /* One scatter of flakes. Jitter, size and tilt are per flake; layers are turned against each other so no lattice survives. */
  vec4 layer(vec2 p,float scale,float turn,float seed,float mass){
   vec2 q=rot(turn)*p*scale+seed*7.;q+=vec2(vnoise(q*.18),vnoise(q*.18+9.))*1.2;vec2 id=floor(q),r=h22(id+seed*13.),f=fract(q)-.5-(r-.5)*.34;
   float pick=h21(id*1.7+seed*5.);if(pick>mass)return vec4(0.);
   float R=mix(.20,.40,h21(id+3.3)),d=hex(rot(r.x*6.28)*f)-R,aa=scale*.0075;
   vec2 tilt=(h22(id*1.3+seed)-.5)*2.;vec2 sun=vec2(sin(uTime*.55+p.x*.45),cos(uTime*.43+p.y*.6))*.85+uLook*.5;
   float near=1.-length(tilt-sun)*.62,l=clamp(.24+.40*tilt.y+.26*tilt.x+.12*r.y,.0,.72);float flash=smoothstep(.50,.76,near);
   float a=smoothstep(aa,-aa,d),rim=smoothstep(-.10,-.02,d);
   float sh=smoothstep(.16,-.06,hex(rot(r.x*6.28)*(f-vec2(.07,-.10)))-R);
   vec3 c=foil(r.y,max(l,near*.62))*(1.-.22*rim);c=mix(c,vec3(1.,.98,.95),flash);
   return over(body(vec3(.24,.10,.14),sh*.42*(1.-.5*uDark)),body(c,a));}
  vec4 fx(vec2 p){
   float m=spill(p);if(m<.02)return vec4(0.);
   vec4 c=body(vec3(.80,.46,.46),smoothstep(.35,1.,m)*mix(.7,.6,uDark));
   c=over(c,layer(p,24.,.3,1.,m*1.15));c=over(c,layer(p,18.,1.15,2.,m*1.0));c=over(c,layer(p,13.,2.2,3.,m*m*.95));c=over(c,layer(p,8.5,.75,4.,m*m*.30));
   return c;}`,{uBack})
  /* flakes still falling into the pile: gravity, flutter, tumbling */
  fx.sprites(110,SPILL+/* glsl */`varying float vL;varying float vA;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float t=fract(s.x+uTime*mix(.055,.12,s.w)),x=mix(-4.6,4.6,fract(s.y*1.3+i*.37));x+=.22*sin(t*9.+s.z*30.)*(.4+s.w);
   pos=vec3(x,mix(2.9,-2.75,t*(.55+.45*t)),0.);float a=uTime*mix(2.,5.,s.z)+s.y*50.,r=mix(.018,.046,pow(i,3.));vL=.5+.5*cos(a);
   size=vec2(r,r*(.30+.70*abs(cos(a*.5))))*1.4;angle=s.w*6.28+uTime*(s.y-.5)*2.;fade=smoothstep(0.,.08,t)*smoothstep(1.,.90,t);}`,
  SPILL+/* glsl */`varying float vL;vec4 fx(vec2 q,vec4 s,float fade){vec2 a=abs(q);float h=max(a.x*.866+a.y*.5,a.y),f=smoothstep(.70,.60,h),fl=pow(vL,10.);
   return over(glow(foil(s.y,.5),pow(max(0.,1.-length(q)),2.)*fade*(.3+fl),0.),over(body(foil(s.y,vL),f*fade),vec4(f*fl*fade*.55)));}`,{uBack})
  /* star flashes jumping between flakes that have just hit the light */
  fx.sprites(64,SPILL+/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float k=mix(.5,.9,s.z),n=floor(uTime*k+s.x),t=fract(uTime*k+s.x);vec2 p=vec2(mix(-4.6,4.6,h11(n*2.3+s.y*83.)),mix(-2.95,-1.2,h11(n*5.1+s.w*47.)));pos=vec3(p,0.);
   size=vec2(mix(.18,.74,pow(s.w,3.)));angle=.35;fade=pow(sin(t*3.1416),3.)*smoothstep(.18,.5,spill(p));}`,
  /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){vec2 a=abs(q);float d=length(q),x=exp(-a.y*36.)*pow(max(0.,1.-a.x),2.)+exp(-a.x*36.)*pow(max(0.,1.-a.y),2.);
   return glow(vec3(1.,.66,.62),(x*.5+pow(max(0.,1.-d),3.)*.35)*fade,(exp(-d*d*110.)+x*.9)*fade);}`,{uBack})
 },3)}
} satisfies EffectAsset
