import type { Mesh, ShaderMaterial } from 'three'
import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

const free=<T extends Mesh>(m:T)=>{const s=m.material as ShaderMaterial;s.vertexShader=s.vertexShader.replace('p.xy=clamp(p.xy,-lim,lim);','');return m}
/** One great comet and two companions fall sunward. Each has a straight blue ion tail and a curved,
 * striated dust tail, because gas and dust are pushed by different forces. */
export default {
 kind:'effect',id:'comet-trails',title:'Comet trails',
 create:ctx=>createFx(ctx,'comet-trails',fx=>{
  const front=fx.face==='front'
  const PATH=/* glsl */`
  /* xy = nucleus, z = scale, w = visibility */
  vec4 comet(float k,float t){float per=k<.5?22.:k<1.5?17.:29.,ph=fract(t/per+(k<.5?.44:k<1.5?.12:.70)),e=ph+.018*sin(ph*6.2832);
   vec2 a=${front?'k<.5?vec2(4.3,.85):k<1.5?vec2(5.2,-.55):vec2(1.7,3.4)':'k<.5?vec2(4.9,1.05):k<1.5?vec2(5.4,-.9):vec2(1.7,3.4)'},b=${front?'k<.5?vec2(-6.6,-4.2):k<1.5?vec2(-2.8,-4.2):vec2(-6.,.2)':'k<.5?vec2(-6.4,-1.75):k<1.5?vec2(-2.6,-3.6):vec2(-6.2,.6)'};
   vec2 p=mix(a,b,e);p.y+=(k<.5?.32:.12)*sin(ph*3.14159);return vec4(p,k<.5?1.28:k<1.5?.60:.40,smoothstep(0.,.10,ph)*smoothstep(1.,.93,ph));}
  vec2 away(float k){return normalize(${front?'k<.5?vec2(.86,.50):k<1.5?vec2(.90,.44):vec2(.92,.38)':'k<.5?vec2(.965,.26):k<1.5?vec2(.95,.31):vec2(.96,.28)'});}`
  fx.field(PATH+/* glsl */`
  vec4 one(vec2 p,float k){vec4 h=comet(k,uTime);vec2 ax=away(k),d=(p-h.xy)/h.z,v=vec2(dot(d,ax),dot(d,vec2(-ax.y,ax.x)));float s=max(v.x,0.),r=length(v);if(v.x<-1.4||abs(v.y)>9.)return vec4(0.);
   // Ion tail: rays pinned to the nucleus, kinks travelling down-stream.
   float wi=.035+.075*s,kink=.022*s*sin(s*2.1-uTime*1.1)*smoothstep(.6,3.4,s),u=(v.y-kink)/wi,rays=.35+.65*pow(vnoise(vec2(u*3.2+k*9.,s*.35-uTime*.35)),1.4)*1.5;
   float ion=exp(-u*u*.9)*rays*smoothstep(-.02,.18,v.x)*exp(-s*.24)*1.25;
   // Dust tail: bends behind the orbit and combs into synchronic bands.
   float yd=v.y+.075*s*s*.9+.10*s,wd=.055+.23*s,q=yd/wd,band=.78+.22*sin((s*1.25-q*1.1)*3.4+1.5*vnoise(vec2(s*1.2,q*2.)+k*7.)),grain=.86+.3*fbm(vec2(s*2.1-uTime*.30,q*2.4)+k*5.);
   float dust=exp(-q*q*1.5)*band*grain*smoothstep(-.02,.22,v.x)*exp(-s*.34)*1.30;
   // Coma: gas envelope compressed on the sunward side, with a rotating jet.
   vec2 c=vec2(v.x<0.?v.x*1.55:v.x*.62,v.y);float rc=length(c),coma=exp(-rc*rc*17.)*.95+exp(-rc*5.2)*.55,an=atan(v.y,v.x),jet=pow(.5+.5*sin(an*2.-r*9.+uTime*1.1),4.)*exp(-r*7.)*.55;
   float shell=smoothstep(.05,.0,abs(rc-.30))*smoothstep(.15,-.2,v.x)*.12,nuc=smoothstep(.095,.030,rc);
   vec3 ci=mix(vec3(.10,.36,.92),vec3(.32,.62,1.),uDark),cd=mix(vec3(.93,.46,.16),vec3(1.,.80,.52),uDark),cc=mix(vec3(.04,.60,.62),vec3(.50,1.,.86),uDark);
   vec4 o=glow(cd,dust*mix(.92,.74,uDark),dust*dust*.10*uDark);o=over(o,glow(ci,ion*mix(.72,.80,uDark),0.));vec4 hd=glow(cc,min(1.,(coma+jet+shell)*mix(.80,.95,uDark)),max(nuc,exp(-rc*rc*70.)*.8));
   return over(o,hd)*h.w;}
  vec4 fx(vec2 p){vec4 o=vec4(0.);float n=fbm(p*vec2(.4,.6)+uTime*.012);o=body(mix(vec3(.20,.26,.55),vec3(.08,.12,.32),uDark),smoothstep(.38,.8,n)*mix(.05,.30,uDark));for(int k=2;k>=0;k--)o=over(o,one(p,float(k)));return o;}`)
  // Grains keep the momentum they had when the nucleus shed them.
  free(fx.sprites(210,PATH+/* glsl */`varying float vK;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){float k=i<.66?0.:i<.86?1.:2.,life=mix(3.,7.5,s.x),t=fract(uTime/life+s.y),age=t*life;vec4 h=comet(k,uTime-age),n=comet(k,uTime);vec2 ax=away(k),pe=vec2(-ax.y,ax.x);
    vec2 g=h.xy+(ax*(.35*age+.05*age*age)-pe*(.018*age*age)+pe*(s.z-.5)*(.10+.22*age)+ax*(s.w-.5)*.2)*n.z;pos=vec3(g,0.);float r=mix(.012,.040,s.w*s.w*s.w)*mix(.7,1.,n.z);size=vec2(r);angle=0.;vK=s.z;fade=smoothstep(0.,.05,t)*pow(1.-t,1.2)*n.w*step(.5,step(0.,h.w)+0.)*smoothstep(0.,.02,h.w)*(.6+.4*sin(uTime*3.+s.x*80.));}`,
   /* glsl */`varying float vK;vec4 fx(vec2 q,vec4 s,float fade){float d=length(q);vec3 c=vK<.35?vec3(.35,.60,1.):vec3(1.,.66,.30);return glow(c,pow(max(0.,1.-d),1.6)*fade,smoothstep(.5,.12,d)*fade*mix(.5,.95,uDark));}`))
  // A quiet, uneven star bed gives the motion something to pass in front of.
  fx.sprites(120,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){vec2 p=vec2(s.x,s.y);p+=.10*sin(p.yx*17.+3.);pos=vec3(mix(-4.9,4.9,p.x),mix(-3.05,3.05,p.y),0.);float b=pow(s.z,7.);size=vec2(mix(.014,.075,b));angle=0.;fade=(.35+.65*s.w)*(.65+.35*sin(uTime*mix(.6,2.,s.w)+s.z*70.));}`,
   /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q),x=max(smoothstep(.10,.0,abs(q.x))*smoothstep(1.,.1,abs(q.y)),smoothstep(.10,.0,abs(q.y))*smoothstep(1.,.1,abs(q.x)))*step(.72,s.z);vec3 c=mix(vec3(.98,.66,.36),vec3(.36,.50,.98),s.w);return glow(c,(pow(max(0.,1.-d),2.)*.8+x*.5)*fade,smoothstep(.30,.06,d)*fade*uDark);}`)
 })
} satisfies EffectAsset
