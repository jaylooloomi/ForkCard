import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Three will-o'-wisps write loops in the air; the stardust they shed keeps its own momentum, coils, sinks and goes out. */
const WISP=/* glsl */`uniform float uBack;
vec2 wisp(float k,float t){t=t*.31+k*2.35;
 vec2 p=vec2(mix(-.75,-.2,uBack)+(k-1.)*1.15+2.35*sin(t*.73+k)+1.05*sin(t*1.9+k*2.),-1.62+.72*sin(t*1.31+k*1.7)+.42*sin(t*2.63+k)+.30*sin(t*.37+k*4.));
 p.y+=uBack*.25;return p;}
vec3 spell(float k,float h){return k<.5?mix(vec3(.50,.25,1.),vec3(.82,.36,1.),h):k<1.5?mix(vec3(.08,.72,.80),vec3(.28,.92,.86),h):mix(vec3(1.,.58,.16),vec3(1.,.78,.32),h);}
`
export default {
 kind:'effect',id:'magic-motes',title:'Magic motes',
 create:ctx=>{
  const uBack={value:ctx.mode==='back'?1:0}
  return createFx(ctx,'magic-motes',fx=>{
  fx.field(WISP+/* glsl */`vec4 fx(vec2 p){
   vec4 c=vec4(0.);vec2 q=p+curl(p*.8+uTime*.06)*.5;float n=fbm(q*1.05+vec2(0.,-uTime*.07));
   for(float k=0.;k<3.;k++){vec2 w=wisp(k,uTime);float d=length(q-w),m=exp(-d*d*mix(1.1,.6,uDark))*smoothstep(.20,.78,n);
    c=over(c,body(vec3(.17,.07,.34),m*mix(.34,.22,uDark)));c=over(c,glow(spell(k,.3),m*.30,0.));}
   return c;}`,{uBack})
  /* shed dust: born on the path, then on its own */
  fx.sprites(960,WISP+/* glsl */`varying float vK;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float k=mod(floor(i*3000.),3.),life=mix(1.8,8.5,s.y),age=fract(uTime/life+s.x)*life,born=uTime-age;vK=k;
   vec2 a=wisp(k,born),b=wisp(k,born-.05),v=(a-b)/.05,n=normalize(vec2(-v.y,v.x)+1e-4);
   float coil=born*5.5+k*2.,R=.10+.20*sqrt(age)*(.5+s.w);vec2 p=a+n*sin(coil+s.z*1.6)*R+v*.16*(1.-exp(-age*1.6));p+=curl(p*.9+vec2(k,uTime*.10))*.16*age;p.y-=.035*age*age*(.5+s.w);
   pos=vec3(p,0.);float big=pow(s.w,7.);size=vec2(mix(.048,.24,big));angle=s.z*.6+uTime*(s.x-.5);float x=age/life;fade=smoothstep(0.,.05,x)*pow(1.-x,.9)*(.70+.30*sin(uTime*(2.+5.*s.z)+s.w*60.));}`,
  WISP+/* glsl */`varying float vK;vec4 fx(vec2 q,vec4 s,float fade){float d=length(q);vec2 a=abs(q);float big=smoothstep(.55,.9,s.w),star=exp(-a.y*22.)*pow(max(0.,1.-a.x),2.)+exp(-a.x*22.)*pow(max(0.,1.-a.y),2.);
   float dot0=smoothstep(.62,.18,d),halo=pow(max(0.,1.-d),2.);return glow(spell(vK,s.z),mix(dot0,halo*.8+star,big)*fade,mix(smoothstep(.34,.08,d),exp(-d*d*60.)+star*.6,big)*fade*fade);}`,{uBack})
  /* the wisps: hot heart, soft corona, one slow orbiting ring of light */
  fx.sprites(5,WISP+/* glsl */`varying float vK;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){float k=min(2.,floor(i*3.));vK=k;pos=vec3(wisp(k,uTime),0.);size=vec2(.62*(1.+.06*sin(uTime*2.3+k*2.)));angle=.3*sin(uTime*.5+k);fade=1.;}`,
  WISP+/* glsl */`varying float vK;vec4 fx(vec2 q,vec4 s,float fade){float d=length(q);vec2 a=abs(q);float halo=pow(max(0.,1.-d),2.6),star=exp(-a.y*38.)*pow(max(0.,1.-a.x),2.4)+exp(-a.x*38.)*pow(max(0.,1.-a.y),2.4);
   vec2 r=rot(uTime*.7+vK)*q;r.y*=2.6;float ring=exp(-abs(length(r)-.50)*34.)*(.35+.65*smoothstep(-.4,.5,r.x));vec4 c=body(vec3(.14,.06,.30),halo*.5*(1.-uDark));
   return over(c,glow(spell(vK,.6),halo*.9+star*.6+ring*.8,exp(-d*d*110.)+star*.45+ring*.25));}`,{uBack})
 },5)}
} satisfies EffectAsset
