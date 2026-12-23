import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** A downpour on the card: three depths of wind-slanted streaks, crown splashes on wet ground, beads running down the glass. */
export default {
 kind:'effect',id:'rain',title:'Rain',
 create:ctx=>createFx(ctx,'rain',fx=>{
  // Wet ground: a thin reflective sheet with rings spreading in perspective.
  fx.field(/* glsl */`vec4 fx(vec2 p){
   float y=p.y+3.1;if(y>2.7)return vec4(0);
   float haze=pow(smoothstep(2.7,.2,y),1.6)*(.8+.4*vnoise(rot(.4)*vec2(p.x*.5+uTime*.12,y*.8)));
   float ground=smoothstep(1.3,.55,y),persp=mix(2.1,5.2,smoothstep(0.,1.2,y));vec2 g=vec2(p.x,y*persp)*1.05;vec2 slope=vec2(0);
   for(int l=0;l<2;l++){vec2 u=g*(l==0?1.:1.7)+float(l)*7.3,ci=floor(u);
    for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 c=ci+vec2(i,j);float h=h21(c+3.),tt=uTime*.72+h*9.,k=floor(tt),t=fract(tt);vec2 o=c+.2+.6*h22(c+k*1.7)-u;float d=length(o),r=t*1.15,b=(d-r)*17.;slope+=o/max(d,.05)*sin(b)*exp(-b*b*.07)*(1.-t)*(1.-t);}}
   float sheen=slope.y*.8-slope.x*.4,lum=.5+.5*gnk(g);
   vec3 wet=mix(vec3(.36,.47,.57),vec3(.10,.16,.22),uDark);
   vec4 c=body(mix(vec3(.55,.65,.73),vec3(.30,.42,.54),uDark),haze*mix(.36,.26,uDark));
   c=over(c,body(wet*(.9+.25*lum),ground*mix(.42,.55,uDark)));
   c=over(c,body(vec3(.93,.98,1.),clamp(sheen,0.,1.)*ground*.85));return over(c,body(vec3(.10,.19,.28),clamp(-sheen,0.,1.)*ground*.5));}`
   .replace('vec4 fx(','float gnk(vec2 g){return vnoise(rot(.3)*vec2(g.x*.7+uTime*.1,g.y*.35));}\nvec4 fx('))
  const streak=(z:number)=>/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float z=${z.toFixed(1)},life=uTime*mix(.95,1.9,z*.5)*mix(.85,1.15,s.x)+s.y,t=fract(life),c=floor(life);
   float len=mix(.20,.62,z*.5)*mix(.7,1.3,s.z),gust=.13+.03*sin(uTime*.35);
   float x=mix(-5.6,5.,h11(c*2.3+i*797.+z*31.)),yy=3.3-t*6.4;pos=vec3(x+(3.3-yy)*-tan(-gust)*.0+(3.1-yy)*gust,yy,0.);
   size=vec2(mix(.011,.040,z*z*.25)*mix(.8,1.2,s.w),len);angle=gust;
   fade=smoothstep(0.,.07,t)*smoothstep(1.,.9,t)*mix(.5,1.,s.w)*step(abs(pos.x),4.8);}`
  const look=(soft:number,a:number)=>/* glsl */`vec4 fx(vec2 q,vec4 s,float fade){
   float l=q.y*.5+.5,taper=smoothstep(0.,.10,l)*pow(1.-l,.75),x=abs(q.x)/mix(1.,.55,l);
   float edge=smoothstep(1.,${soft?'.0':'.45'},x),core=smoothstep(.55,.0,abs(q.x+.18));float k=taper*fade*${a};
   vec4 pale=over(body(vec3(.20,.33,.46),edge*k),body(vec3(.92,.98,1.),core*k*.75)),night=vec4(mix(vec3(.45,.62,.80),vec3(.92,.97,1.),core),.55)*edge*k;
   return mix(pale,night,uDark);}`
  fx.sprites(230,streak(0),look(0,.72));fx.sprites(90,streak(1),look(0,.95));fx.sprites(14,streak(2),look(1,.62))
  // Impact crowns: a tilted rim, then ballistic droplets.
  fx.sprites(44,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float life=uTime*mix(1.,1.5,s.x)+s.y,t=fract(life),c=floor(life);vec2 r=h22(vec2(c*1.3+3.,i*613.));
   float d=r.y;pos=vec3(mix(-4.5,4.5,r.x),mix(-2.55,-1.95,d),0.);size=vec2(1.,.85)*mix(.62,.3,d)*mix(.7,1.2,s.z);angle=0.;fade=(1.-t)*mix(1.,.6,d);}`,
  /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){
   float t=1.-clamp(fade/mix(1.,.8,.5),0.,1.);q.y+=.55;vec4 c=vec4(0);
   float R=.12+.62*sqrt(t),d=length(q*vec2(1.,3.2)),ring=smoothstep(.10,.0,abs(d-R))*(1.-t);
   float a=atan(q.y*3.2,q.x),wall=(.75*sin(min(1.,t*1.5)*3.14))*(.72+.28*sin(a*9.+s.w*20.)),up=q.y-.0,film=smoothstep(R*.95,R*.8,abs(q.x))*smoothstep(wall*.62,wall*.35,up)*step(0.,up+.1)*smoothstep(.10,.30,t)*(1.-t);
   float dots=0.,hi=0.;for(int k=0;k<7;k++){float f=float(k),h=h11(f*3.7+s.w*91.),vx=(f-3.)*.24+(h-.5)*.2,vy=1.7+1.3*h;vec2 o=vec2(vx*(.25+t*1.1),vy*t-2.5*t*t*(1.+h*.3)+.06);float r=mix(.075,.04,h)*(1.-t*.4),e=length(q-o);dots=max(dots,smoothstep(r,r*.6,e));hi=max(hi,smoothstep(r*.55,0.,length(q-o-vec2(-.3,.35)*r)));}
   dots*=smoothstep(1.,.75,t);float rim=max(ring,dots);
   vec3 ink=mix(vec3(.24,.37,.49),vec3(.66,.80,.93),uDark);
   c=body(ink,rim*.85);c=over(c,body(mix(vec3(.72,.82,.9),vec3(.7,.84,.96),uDark),film*.42));
   return over(c,body(vec3(1.),clamp(hi*dots+ring*smoothstep(.0,.5,-q.x)*.6,0.,1.)));}`)
  // Beads creeping down the glass, stick–slip, each dragging a wet trail.
  fx.sprites(18,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float life=uTime*mix(.045,.10,s.x)+s.y,t=fract(life),c=floor(life);float u=t+.045*sin(t*31.+s.z*9.)+.02*sin(t*67.+s.w*9.);
   float r=mix(.045,.095,s.z*s.z);size=vec2(r*1.25,r*5.);pos=vec3(mix(-4.6,4.6,fract(h11(c*7.+3.)+i*7.618))+.05*sin(u*19.+s.w*30.),2.9-u*5.6+r*4.,0.);angle=0.;fade=smoothstep(0.,.08,t)*smoothstep(1.,.93,t);}`,
  /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){
   vec2 b=vec2(q.x*1.3+.06*sin(s.w*40.+q.y*9.),(q.y+.72)*5.2);if(b.y>0.)b.y*=.84;float d=length(b);
   float trail=smoothstep(.42,.1,abs(q.x+.12*sin(q.y*7.+s.w*20.)))*smoothstep(-.66,-.45,q.y)*pow(max(0.,1.-(q.y+.66)/1.66),1.4);
   vec4 c=body(mix(vec3(.45,.58,.68),vec3(.62,.76,.88),uDark),trail*.38);c=over(c,body(vec3(1.),trail*smoothstep(.12,.0,abs(q.x-.12))*.4));
   float sh=smoothstep(1.35,.7,length(b-vec2(.18,-.22)));c=over(c,body(vec3(.05,.09,.13),sh*.35*(1.-uDark*.4)));
   float a=smoothstep(1.,.88,d);vec2 n=b/max(d,.001)*d*d;float shade=dot(n,vec2(-.5,.8));
   vec3 k=mix(vec3(.70,.80,.87),vec3(.24,.33,.41),uDark);k=mix(k,vec3(.18,.28,.37)*mix(1.,.5,uDark),smoothstep(.0,.9,shade));k=mix(k,vec3(.95,.99,1.),smoothstep(.1,.9,-shade)*.85);
   c=over(c,body(k,a*mix(.55,.95,d*d)));c=over(c,body(vec3(1.),smoothstep(.26,.12,length(b-vec2(-.32,.42)))));return c*fade;}`)
 },2.6)
} satisfies EffectAsset
