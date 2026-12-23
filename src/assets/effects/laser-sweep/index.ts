import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Concert lasers: two projectors scan opposing fans of hair-thin beams and a liquid sheet through rolling haze. */
export default {
 kind:'effect',id:'laser-sweep',title:'Laser sweep',
 create:ctx=>createFx(ctx,'laser-sweep',fx=>{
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
  float haze(vec2 p){vec2 q=p*vec2(.62,.95)-vec2(uTime*.16,uTime*.03);q+=curl(q*.8+uTime*.03)*.45;return smoothstep(.12,.92,fbm(q*1.25));}
  /* One projector: E origin, a0 aim, sp spacing, dirn ±1 facing. Returns light in x (halo) y (core) z (sheet). */
  vec3 projector(vec2 p,vec2 E,float a0,float sp,float dirn,float hz){
   vec2 v=p-E;v.x*=dirn;float L=length(v),halo=0.,core=0.,fall=1./(1.+L*.10);
   for(float i=0.;i<6.;i++){
    float a=a0+sp*(i-2.5),along=v.x*cos(a)+v.y*sin(a),perp=abs(-v.x*sin(a)+v.y*cos(a)),w=.013+.0022*L;
    float gate=step(0.,along)*(.72+.28*sin(uTime*1.9-i*1.1));
    core+=smoothstep(w,w*.25,perp)*gate;halo+=(exp(-perp/(w*2.6))*.62+exp(-perp/(w*12.))*.20)*gate;}
   float ang=atan(v.y,v.x),lo=a0-sp*2.5,hi=a0+sp*2.5,sheet=smoothstep(lo-.004,lo+.01,ang)*smoothstep(hi+.004,hi-.01,ang);
   return vec3(halo*fall*(.55+.65*hz),core*fall*(.60+.5*hz),sheet*fall*pow(hz,1.7));}
  vec4 fx(vec2 p){
   dk=room(p);
   float t=uTime,hz=haze(p);
   /* The scan eases in and out like a galvo cue rather than spinning at constant speed. */
   float sa=sin(t*.55),sb=sin(t*.43+1.9);sa=sa*(1.5-.5*sa*sa);sb=sb*(1.5-.5*sb*sb);
   vec2 A=vec2(-4.55,-2.72),B=vec2(4.55,-2.72);
   vec3 g=projector(p,A,.27+.15*sa,.044+.022*sin(t*.37),1.,hz),m=projector(p,B,.29+.14*sb,.040+.020*sin(t*.31+2.),-1.,hz);
   float floorFog=smoothstep(.9,-3.1,p.y);
   vec4 c=body(mix(vec3(.10,.12,.24),vec3(.02,.03,.05),dk),(.30+.42*hz)*floorFog*mix(.40,.50,dk));
   c=over(c,lit(vec3(1.,.07,.38),m.z*.42+m.x*.86,m.y*.80));
   c=over(c,lit(vec3(.10,1.,.42),g.z*.42+g.x*.86,g.y*.86));
   /* Apertures: a tight star that flares when the fan points straight at us. */
   for(float i=0.;i<2.;i++){vec2 e=p-(i<1.?A:B);vec3 col=i<1.?vec3(.10,1.,.42):vec3(1.,.07,.38);float d=length(e),f=exp(-d*3.6)*.8,x=exp(-abs(e.y)*34.-abs(e.x)*1.8)+exp(-abs(e.x)*34.-abs(e.y)*3.);c=over(c,lit(col,f+x*.5,exp(-d*17.)+x*.45));}
   return c*stage(p);}`,{uBack:{value:ctx.mode==='back'?1:0}})
  fx.sprites(46,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float t=fract(s.x+uTime*mix(.012,.03,s.y));pos=vec3(mix(-4.7,4.7,fract(s.z+t*.35)),mix(-2.9,.9,s.w*s.w)+.25*sin(t*6.28+s.y*9.),0.);
   float r=mix(.014,.040,s.y*s.y);size=vec2(r);angle=0.;fade=sin(t*3.1416)*pow(.5+.5*sin(uTime*(1.1+s.z)+s.w*50.),3.);}`,
  /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q),g=pow(max(0.,1.-d),2.);return glow(q.x*0.+s.z<.5?vec3(.16,1.,.5):vec3(1.,.2,.5),g*fade,smoothstep(.45,.1,d)*fade*.8);}`)
 },2.4)
} satisfies EffectAsset
