import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** A living particle sea: a thousand beads ride one slow swell in perspective, and the crests shed a few into the air. */
export default {
 kind:'effect',id:'floating-particles',title:'Floating particles',
 create:ctx=>createFx(ctx,'floating-particles',fx=>{
  const sea=/* glsl */`
  float swell(vec2 g){float t=uTime*.42;return .52*sin(g.x*.85+g.y*1.3+t)+.30*sin(g.x*1.7-g.y*2.1-t*1.4+1.)+.16*sin(g.x*3.1+g.y*3.4+t*1.9+2.);}
  /* u across, z depth 0 near…1 far -> card position */
  vec3 project(float u,float z){float k=mix(1.,.34,z),X=u*mix(3.2,6.6,z);float h=swell(vec2(X,z*3.));return vec3(u*mix(5.4,5.,z),mix(-2.45,.55,pow(z,.8))+h*k*.92,h);}
  vec3 tone(float h){vec3 c=mix(vec3(.30,.20,.82),vec3(.05,.58,.86),smoothstep(-.8,.05,h));c=mix(c,vec3(.12,.80,.74),smoothstep(-.05,.45,h));c=mix(c,vec3(.98,.80,.36),smoothstep(.36,.62,h));return mix(c,vec3(1.,.42,.34),smoothstep(.58,.92,h));}`
  const orb=/* glsl */`varying float vH;vec3 toneP(float h){vec3 c=mix(vec3(.30,.20,.82),vec3(.05,.58,.86),smoothstep(-.8,.05,h));c=mix(c,vec3(.12,.80,.74),smoothstep(-.05,.45,h));c=mix(c,vec3(.98,.80,.36),smoothstep(.36,.62,h));return mix(c,vec3(1.,.42,.34),smoothstep(.58,.92,h));}
  vec4 fx(vec2 q,vec4 s,float fade){float d=length(q),b=smoothstep(.62,.50,d),z=sqrt(max(0.,1.-d*d*2.6));vec3 n=vec3(q*1.6,z);float l=clamp(dot(n,normalize(vec3(-.5,.7,.6))),0.,1.);
   vec3 c=toneP(vH);vec3 k=mix(c*.62,mix(c,vec3(1.),.35),l);k+=pow(l,14.)*.7;float halo=pow(max(0.,1.-d),2.2);
   return over(vec4(c*halo*.55*mix(.5,1.,uDark),halo*mix(.30,.06,uDark)),body(k,b))*fade;}`
  fx.field(sea+/* glsl */`vec4 fx(vec2 p){float n=vnoise(rot(.6)*vec2(p.x*.33+uTime*.06,p.y*.5))*.6+.4*vnoise(rot(1.1)*p*.8-uTime*.05);float band=exp(-pow((p.y+1.25-.5*sin(p.x*.55+uTime*.25))/1.25,2.));
   vec3 c=mix(vec3(.36,.30,.90),vec3(.10,.72,.82),clamp(n*1.3+p.x*.06,0.,1.));return mix(body(c,band*n*.36),vec4(c*band*n*.42,band*n*.12),uDark);}`)
  // Low-discrepancy scatter over the sheet: even coverage without a lattice. Far rows first.
  fx.sprites(1500,sea+/* glsl */`varying float vH;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float n=float(gl_InstanceID),z=1.-pow(i,.62),u=fract(n*.754877666+s.x*.02+uTime*.0065*(1.+z))*2.-1.;vec3 p=project(u,z);vH=p.z;pos=vec3(p.xy,0.);
   float r=mix(.088,.024,pow(z,.7))*mix(.7,1.25,s.y)*(1.+.35*smoothstep(.3,.9,p.z));size=vec2(r);angle=0.;fade=smoothstep(1.,.93,abs(u))*mix(1.,.62,z)*(.82+.18*sin(uTime*1.4+s.z*40.));}`,orb)
  // Spindrift: beads lifted off the crests, slowing as they rise.
  fx.sprites(70,sea+/* glsl */`varying float vH;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float life=uTime*mix(.05,.10,s.x)+s.y,t=fract(life),c=floor(life),z=h11(c*3.+i*311.),u=h11(c*5.+i*733.)*1.9-.95;vec3 p=project(u,z);vH=mix(p.z,.1+s.w*.9,t);
   float up=1.-pow(1.-t,1.8);pos=vec3(p.x+.35*sin(t*5.+s.z*30.)*t+t*.5,p.y+up*mix(1.2,3.2,s.w),0.);float r=mix(.10,.034,z)*mix(.8,1.3,s.z);size=vec2(r);angle=0.;fade=smoothstep(0.,.1,t)*pow(1.-t,.7);}`,orb)
  // Out-of-focus foreground.
  fx.sprites(11,/* glsl */`varying float vH;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float a=uTime*mix(.05,.09,s.x)+s.y*6.28;pos=vec3(mix(-4.6,4.6,i)+.6*sin(a),mix(-2.5,1.9,s.w)+.4*cos(a*1.3),0.);size=vec2(mix(.17,.36,s.z));angle=0.;vH=s.y*1.7-.8;fade=.55+.25*sin(a*3.);}`,
  /* glsl */`varying float vH;vec4 fx(vec2 q,vec4 s,float fade){float d=length(q),a=smoothstep(1.,.72,d),r=smoothstep(.55,.9,d)*a;vec3 c=mix(vec3(.30,.32,.92),mix(vec3(.10,.72,.80),vec3(1.,.50,.40),step(.35,vH)),step(-.2,vH));
   return mix(body(c,(a*.20+r*.18)*fade),vec4(c*(a*.20+r*.22)*fade,a*.05*fade),uDark);}`)
 },3.4)
} satisfies EffectAsset
