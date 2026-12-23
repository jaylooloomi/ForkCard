import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Two inks fall into still water beside a slow vortex and are wound into one another. The field is the
 * exact inverse of the stirring, so filaments stretch, thin and fold the way real ink does. */
export default {
 kind:'effect',id:'ink-swirls',title:'Ink swirls',
 create:ctx=>createFx(ctx,'ink-swirls',fx=>{
  const front=fx.face==='front'
  fx.field(/* glsl */`
  /* Drop shape before stirring: soft body, feathered rim, denser sinking threads. */
  float ink(vec2 d,vec2 c,float R,float age,float seed,out float lip){vec2 e=d-c;float n=fbm(d*2.1+seed*9.),m=fbm(d*vec2(5.,5.)+n*2.6+seed*4.);
   float k=1.-length(e*vec2(1.05,1.22))/R+(n-.5)*1.05,a=smoothstep(.0,.20+.55*age,k);lip=4.*a*(1.-a)*(1.-age*.6);return a*(.34+.95*smoothstep(.25,.72,m));}
  vec4 eddy(vec4 o,vec2 p,vec2 c,float S,float dir,float ph,float seed,vec3 a1,vec3 a2,vec3 b1,vec3 b2){
   float age=fract(uTime/34.+ph),life=smoothstep(0.,.07,age)*smoothstep(1.,.70,age);if(life<.004)return o;
   vec2 q=p+(vec2(fbm(p*.9+seed*7.+uTime*.03),fbm(p*.9+seed*3.+19.-uTime*.03))-.5)*.62*S,d=(q-c)/S;float r2=dot(d,d);if(r2>9.)return o;
   float grow=mix(.55,1.,smoothstep(0.,.22,age)),spin=dir*(1.1+8.2*(1.-pow(1.-age,1.7)))*exp(-r2*.72);
   d=rot(spin)*d;d=vec2(d.x,d.y)+.16*vec2(sin(d.y*3.+seed*5.),sin(d.x*3.4+seed));
   float la,lb,A=ink(d,vec2(.72,.10),.86*grow,age,seed,la),B=ink(d,vec2(-.70,-.16),.66*grow,age,seed+2.,lb);
   vec3 ca=mix(a1,a2,clamp(A*.75+la*.25*(1.-uDark),0.,1.)),cb=mix(b1,b2,clamp(B*.75+lb*.25*(1.-uDark),0.,1.));
   o=over(o,body(ca,clamp(A*.80+la*.16,0.,.95)*life));return over(o,body(cb,clamp(B*.82+lb*.18,0.,.95)*life));}
  vec4 fx(vec2 p){
   vec2 bleed=p*vec2(.35,.5)+vec2(uTime*.012,0.);float wash=fbm(bleed+fbm(bleed*1.7)*1.3);vec4 o=body(mix(vec3(.36,.44,.60),vec3(.10,.17,.32),uDark),smoothstep(.38,.80,wash)*mix(.14,.34,uDark));
   vec3 i1=mix(vec3(.30,.40,.66),vec3(.22,.36,.62),uDark),i2=mix(vec3(.035,.06,.20),vec3(.90,.95,1.),uDark),v1=mix(vec3(.94,.42,.30),vec3(.66,.16,.14),uDark),v2=mix(vec3(.66,.05,.07),vec3(1.,.62,.46),uDark),g1=mix(vec3(.88,.62,.26),vec3(.52,.34,.12),uDark),g2=mix(vec3(.55,.29,.05),vec3(1.,.86,.54),uDark),t1=mix(vec3(.28,.62,.64),vec3(.08,.36,.42),uDark),t2=mix(vec3(.02,.27,.33),vec3(.62,.95,.93),uDark);
   o=eddy(o,p,${front?'vec2(3.3,1.05)':'vec2(3.25,-1.35)'},${front?'1.25':'1.0'},-1.,.70,3.,g1,g2,t1,t2);
   o=eddy(o,p,${front?'vec2(.95,-2.25)':'vec2(.35,-1.05)'},${front?'.82':'.80'},-1.,.44,5.,t1,t2,i1,i2);
   return eddy(o,p,${front?'vec2(-2.35,-1.55)':'vec2(-2.75,-1.05)'},${front?'1.42':'1.18'},1.,.22,1.,i1,i2,v1,v2);}`)
 },5)
} satisfies EffectAsset
