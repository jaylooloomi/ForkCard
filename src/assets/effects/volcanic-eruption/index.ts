import type { Mesh, ShaderMaterial } from 'three'
import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

const free=<T extends Mesh>(m:T)=>{const s=m.material as ShaderMaterial;s.vertexShader=s.vertexShader.replace('p.xy=clamp(p.xy,-lim,lim);','');return m}
/** Strombolian eruption: basalt cone, lava rivers, a buoyant ash column lit from below, ballistic bombs. */
export default {
 kind:'effect',id:'volcanic-eruption',title:'Volcanic eruption',
 create:ctx=>createFx(ctx,'volcanic-eruption',fx=>{
  const front=fx.face==='front',VENT=front?'vec2(-1.55,-1.98)':'vec2(-3.1,-1.98)',S=front?'1.08':'.72'
  const COMMON=/* glsl */`
  const vec2 V=${VENT};const float S=${S};
  float pulse(float t){float a=.5+.5*sin(t*.9),b=.5+.5*sin(t*2.3+1.);return .55+.45*a*a+.18*b;}`
  // Ash column: billows are advected up the plume axis, which leans down-wind as it cools.
  fx.field(COMMON+/* glsl */`
  float bulk(vec2 p,out float rise,out float gate){vec2 q=(p-V)/S;float y=max(q.y,0.);rise=y;float ax=.055*y*y+.10*sin(y*1.7-uTime*.35)*smoothstep(0.,1.5,y),wd=.24+.42*y+.05*y*y,u=(q.x-ax)/wd;
   vec2 f=vec2(u*1.35,y*1.15-uTime*.52)+vec2(3.,0.);f+=curl(f*.8+vec2(0.,uTime*.05))*.38;float puff=0.,am=.5;vec2 g=f*1.12;for(int i=0;i<FX_OCTAVES;i++){puff+=am*(1.-abs(2.*vnoise(g)-1.));g=mat2(1.6,1.2,-1.2,1.6)*g+7.;am*=.5;}
   gate=smoothstep(-.02,.16,q.y)*smoothstep(4.6,1.6,y);return (1.-u*u*.85)*.80+puff*.95-.74;}
  float cone(vec2 p){vec2 q=(p-V)/S;float x=abs(q.x),n=fbm(vec2(q.x*2.6,1.7)),h=-.02-1.02*pow(max(0.,x-.20),.78)*mix(.92,1.12,n)+.05*(vnoise(vec2(q.x*13.,4.))-.5)*smoothstep(.1,.5,x);return h-q.y+(x<.20?-.035*cos(x*7.8):0.);}
  vec4 fx(vec2 p){
   vec4 o=vec4(0.);vec2 q=(p-V)/S;float fire=pulse(uTime);
   float air=exp(-length(q*vec2(.62,.50)-vec2(0.,.22))*1.55)*fire;o=glow(vec3(1.,.32,.07),air*mix(.07,.62,uDark),0.);
   float y,gate,h=bulk(p,y,gate),d=smoothstep(.0,.26,h)*gate;if(d>.004){float y2,g2,lit=bulk(p+vec2(-.09,.11)*(1.+y*.4),y2,g2),relief_=clamp((h-lit)*1.7+.40+.18*(h-.4),0.,1.);
    vec3 ash=mix(mix(mix(vec3(.24,.20,.21),vec3(.46,.41,.42),smoothstep(.2,1.5,y)),vec3(.17,.14,.19),uDark),mix(vec3(.84,.77,.74),vec3(.52,.47,.49)*mix(.80,1.42,smoothstep(.5,2.0,y)),uDark),relief_);float under=clamp((lit-h)*1.8+.42,0.,1.)*exp(-y*mix(.75,.55,uDark))*fire;
    // Dark stock gives no silhouette for free: a cold moon rims the up-light side of every billow.
    ash+=vec3(.48,.54,.66)*uDark*smoothstep(.2,1.6,y)*(4.*d*(1.-d)*.34+smoothstep(.62,1.,relief_)*.30);
    ash=mix(ash,vec3(1.,.36,.08),clamp(under*1.25,0.,.92));ash=mix(ash,vec3(1.,.82,.42),smoothstep(.50,.95,under)*.85);o=over(o,body(ash,d*mix(.96,.80,smoothstep(1.,4.,y))));}
   float c=cone(p),aa=fwidth(c)+.004;float rock=smoothstep(-aa,aa,c);
   if(rock>.003){float slope=fbm(vec2(q.x*5.+q.y*1.2,q.y*3.)),e=.03,rg=fbm(vec2((q.x-e)*5.+(q.y+e)*1.2,(q.y+e)*3.));vec3 r=mix(mix(vec3(.075,.06,.075),vec3(.085,.07,.085),uDark),mix(vec3(.27,.21,.21),vec3(.33,.27,.28),uDark),clamp(.35+(slope-rg)*5.+.25*slope,0.,1.));
    r+=vec3(1.,.30,.08)*exp(-c*9.)*.62*fire*smoothstep(1.7,.1,abs(q.x));r+=vec3(.55,.55,.75)*exp(-c*30.)*.16;r+=uDark*(vec3(.66,.74,.95)*exp(-c*26.)*smoothstep(.10,-.40,q.x)*.80+vec3(1.,.42,.14)*exp(-c*20.)*smoothstep(-.10,.40,q.x)*.72*fire+vec3(.17,.20,.27)*smoothstep(.10,-1.0,q.x)*slope);
    // Rivers follow the flank and split; crust plates drift on the melt.
    float dn=max(0.,-q.y),melt=0.;for(int k=0;k<4;k++){float f=float(k),dir=f<2.?-1.:1.,sl=mix(.10,.92,h11(f*4.+2.)),path=dir*(.05+dn*sl)+.09*sin(dn*5.+f*2.)*dn+.04*sin(dn*13.+f);float w=mix(.050,.020,clamp(dn*.6,0.,1.))*(1.-.25*f*.5);melt=max(melt,smoothstep(w,w*.25,abs(q.x-path))*smoothstep(mix(2.2,.9,h11(f+3.)),.3,dn));}
    float crust=smoothstep(.42,.62,vnoise(vec2(q.x*16.,q.y*9.+uTime*.8)));vec3 lava=mix(vec3(1.,.28,.04),vec3(1.,.86,.42),smoothstep(.45,1.,melt)*(1.-crust*.65));
    float near=0.;near=exp(-dn*1.3)*.2;r=mix(r,lava,melt*(1.-crust*.35));r+=vec3(1.,.25,.05)*near*fire*slope;
    float foot=smoothstep(-3.10,-2.55,p.y+.18*fbm(p*2.));o=over(o,body(min(r,1.),rock*mix(.97,1.,foot)*(1.-smoothstep(2.0,3.1,abs(q.x)))));}
   return o;}`)
  const spray=(count:number,big:boolean)=>free(fx.sprites(count,COMMON+/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
    float life=${big?'mix(1.9,2.9,s.x)':'mix(1.1,2.0,s.x)'},n=uTime/life+s.y,t=fract(n)*life,cyc=floor(n);vec2 r=h22(vec2(cyc,i*91.));float born=uTime-t,pw=pulse(born);
    vec2 v=vec2((r.x-.5)*${big?'2.5':'1.7'}+.15,mix(${big?'2.4,3.4':'1.5,3.3'},r.y)*sqrt(pw))*S;vec2 g=vec2(.10,-2.15)*S,vel=v+g*t;pos=vec3(V+vec2((r.x-.5)*.22,-.02)*S+v*t+.5*g*t*t,0.);
    float hot=1.-t/life,rad=${big?'mix(.034,.075,s.w*s.w)':'mix(.012,.030,s.w)'}*S;angle=-atan(vel.x,vel.y);size=vec2(rad*2.,rad*2.*(1.+length(vel)*${big?'.45':'.85'}));fade=smoothstep(0.,.06,t)*smoothstep(0.,.35,hot)*(.55+.45*hot);}`,
   /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float tail=smoothstep(-1.,.55,q.y),w=mix(.10,.42,tail),core=smoothstep(w,w*.35,abs(q.x))*tail*smoothstep(1.,.62,q.y),d=length(q),halo=pow(max(0.,1.-d),2.);
    vec3 c=mix(vec3(.95,.16,.03),vec3(1.,.62,.16),fade);return glow(c,(halo*.55+core)*fade,core*smoothstep(.45,1.,fade)*tail*.95);}`))
  spray(140,false);spray(30,true)
  // Falling ash, soft and grey, fills the rest of the sheet.
  free(fx.sprites(80,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){float t=fract(s.y+uTime*mix(.022,.05,s.x));pos=vec3(mix(-5.4,4.9,s.z)+t*1.1+.18*sin(uTime*.8+s.w*40.),mix(3.2,-3.2,t),0.);float r=mix(.016,.05,s.w*s.w);size=vec2(r,r*mix(.5,1.,s.x));angle=uTime*(s.x-.5)*2.+s.z*9.;fade=smoothstep(0.,.08,t)*smoothstep(1.,.9,t);}`,
   /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q)+.3*(vnoise(q*2.5+s.xy*30.)-.5);vec3 c=s.x>.8?vec3(1.,.42,.10):mix(vec3(.24,.20,.22),vec3(.60,.56,.58),uDark);return body(c,smoothstep(.95,.55,d)*fade*.8);}`))
 })
} satisfies EffectAsset
