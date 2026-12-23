import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Spring air under a microscope: golden puffs of powder drift through a slanting sunbeam while spiny and furrowed grains tumble past the lens. */
const AIR=/* glsl */`uniform float uBack;
/* Puffs leave the lower left one after another and shear apart on the breeze. */
vec2 puff(float k,float t){return vec2(mix(-4.9,4.9,t),mix(-2.35,mix(-.2,-1.0,uBack),t)+.42*sin(t*5.2+k*2.1)+.12*sin(uTime*.5+k*3.));}
`
export default {
 kind:'effect',id:'pollen',title:'Pollen',
 create:ctx=>{
  const uBack={value:ctx.mode==='back'?1:0}
  return createFx(ctx,'pollen',fx=>{
  fx.field(AIR+/* glsl */`vec4 fx(vec2 p){
   vec4 c=vec4(0.);vec2 q=p+curl(p*.75-vec2(uTime*.10,0.))*.45;float n=fbm(q*1.5-vec2(uTime*.12,0.));
   float m=0.;for(float k=0.;k<5.;k++){float t=fract(k*.2+uTime*.032);vec2 d=(q-puff(k,t))/mix(.55,1.35,t);m+=exp(-dot(d,d)*1.5)*sin(t*3.1416);}
   m*=smoothstep(.16,.78,n);
   float s=(p.x+p.y*.62+1.1),beam=(exp(-s*s*.55)+.6*exp(-pow(s-2.5,2.)*2.2))*smoothstep(3.4,-2.6,p.y-1.2)*(.75+.25*vnoise(vec2(s*3.,uTime*.12)));
   c=body(mix(vec3(.80,.62,.12),vec3(.30,.22,.03),uDark),clamp(m,0.,1.)*mix(.52,.40,uDark));
   c=over(c,glow(vec3(1.,.80,.26),(m*.38+beam*.10*(.4+n))*mix(.8,1.,uDark),0.));return c;}`,{uBack})
  /* powder: dense inside the puffs, thinning outward; each speck is a lit ball */
  fx.sprites(560,AIR+/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float k=floor(s.x*5.),t=fract(k*.2+uTime*.032);float a=s.y*6.2832+uTime*(s.z-.5)*.5,r=pow(s.z,.8)*mix(.55,1.75,t);vec2 p=puff(k,t)+vec2(cos(a)*1.35,sin(a)*.72)*r;p+=curl(p*1.1-vec2(uTime*.10,s.w))*.34;
   pos=vec3(p,0.);size=vec2(mix(.016,.050,pow(s.w,4.)));angle=0.;fade=sin(t*3.1416)*(1.-.55*s.z)*step(abs(p.x),4.9)*step(abs(p.y),3.);fade=min(1.,fade*1.5);}`,
  /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q),b=smoothstep(.78,.60,d),l=clamp(.62-q.x*.45+q.y*.55,0.,1.);vec3 c=mix(vec3(.62,.36,.02),vec3(1.,.90,.42),l);return over(glow(vec3(1.,.74,.2),uDark*.4*pow(max(0.,1.-d),2.)*fade,0.),body(c,b*fade));}`,{uBack})
  /* hero grains, far to near; the last few fall out of focus */
  fx.sprites(26,AIR+/* glsl */`varying vec3 vSpin;varying float vSoft;varying float vKind;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float life=mix(24.,13.,i),t=fract(s.x+i*.618+uTime/life);vec2 p=vec2(mix(-5.,5.,t),mix(-2.5,mix(.1,-.7,uBack),s.y)+.7*(t-.5)+.30*sin(uTime*mix(.5,.9,s.z)+s.w*30.));p+=curl(p*.45+s.w*4.-uTime*.05)*.35;pos=vec3(p,0.);
   vSoft=smoothstep(.90,1.,i);vKind=s.w<.76?0.:1.;float r=mix(.10,.36,i*i)*mix(1.,1.45,vSoft);size=vec2(r);angle=0.;vSpin=vec3(uTime*mix(.25,.7,s.z)+s.x*20.,uTime*mix(-.5,.5,s.y)+s.z*20.,s.w*6.);
   fade=smoothstep(0.,.05,t)*smoothstep(1.,.95,t)*mix(1.,.62,vSoft);}`,
  AIR+/* glsl */`varying vec3 vSpin;varying float vSoft;varying float vKind;
  vec3 turn(vec3 v){v.xz=rot(vSpin.x)*v.xz;v.yz=rot(vSpin.y)*v.yz;v.xy=rot(vSpin.z)*v.xy;return v;}
  vec3 pigment(float l){return l<.5?mix(vec3(.42,.20,.02),vec3(.93,.62,.06),l*2.):mix(vec3(.93,.62,.06),vec3(1.,.95,.58),l*2.-1.);}
  vec4 fx(vec2 q,vec4 s,float fade){
   float blur=mix(.022,.16,vSoft),R=.60;vec3 L=normalize(vec3(-.52,.66,.55));
   vec2 e=vKind<.5?q:rot(vSpin.z)*q/vec2(.84,1.08);float d=length(e),in0=smoothstep(R+blur,R-blur,d);
   vec4 c=body(vec3(.25,.15,.03),(1.-.5*uDark)*(1.-vSoft)*.34*smoothstep(R+.34,R-.25,length(e-vec2(.15,-.22)))*fade);
   vec4 frontSpikes=vec4(0.);float ring=1.,near=-1.;vec3 n=vec3(e/R,sqrt(max(0.,1.-dot(e,e)/(R*R))));
   if(vKind<.5)for(int i=0;i<34;i++){float z=1.-(float(i)+.5)/17.,a=float(i)*2.39996,r=sqrt(1.-z*z);vec3 v=turn(vec3(cos(a)*r,sin(a)*r,z));near=max(near,dot(v,n));
     vec2 b=v.xy*R*.94,t=v.xy*(R+.30);vec2 h=t-b;float u=clamp(dot(q-b,h)/max(dot(h,h),1e-4),0.,1.),w=mix(.085,.012,u),m=smoothstep(w+blur,w-blur,length(q-b-h*u));
     float l=clamp(.30+.55*dot(v,L)+.25*u-dot(q-b-h*u,L.yx*vec2(-1.,-1.))*0.,0.,1.);vec4 spike=body(pigment(l),m*fade);if(v.z<.0)c=over(c,spike);else frontSpikes=over(frontSpikes,spike);}
   float l,rim=pow(1.-n.z,2.);
   if(vKind<.5){l=.12+.80*max(0.,dot(n,L));l-=.26*smoothstep(.90,.97,near)*0.;l+=.16*(vnoise(e*16.+s.xy*9.)-.5);l*=.82+.30*smoothstep(.78,.96,near);}
   else{vec3 w=vec3(n.x,n.y,n.z);float ang=vSpin.x*.6,lon=atan(w.x,w.z)+ang;float furrow=pow(.5+.5*cos(lon*3.),26.)*smoothstep(1.,.55,abs(w.y));vec2 g=vec2(lon*5.,w.y*7.);vec2 gi=floor(g),gf=g-gi-.5;float net=smoothstep(.22,.48,max(abs(gf.x+.25*(h21(gi)-.5)),abs(gf.y)));l=.16+.80*max(0.,dot(vec3((rot(-vSpin.z)*w.xy),w.z),L));l+=.13*net*(1.-furrow);l-=.34*furrow;}
   vec3 col=pigment(clamp(l,0.,1.))+vec3(.55,.36,.10)*rim*.55*smoothstep(-.6,.6,dot(n.xy,vec2(.5,-.6)));
   c=over(c,body(min(col,1.),in0*fade));c=over(c,frontSpikes);return c;}`,{uBack})
 },4)}
} satisfies EffectAsset
