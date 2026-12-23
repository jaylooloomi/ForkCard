import type { Mesh, ShaderMaterial } from 'three'
import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** A fast lens wide open: garlands of bulbs run from soft foreground into focus. Discs have a seven-blade
 * iris, a bright spherical-aberration rim, onion rings, and cat-eye clipping towards the card edge. */
const DISC=/* glsl */`varying vec2 vC;varying float vB;
vec4 fx(vec2 q,vec4 s,float fade){
 float a=atan(q.y,q.x)+.35,k=6.2832/7.,poly=cos(mod(a,k)-k*.5)/cos(k*.5),r=length(q)*mix(1.,poly*.955,mix(.55,.30,vB))*1.08,cat=length(q+vC*.55)*.90;r=max(r,cat);
 float px=fwidth(r)*1.3+.012+.075*vB*vB;float disc=smoothstep(1.,1.-px*1.6,r);if(disc<.004)return vec4(0.);
 float rim=smoothstep(.70,.965,r)*disc,onion=.5+.5*cos(r*34.),warm=s.w;
 vec3 c=warm<.52?mix(vec3(1.,.62,.20),vec3(1.,.44,.18),s.x):warm<.80?mix(vec3(.98,.30,.40),vec3(.92,.40,.68),s.x):mix(vec3(.12,.66,.72),vec3(.28,.50,.92),s.x);
 // Longitudinal colour: the rim of a foreground disc leans magenta, of a background disc cyan.
 vec3 rc=mix(c,mix(vec3(1.,.55,.85),vec3(.55,1.,.95),step(.5,s.z)),.28);
 float body_=(.36+.05*onion+.10*(1.-r)+.10*(q.y*.5+.2))*disc;
 // Bulbs near focus concentrate the same energy into a smaller, whiter disc.
 float hot=smoothstep(.42,.04,vB)*disc;vec4 dk=vec4(c*body_*(.92+1.5*hot)+rc*rim*.50+vec3(1.,.86,.66)*hot*smoothstep(1.,.1,r)*.55,body_*.10)*fade;
 vec3 deep=mix(c*c*.92,c,.62);vec4 lt=body(mix(deep,mix(rc*rc,vec3(1.),.10),rim*.55),clamp(body_*mix(.78+.42*r,1.7,hot)+rim*.30,0.,.94)*fade);lt=over(lt,body(vec3(1.),smoothstep(.75,.0,length(q-vec2(-.12,.16)))*mix(.10,.75,hot)*fade));
 return mix(lt,dk,uDark);}`
const cat=`vC=pos.xy/vec2(4.98,3.1);vC=vC*dot(vC,vC)*.62;`
export default {
 kind:'effect',id:'soft-bokeh',title:'Soft bokeh',
 create:ctx=>createFx(ctx,'soft-bokeh',fx=>{
  const front=fx.face==='front',lens=(count:number,place:string)=>{const m=fx.sprites(count,`varying vec2 vC;varying float vB;float focus(){return .5+.5*sin(uTime*.33-.4);}\n`+place,DISC) as Mesh,s=m.material as ShaderMaterial;s.vertexShader=s.vertexShader.replace('p.xy=clamp(p.xy,-lim,lim);','');return m}
  // Ambient bloom behind the lights: the scene that was too far out of focus to resolve.
  fx.field(/* glsl */`vec4 fx(vec2 p){float d=${front?'(p.y+1.7-.30*p.x*.6)':'(p.y+.9)'};float n=fbm(p*.42+uTime*.02),b=exp(-d*d*.42)*(.35+.9*n);return glow(mix(vec3(.98,.46,.20),vec3(.80,.30,.55),smoothstep(-3.,4.,p.x+3.*(n-.5))),b*mix(.05,.22,uDark),0.);}`)
  lens(16,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){float r=mix(.42,.92,s.y)*(1.+.10*focus());float x=mix(-5.,5.,fract(i*3.618+.1*s.x));pos=vec3(x+.22*sin(uTime*.13+s.z*30.),${front?'-1.9+.42*x*.4':'-1.1'}+(s.z-.5)*2.6+.14*sin(uTime*.17+s.x*20.),0.);size=vec2(r);angle=.1*s.x;vB=1.;fade=mix(.26,.55,s.w)*(.72+.28*sin(uTime*.45+s.y*40.));${cat}}`)
  // Two garlands sag through the depth of field; radius is the circle of confusion at that depth.
  const string=(count:number,curve:string,depth:string)=>lens(count,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){float u=i;vec2 p=${curve};p+=.05*vec2(sin(uTime*.5+u*5.),cos(uTime*.62+u*6.));float z=${depth};float coc=abs(z-mix(.72,.90,focus()));pos=vec3(p,0.);size=vec2(.085+.62*coc*coc+.16*coc)*mix(.9,1.1,s.y);angle=.35;vB=coc*.6;fade=mix(.98,.62,clamp(coc*1.5,0.,1.))*(.80+.20*sin(uTime*mix(.7,1.6,s.x)+s.z*50.));${cat}}`)
  if(front){string(21,'vec2(mix(-5.1,5.1,u),mix(-2.55,2.9,u*u)-.62*sin(u*3.1416)+.10*sin(u*47.))','u');string(17,'vec2(mix(-5.0,5.2,u),mix(-.95,-2.4,u)-.85*sin(u*3.1416)+.10*sin(u*41.))','1.-u*.85')}
  else{string(21,'vec2(mix(-5.1,5.1,u),mix(.15,-.9,u)-1.0*sin(u*3.1416)+.10*sin(u*47.))','u');string(17,'vec2(mix(-5.1,5.1,u),mix(-2.5,-.2,u)-.35*sin(u*3.1416)+.10*sin(u*41.))','1.-u*.85')}
 })
} satisfies EffectAsset
