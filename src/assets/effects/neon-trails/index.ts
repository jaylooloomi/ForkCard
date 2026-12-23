import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Long-exposure traffic of light: a bundle of gas-tube strands sweeps in from the foreground and dives towards a vanishing point. */
export default {
 kind:'effect',id:'neon-trails',title:'Neon trails',
 create:ctx=>createFx(ctx,'neon-trails',fx=>{
  fx.field(/* glsl */`uniform float uBack;
  /* The miniature window is a dark room even on white stock: there light must add, not print as ink. */
  float room(vec2 p){float f=smoothstep(.0,-.09,length(vec2(p.x-3.165,max(p.y-1.51,0.)))-1.40)*smoothstep(-2.92,-2.83,p.y),b=smoothstep(-.45,-.54,p.y)*smoothstep(-2.92,-2.83,p.y)*smoothstep(4.58,4.49,abs(p.x));return max(uDark,mix(f,b,uBack));}
  float dk=0.;
  vec4 lit(vec3 c,float halo,float core){
   halo=clamp(halo,0.,1.);core=clamp(core,0.,1.);vec4 dark=vec4(c*halo+core,max(core*.9,halo*.18));
   float a=pow(halo,.68)*.94;vec4 ink=vec4(mix(c*c*.55+c*.38,c,halo)*a,a);ink=vec4(mix(ink.rgb,mix(vec3(1.),c,.08),core),max(ink.a,core));return mix(ink,dark,dk);}
  /* Recede behind the copy, the QR corner and the miniature world. */
  float stage(vec2 p){float copy=smoothstep(-1.85,-.75,p.y)*(1.-smoothstep(.9,2.,p.x)),win=smoothstep(1.5,2.3,p.x);
   float front=(1.-.55*copy)*(1.-.42*win),back=(1.-.62*smoothstep(-.85,.2,p.y))*(1.-smoothstep(.2,1.7,p.x)*smoothstep(-1.,-.15,p.y))*(1.-.22*smoothstep(-.4,-.8,p.y));return mix(front,back,uBack);}
  const float N=9.;
  /* Shared road curve; k = lane −1..1. Lanes pinch and cross once, like a twisted ribbon. */
  float road(float x,float k){
   float s=(x+5.)/10.,t=uTime*.10;
   float mid=mix(-2.5,-.55,s*s*(3.-2.*s))+.55*sin(s*6.4+.2+t)+.14*sin(s*11.-t*1.7);
   float twist=cos(s*4.6+.1+t*.8);
   return mid+k*twist*mix(1.25,.24,s)*(1.-.25*uBack);}
  vec4 fx(vec2 p){
   dk=room(p);
   vec4 c=vec4(0.);float s=(p.x+5.)/10.;
   float y0=road(p.x,0.),near=mix(1.55,.62,clamp(s,0.,1.));
   /* Wet dark air around the bundle: carries the light on paper, deepens it on black. */
   float air=exp(-pow((p.y-y0)/(.80*near),2.));c=body(vec3(.10,.03,.19),air*mix(.15,.22,dk)*(.82+.36*vnoise(vec2(p.x*.8-uTime*.25,p.y*1.6))));
   for(float i=0.;i<N;i++){
    float h=h11(i*5.31+2.),k=(i/(N-1.)*2.-1.)+.12*(h-.5),e=.02,y=road(p.x,k),sl=(road(p.x+e,k)-y)/e;
    float d=abs(p.y-y)/sqrt(1.+sl*sl),thick=mix(.052,.017,clamp(s,0.,1.))*(.6+.8*h);
    /* A head races along and its tail decays exactly like an exposure trail. */
    float run=fract(s*.62+h*3.7-uTime*mix(.085,.17,h)*(mod(i,3.)<1.?-1.:1.));if(mod(i,3.)<1.)run=1.-run;
    float cap=smoothstep(1.,.955,run),tail=pow(run,2.6)*cap,head=smoothstep(.93,.96,run)*cap,on=mix(.42,.22,dk)+.92*tail;
    vec3 col=mod(i,3.)<1.?vec3(.08,.82,1.):mod(i,3.)<2.?vec3(1.,.10,.52):vec3(.56,.20,1.);if(i==4.)col=vec3(1.,.58,.14);
    thick*=mix(1.35,1.,dk);float tube=smoothstep(thick,thick*.35,d),halo=exp(-d/(thick*mix(1.5,2.6,dk)))*.55+exp(-d/(thick*9.))*mix(.10,.24,dk);
    c=over(c,lit(col,clamp(tube*.9+halo,0.,1.)*on,tube*tube*(.18+.75*tail)*on+head*exp(-d*30.)*.6));}
   return c*stage(p);}`,{uBack:{value:ctx.mode==='back'?1:0}})
  /* Out-of-focus sparks thrown off the bundle, drifting the way the light travels. */
  fx.sprites(40,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float t=fract(s.x+uTime*mix(.03,.07,s.y)),x=mix(-4.7,4.7,t),u=(x+5.)/10.;
   float y=mix(-2.5,-.55,u*u*(3.-2.*u))+.55*sin(u*6.4+.2)+(s.z-.5)*mix(2.7,1.1,u);
   pos=vec3(x,y+.12*sin(uTime*.7+s.w*30.),0.);float r=mix(.075,.03,sqrt(i))*mix(1.,.6,u);size=vec2(r);angle=0.;fade=sin(t*3.1416)*(.5+.5*sin(uTime*(.8+s.y)+s.z*40.));}`,
  /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q),disc=smoothstep(1.,.82,d)*(.45+.55*smoothstep(.45,.95,d));
   vec3 c=s.w<.4?vec3(1.,.14,.55):s.w<.75?vec3(.10,.78,1.):vec3(.60,.26,1.);return glow(c,disc*.8*fade,smoothstep(.5,.1,d)*fade*.6);}`)
 },4)
} satisfies EffectAsset
