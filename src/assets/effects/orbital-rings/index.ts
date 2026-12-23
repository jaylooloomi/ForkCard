import type { Mesh, ShaderMaterial } from 'three'
import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Orbits run past the card edge, so nothing may be clamped back inside it. */
const free=<T extends Mesh>(m:T)=>{const s=m.material as ShaderMaterial;s.vertexShader=s.vertexShader.replace('p.xy=clamp(p.xy,-lim,lim);','');return m}
/** A ringed giant and its shepherd moons. Ring plane → card is one affine tilt, so the field, the ice
 * and the moons share exact Keplerian orbits. */
export default {
 kind:'effect',id:'orbital-rings',title:'Orbital rings',
 create:ctx=>createFx(ctx,'orbital-rings',fx=>{
  const front=fx.face==='front',C=front?'vec2(-1.95,-1.88)':'vec2(.35,-.72)',RP=front?'.84':'.70',TILT=front?'.335':'.275',ROLL=front?'.40':'.235'
  const COMMON=/* glsl */`
  const vec2 C=${C};const float RP=${RP};const float ROLL=${ROLL};
  float tilt(){return ${TILT}+.022*sin(uTime*.17);}
  /* card → ring plane */ vec2 plane(vec2 p){vec2 q=rot(-ROLL)*(p-C);q.y/=tilt();return q;}
  /* ring plane → card */ vec2 card(vec2 q){q.y*=tilt();return C+rot(ROLL)*q;}
  float kepler(float r){return .62*pow(r/RP,-1.5);}`
  fx.field(COMMON+/* glsl */`
  /* Optical depth: C ring, dense B ring, Cassini gap, A ring with Encke gap, thin outer ringlets. */
  float tau(float r){float x=r/RP,w=fwidth(x)*1.2+.002;float d=0.;
   d+=.20*smoothstep(1.24,1.34,x)*smoothstep(1.54,1.50,x);d+=.92*smoothstep(1.52-w,1.56+w,x)*smoothstep(2.05+w,2.02-w,x);d+=.66*smoothstep(2.14-w,2.16+w,x)*smoothstep(2.62+w,2.60-w,x)*(1.-.9*smoothstep(.016+w,.008,abs(x-2.50)));
   d+=.42*smoothstep(.018+w,.004,abs(x-2.86));d+=.55*smoothstep(.030+w,.006,abs(x-3.32));d+=.30*smoothstep(.014+w,.004,abs(x-3.46));d+=.34*smoothstep(.022+w,.004,abs(x-4.25));d+=.26*smoothstep(.016+w,.002,abs(x-5.3));d+=.24*smoothstep(.020+w,.002,abs(x-6.7));
   float fine=mix(.5,vnoise(vec2(x*46.,3.)),smoothstep(.030,.008,w))*.6+vnoise(vec2(x*15.,9.))*.4;return clamp(d*mix(.42,1.25,fine),0.,1.);}
  vec4 ring(vec2 p,vec2 q,float r){float t=tau(r);if(t<.004)return vec4(0.);float x=r/RP,a=atan(q.y,q.x),spin=a-uTime*kepler(r);
   float clump=.80+.40*vnoise(vec2(cos(spin),sin(spin))*r*3.4+r*7.),spoke=smoothstep(.62,.9,vnoise(vec2(cos(spin),sin(spin))*2.2+4.))*smoothstep(1.5,1.7,x)*smoothstep(2.05,1.8,x);
   float tone=vnoise(vec2(x*9.,1.));vec3 ice=mix(vec3(.93,.72,.47),vec3(.99,.90,.72),tone);ice=mix(ice,vec3(.55,.70,.90),smoothstep(2.4,3.6,x));
   vec3 pig=mix(vec3(.60,.33,.18),vec3(.80,.55,.30),tone);pig=mix(pig,vec3(.16,.30,.58),smoothstep(2.4,3.6,x));
   // Planet shadow falls across the far ring; the phase angle brightens the sun side.
   vec2 sun=normalize(vec2(-.62,.78));float back=dot(q,sun),side=abs(dot(q,vec2(-sun.y,sun.x)));float sh=smoothstep(-.02,.12,-back)*smoothstep(RP*1.02,RP*.90,side);
   float lit=(.72+.38*dot(q/r,sun))*clump*(1.-.35*spoke);lit*=1.-.86*sh;
   vec3 c=mix(pig*mix(.55,1.12,lit),ice*lit*1.05,uDark);return body(min(c,1.),t*mix(mix(.92,.75,smoothstep(2.6,4.,x)),mix(.90,.62,smoothstep(2.6,4.,x)),uDark));}
  vec4 globe(vec2 p){vec2 d=(p-C)/RP;float r=length(d),aa=fwidth(r)*1.2;vec4 o=glow(mix(vec3(.96,.62,.34),vec3(.45,.62,.98),.35),pow(max(0.,1.-(r-1.)/.55),3.)*step(1.,r)*.42*(.5+.5*dot(normalize(d+1e-4),vec2(-.55,.8))),0.);
   if(r>1.+aa)return o;float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(d,z);vec2 e=rot(-ROLL)*d;float k=tilt();vec3 m=vec3(e.x,e.y*sqrt(1.-k*k)+z*k,z*sqrt(1.-k*k)-e.y*k);float lat=m.y,lon=atan(m.x,m.z)-uTime*.10;
   vec2 w=vec2(cos(lon),sin(lon))*1.6;float turb=fbm(vec2(lon*1.6,lat*9.)+vec2(0.,1.))-.5,b=lat*6.2+turb*.55*(1.-abs(lat));float s1=.5+.5*sin(b*2.1+.6),s2=.5+.5*sin(b*5.3+2.),s3=vnoise(vec2(b*7.,2.+w.x*.2));
   vec3 c=mix(vec3(.80,.50,.28),vec3(.98,.86,.66),s1);c=mix(c,vec3(.62,.32,.20),s2*.34);c=mix(c,vec3(1.,.95,.84),smoothstep(.55,.9,s3)*.35);c=mix(c,vec3(.45,.52,.66),smoothstep(.62,1.,abs(lat))*.55);
   vec2 sp=vec2(sin(lon-1.2),(lat+.32)*3.4);float storm=length(vec2(sp.x*2.4,sp.y*1.6));if(cos(lon-1.2)>0.)c=mix(c,mix(vec3(.80,.28,.16),vec3(.98,.78,.62),smoothstep(.25,.48,storm)),smoothstep(.55,.40,storm)*.85);
   vec3 L=normalize(vec3(-.58,.62,.52));float nl=dot(n,L),day=smoothstep(-.16,.62,nl);
   // Ring shadow bands across the cloud tops.
   float band=smoothstep(.055,.03,abs(lat+.02-.30*nl*0.-.16))*.42+smoothstep(.028,.010,abs(lat-.27))*.28;
   c*=mix(vec3(.10,.08,.17),vec3(1.06,1.02,.96),day)*(1.-band*day);c*=mix(1.,.62,pow(1.-z,2.2)*(1.-day*.5));c+=vec3(.55,.72,1.)*pow(1.-z,3.2)*day*.55;
   return over(o,body(min(c,1.),smoothstep(1.+aa,1.-aa,r)));}
  vec4 fx(vec2 p){vec2 q=plane(p);float r=length(q);vec4 g=globe(p),k=ring(p,q,r);
   // Soft cast shadow lets the system float above pale paper.
   vec2 qs=plane(p-vec2(.16,-.22));float rs=length(qs)/RP,sh=smoothstep(1.4,1.7,rs)*smoothstep(2.85,2.4,rs)*.26+smoothstep(1.25,.85,length(p-C-vec2(.16,-.22))/RP)*.45;vec4 o=body(vec3(.20,.13,.20),sh*(1.-uDark*.6));
   // Dust plane haze widens the composition towards the card edge.
   float haze=exp(-abs(r/RP-3.2)*.8)*(.35+.65*fbm(q*.9+uTime*.02));o=over(o,body(mix(vec3(.42,.52,.78),vec3(.30,.42,.75),uDark),haze*.20));
   return q.y>0.?over(over(o,k),g):over(over(o,g),k);}`)
  // Ice boulders: bright grains that overtake one another, inner lanes fastest.
  free(fx.sprites(300,COMMON+/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){float lane=s.x<.45?mix(1.56,2.6,s.w):s.x<.75?3.32+(s.w-.5)*.12:s.x<.9?4.25+(s.w-.5)*.16:mix(2.7,6.,s.w);float r=lane*RP,a=s.y*6.2832+uTime*kepler(r);vec2 q=vec2(cos(a),sin(a))*r;
   pos=vec3(card(q),0.);float hide=step(0.,q.y)*step(length(pos.xy-C),RP);float near=1.-.35*sin(a);size=vec2(mix(.012,.036,s.z*s.z)*near);angle=0.;fade=(1.-hide)*(.55+.45*sin(uTime*1.6+s.z*60.));}`,
   /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q);vec4 lite=over(body(vec3(.20,.22,.45),smoothstep(1.,.35,d)*.40*fade),body(vec3(1.,.93,.80),smoothstep(.5,.2,d)*fade));return mix(lite,glow(vec3(1.,.86,.62),pow(max(0.,1.-d),2.)*fade,smoothstep(.45,.1,d)*fade),uDark);}`))
  // Shepherd moons with a wake of gathered dust.
  const moons=(tail:boolean)=>free(fx.sprites(9,COMMON+/* glsl */`varying float vA;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){float k=floor(i*9.),lane=k<3.?2.86:k<5.?3.9:k<7.?4.8:6.1,r=lane*RP,a=k*2.4+.5+uTime*kepler(r)*1.;vec2 q=vec2(cos(a),sin(a))*r;vec2 w=card(q);vA=a;
   float R=mix(.055,.15,h11(k*5.+3.))*(1.-.22*sin(a));pos=vec3(w,0.);size=vec2(R*${tail?'3.2':'1.'});angle=0.;float hid=step(0.,q.y)*step(length(w-C),RP+R*.5);fade=1.-hid;}`,
   tail?/* glsl */`varying float vA;vec4 fx(vec2 q,vec4 s,float fade){float d=length(q);return glow(vec3(.42,.62,1.),pow(max(0.,1.-d),2.4)*.55*fade,0.);}`
   :/* glsl */`varying float vA;vec4 fx(vec2 q,vec4 s,float fade){float r=length(q),aa=fwidth(r);if(r>1.+aa)return vec4(0.);float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(q,z);float cr=fbm(q*2.2+s.xy*30.),pit=smoothstep(.12,.0,abs(vnoise(q*3.4+s.zw*40.)-.62));float d=smoothstep(-.12,.7,dot(n,normalize(vec3(-.58,.62,.52)))+(cr-.5)*.35);vec3 c=mix(vec3(.13,.12,.24),mix(vec3(.70,.74,.84),vec3(.96,.88,.76),s.x),d)*(1.-pit*.22);return body(c,smoothstep(1.+aa,1.-aa,r)*fade);}`))
  moons(true);moons(false)
 })
} satisfies EffectAsset
