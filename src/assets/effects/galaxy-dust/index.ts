import type { Mesh, ShaderMaterial } from 'three'
import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

const free=<T extends Mesh>(m:T)=>{const s=m.material as ShaderMaterial;s.vertexShader=s.vertexShader.replace('p.xy=clamp(p.xy,-lim,lim);','');return m}
/** Grand-design spiral across the whole card: warm bulge, indigo arms, carved dust lanes, rose nurseries. */
export default {
 kind:'effect',id:'galaxy-dust',title:'Galaxy dust',
 create:ctx=>createFx(ctx,'galaxy-dust',fx=>{
  const front=fx.face==='front'
  const DISC=/* glsl */`
  const vec2 C=${front?'vec2(-.55,-1.62)':'vec2(-.55,-.85)'};const float RO=${front?'.42':'.17'},TI=${front?'.47':'.36'},PITCH=2.55;
  float turn(){return uTime*.032;}
  vec2 disc(vec2 p){vec2 q=rot(-RO)*(p-C);q.y/=TI;return q;}vec2 undisc(vec2 q){q.y*=TI;return C+rot(RO)*q;}
  /* 0 on an arm ridge, ±.5 between arms */
  float arm(vec2 q){float r=length(q)+.02;return fract((atan(q.y,q.x)+turn()+PITCH*log(r))/3.14159+.5)-.5;}`
  fx.field(DISC+/* glsl */`
  vec4 fx(vec2 p){vec2 q=disc(p);float r=length(q);vec2 w=rot(-turn())*q;
   // Shear the noise along the arms so gas looks wound, never sprinkled.
   float lr=log(r+.05),an=atan(w.y,w.x),sh=an+PITCH*lr;vec2 f=vec2(cos(sh),sin(sh))*(1.1+.25*r)+vec2(lr*2.6,lr*1.3);float n1=fbm(f*1.5+3.),n2=fbm(w*1.7+n1*1.4+9.),n3=fbm(w*4.3+n2*1.8);
   float a=arm(q)+(n1-.5)*.26,ridge=exp(-a*a*mix(26.,13.,smoothstep(.5,4.,r))),disk=exp(-r*.36)*smoothstep(6.8,3.2,r);
   float gas=ridge*disk*(.38+1.15*n2)+disk*.20*n1;
   float al=arm(q)-.115+(n2-.5)*.16,lane=exp(-al*al*150.)*smoothstep(.25,.8,r)*smoothstep(5.,2.,r)*smoothstep(.25,.6,n3+.15);
   float bulge=exp(-r*r*2.6)*1.05+exp(-r*1.55)*.55,core=exp(-r*r*17.);
   float hii=smoothstep(.60,.78,n3)*ridge*smoothstep(.5,1.1,r)*disk*1.7;
   vec3 cool=mix(mix(vec3(.34,.22,.72),vec3(.12,.34,.78),smoothstep(.6,3.6,r)),mix(vec3(.55,.42,.98),vec3(.26,.52,1.),smoothstep(.6,3.6,r)),uDark);cool=mix(cool,mix(vec3(.10,.55,.72),vec3(.35,.85,1.),uDark),smoothstep(.55,.8,n2)*.45);
   vec4 o=glow(cool,clamp(gas*mix(.74,1.05,uDark),0.,.95),pow(gas,3.)*.12*uDark);
   o=over(o,glow(mix(vec3(.93,.20,.46),vec3(1.,.36,.58),uDark),hii*mix(.60,.85,uDark),smoothstep(.6,1.,hii)*.3));
   o=over(o,glow(mix(vec3(.96,.58,.20),vec3(1.,.74,.42),uDark),min(1.,bulge*mix(.80,.9,uDark)),core*.95));
   o=over(o,body(mix(vec3(.24,.09,.13),vec3(.045,.02,.05),uDark),lane*mix(.50,.80,uDark)*(1.-core)));
   return o;}`)
  free(fx.sprites(520,DISC+/* glsl */`varying float vR;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
    float r=.22+4.9*pow(s.x,.85),side=step(.5,s.w)*3.14159,scat=(s.y-.5);scat=scat*abs(scat)*4.*.55*(1.+.4*step(.8,s.z));float a=-PITCH*log(r+.02)+side+scat-turn();vec2 q=vec2(cos(a),sin(a))*r;pos=vec3(undisc(q),0.);
    pos.y+=.05*sin(uTime*.5+s.z*40.)*r*.3;vR=r;float big=pow(s.z,9.);size=vec2(mix(.013,.085,big));angle=0.;fade=(.40+.60*fract(s.z*7.))*smoothstep(5.3,3.2,r)*(.72+.28*sin(uTime*mix(.8,2.4,s.y)+s.z*90.));}`,
   /* glsl */`varying float vR;vec4 fx(vec2 q,vec4 s,float fade){float d=length(q),b=step(.80,s.z),x=max(smoothstep(.09,.0,abs(q.x))*smoothstep(1.,.1,abs(q.y)),smoothstep(.09,.0,abs(q.y))*smoothstep(1.,.1,abs(q.x)))*b;
    vec3 c=mix(vec3(1.,.72,.38),mix(vec3(.42,.52,1.),vec3(1.,.42,.62),step(.8,fract(s.z*13.))),smoothstep(.5,1.6,vR));return glow(c,(pow(max(0.,1.-d),1.8)*.95+x*.55)*fade,smoothstep(.42,.10,d)*fade*mix(.55,1.,uDark));}`))
  // Near motes, out of focus, drifting across the lens.
  free(fx.sprites(34,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){float t=fract(s.x+uTime*mix(.008,.018,s.w));pos=vec3(mix(-5.2,5.2,t),mix(-3.,3.,s.y)+.25*sin(uTime*.2+s.z*30.),0.);size=vec2(mix(.05,.17,s.z*s.z));angle=0.;fade=smoothstep(0.,.1,t)*smoothstep(1.,.9,t);}`,
   /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q);return glow(mix(vec3(.45,.38,.95),vec3(1.,.55,.50),step(.6,s.w)),smoothstep(1.,.35,d)*.16*fade,0.);}`))
 })
} satisfies EffectAsset
