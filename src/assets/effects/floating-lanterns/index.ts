import type { Mesh, ShaderMaterial } from 'three'
import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Lanterns must sail out through the masked card edge instead of piling up inside it. */
const sail=<T extends Mesh>(m:T)=>{const s=m.material as ShaderMaterial;s.vertexShader=s.vertexShader.replace('p.xy=clamp(p.xy,-lim,lim);','');return m}
/** Shared flight path, so each halo stays glued to its lantern. Index order is far → near. */
const FLIGHT=/* glsl */`
void flight(vec4 s,float i,out vec2 p,out float r,out float tilt,out float fade){
 float near=smoothstep(.90,.94,i);r=mix(mix(.085,.46,pow(i/.92,1.9)),.72,near);
 float t=fract(i*12.9+s.y+uTime*mix(.012,.030,i)),lane=fract(i*7.236+.13*s.x),e=t+.02*sin(t*12.6+s.x*9.);
 float x=mix(-4.7,4.7,lane);if(near>.5)x=mix(-3.9,.6,fract(i*15.+.2*s.x));
 p=vec2(x+.9*(e-.5)*(1.-near*.4)+.16*sin(uTime*.32+s.z*30.)*(.4+i),mix(-3.1-r*1.6,3.1+r*1.7,e));
 float calm=(1.-smoothstep(1.,2.,p.x))*smoothstep(-.9,.9,p.y);
 tilt=.10*sin(uTime*.5+s.z*30.+.9)+.05*sin(uTime*1.1+s.w*20.);fade=smoothstep(0.,.03,t)*smoothstep(1.,.97,t)*(1.-calm*mix(.25,.97,near));}
`
/** Yi Peng night: paper sky lanterns lift off in perspective, flames breathing behind ribbed tissue. */
export default {
 kind:'effect',id:'floating-lanterns',title:'Floating lanterns',
 create:ctx=>createFx(ctx,'floating-lanterns',fx=>{
  fx.field(/* glsl */`vec4 fx(vec2 p){float h=(p.y+3.1)/6.2,haze=fbm(vec2(p.x*.35+uTime*.02,p.y*.9-uTime*.015));
   float dusk=1.-smoothstep(.0,1.15,h+.5*(haze-.5));vec4 sky=body(mix(vec3(.36,.20,.40),vec3(.16,.19,.42),h),(.05+.27*dusk)*(1.-uDark*.35));
   float warm=pow(max(0.,1.-h*1.5),2.)*(.5+.7*haze);return over(sky,body(vec3(.98,.50,.20),warm*mix(.42,.20,uDark)))*mix(1.,.50,${fx.face==='front'?'smoothstep(1.5,2.1,p.x)*smoothstep(4.95,4.6,p.x)':'smoothstep(-.35,-.62,p.y)'});}`)
  const n=30
  const halo=sail(fx.sprites(n,FLIGHT+`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){vec2 p;float r,a;flight(s,i,p,r,a,fade);pos=vec3(p-vec2(0.,r*.35),0.);size=vec2(r*2.9);angle=a;fade*=mix(.75,1.,i)*(.88+.12*sin(uTime*(2.+s.x*2.)+s.w*40.)*sin(uTime*1.3+s.x*20.));}`,
  /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q*vec2(1.,.88)),g=pow(max(0.,1.-d),2.6);return vec4(vec3(1.,.50,.14)*g*.62,g*mix(.34,.10,uDark))*fade;}`))
  // Identical seeds are required for the bodies, so clone the halo's instances.
  const shell=sail(fx.sprites(n,FLIGHT+`varying float vI;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){vec2 p;float r,a;flight(s,i,p,r,a,fade);pos=vec3(p,0.);size=vec2(r,r*1.42);angle=a;vI=i;}`,
  /* glsl */`varying float vI;
  vec4 fx(vec2 q,vec4 s,float fade){
   float y=q.y,near=smoothstep(.90,.94,vI),soft=fwidth(y)*1.2+near*.09;
   // Turned silhouette: domed crown, full shoulder, tapering to the hoop.
   float t=clamp((y+.86)/1.76,0.,1.),w=.90*pow(max(0.,1.-pow(t,5.2)),.55)*mix(.56,1.,smoothstep(-.05,.72,t));
   float u=q.x/max(w,.02),lon=asin(clamp(u,-1.,1.)),turn=s.z*6.28+uTime*(s.x-.5)*.35,rimY=-.86-.085*sqrt(max(0.,1.-pow(q.x/.51,2.)));
   float d=min(w-abs(q.x),min(.92-y,y-rimY)),a=smoothstep(-soft*.4,soft,d);if(a<.003)return vec4(0.);
   float seg=fract((lon+turn)/6.2832*8.),rib=smoothstep(.035,.0,min(seg,1.-seg)*max(.25,cos(lon)))*(1.-near*.7),panel=sin(seg*3.1416);
   float crease=fbm(vec2((lon+turn)*2.2,y*3.)+s.xy*40.),hoop=smoothstep(.02,.0,abs(y+.10+.05*u*u))*.35;
   vec2 fl=vec2(q.x*1.05,(y+.62)*.72);float flick=1.+.07*sin(uTime*7.+s.y*50.)+.05*sin(uTime*11.3+s.x*50.);
   float lamp=exp(-dot(fl,fl)*3.0/flick),wall=lamp*.95+.26*(1.-t)+.10;wall*=mix(.72,1.10,crease)*mix(.86,1.06,panel);wall*=mix(.55,1.,sqrt(max(0.,1.-u*u*.92)));
   vec3 warm=mix(vec3(1.,.44,.12),vec3(1.,.36,.20),s.w);
   vec3 c=mix(vec3(.38,.07,.05),vec3(.86,.21,.06),smoothstep(.05,.35,wall));c=mix(c,warm*1.05+vec3(0.,.14,.02),smoothstep(.28,.62,wall));c=mix(c,vec3(1.,.80,.40),smoothstep(.55,.90,wall));c=mix(c,vec3(1.,.96,.80),smoothstep(.86,1.15,wall));
   c*=1.-rib*.42-hoop*.5;
   // Moonlit crown, so the top never dies on dark stock.
   c+=vec3(.20,.17,.30)*smoothstep(.55,.95,t)*(.5-.5*u)*.55;
   // Open mouth: bamboo hoop and the burning fuel cell inside it.
   float my=(y+.86)/.085,mx=q.x/.51,m=length(vec2(mx,my)),inside=smoothstep(1.,.92,m),ring=smoothstep(.16,.04,abs(m-.97))*step(y,-.70);
   c=mix(c,mix(vec3(1.,.62,.20),vec3(1.,.95,.72),smoothstep(.75,.0,length(vec2(mx*1.3,my*.7)))),inside);c=mix(c,vec3(.24,.10,.05),ring*.85);
   return body(min(c,1.),a*fade*(1.-near*.10));}`))
  shell.geometry.setAttribute('aSeed',halo.geometry.getAttribute('aSeed').clone())
  fx.sprites(46,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){float t=fract(s.y+uTime*mix(.03,.07,s.x));pos=vec3(mix(-4.8,4.8,s.z)+.35*sin(t*7.+s.w*20.),mix(-3.1,2.2,t),0.);size=vec2(mix(.025,.055,s.w*s.w));angle=0.;fade=smoothstep(0.,.1,t)*pow(1.-t,1.3)*(.6+.4*sin(uTime*4.+s.x*60.));}`,
  /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q);return glow(vec3(1.,.55,.16),pow(max(0.,1.-d),2.)*fade,smoothstep(.45,.1,d)*fade*.8);}`)
 })
} satisfies EffectAsset
