import * as THREE from 'three'
import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'
import { mix, random } from '../../kit/noise.ts'

/** Morning condensation: domed beads refract the card beneath them, merge their neighbours, and a few run. */
export default {
 kind:'effect',id:'water-droplets',title:'Water droplets',
 create:ctx=>createFx(ctx,'water-droplets',fx=>{
  // Size-aware dart throwing: beads never overlap and big ones clear space around themselves.
  const rand=random(ctx.seed*7+3),spots:number[][]=[]
  const scatter=(n:number,min:number,max:number,power:number)=>{const out:number[][]=[];for(let k=0;k<n*30&&out.length<n;k++){const r=mix(max,min,Math.pow(out.length/n,power)),x=mix(-4.8,4.8,rand()),y=mix(-2.95,2.95,rand());if(spots.every(s=>Math.hypot(s[0]!-x,s[1]!-y)>(s[2]!+r)*1.12)){const s=[x,y,r,rand()];spots.push(s);out.push(s)}}return out}
  const LENS=/* glsl */`
  vec4 bead(vec2 q,vec4 s,float e){
   float a0=atan(q.y,q.x),lump=1.+.07*sin(a0*2.+s.w*40.)+.045*sin(a0*3.+s.w*90.),d=length(q)*lump*1.32;vec4 c=vec4(0);
   float sh=smoothstep(1.28,.72,length(q-vec2(.10,-.15))*lump*1.32);c=body(mix(vec3(.16,.20,.25),vec3(0.),uDark),sh*mix(.36,.55,uDark));
   float a=smoothstep(1.,1.-e,d);if(a<=0.)return c;c*=1.-a*.65;vec2 n=q/max(length(q),.001)*pow(min(d,1.),1.7);float g=dot(n,normalize(vec2(-.5,.86)));
   /* light enters top-left, focuses bottom-right */
   vec3 dim=mix(vec3(.34,.42,.47),vec3(.03,.05,.07),uDark),lit=mix(vec3(1.),vec3(.80,.92,1.),uDark);
   c=over(c,body(dim,a*smoothstep(-.05,1.,g)*mix(.62,.80,uDark)));c=over(c,body(lit,a*pow(smoothstep(.05,.95,-g),1.6)*smoothstep(1.02,.86,d)*mix(.92,.62,uDark)));
   c=over(c,body(mix(vec3(.22,.29,.35),vec3(.62,.78,.88),uDark),a*smoothstep(.84,.99,d)*(.30+.25*g)));
   vec2 w=rot(.52)*(q-vec2(-.26,.33));float win=smoothstep(1.,.62,max(abs(w.x)/.155,abs(w.y)/.095));c=over(c,body(vec3(1.),win));
   return over(c,body(vec3(1.),smoothstep(.055,.02,length(q-vec2(.30,-.36)))*.8));}`
  const drops=(list:number[][],salt:number)=>{
   const m=fx.sprites(list.length,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
    float t=fract(uTime*mix(.016,.030,fract(s.w*7.))+s.w*3.7+${salt.toFixed(1)}),grow=smoothstep(0.,.55,t),tremble=.012*sin(uTime*2.2+s.w*60.);
    pos=vec3(s.xy,0.);size=s.z*1.42*mix(.35,1.,sqrt(grow))*vec2(1.+tremble,1.-tremble);angle=0.;fade=smoothstep(0.,.06,t)*smoothstep(1.,.90,t);}`,
    LENS+/* glsl */`vec4 fx(vec2 q,vec4 s,float fade){return bead(q,s,fwidth(q.x)*2.+.02)*fade;}`)
   const n=m.geometry.getAttribute('aSeed').count,a=new Float32Array(n*4);for(let i=0;i<n;i++)a.set(list[i]!,i*4);m.geometry.setAttribute('aSeed',new THREE.InstancedBufferAttribute(a,4))}
  const big=scatter(30,.12,.36,.55),mid=scatter(190,.045,.12,.8),fine=scatter(420,.016,.042,1)
  // A breath of fog on the glass, so droplets read as condensation.
  fx.field(/* glsl */`vec4 fx(vec2 p){float n=fbm(rot(.5)*p*vec2(.45,.6)+3.),a=smoothstep(.22,.8,n)*(.8+.2*sin(uTime*.2+p.x*.4));return body(mix(vec3(.62,.76,.82),vec3(.38,.50,.58),uDark),a*mix(.30,.20,uDark)*smoothstep(3.1,-1.5,p.y));}`)
  drops(fine,.1);drops(mid,.4)
  // Runners: stick, swell, slide; the wake breaks into beads.
  fx.sprites(9,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float life=uTime*mix(.030,.052,s.x)+i*2.7+s.y*.2,t=fract(life),c=floor(life);float hold=t*6.,u=(floor(hold)+smoothstep(.35,1.,fract(hold)))/6.;
   float r=mix(.13,.20,s.z);size=vec2(r*1.42,r*6.);pos=vec3(mix(-4.5,4.5,fract(h11(c*7.+3.)+i*5.618)),2.6-u*4.1,0.);angle=0.;fade=smoothstep(0.,.06,t)*smoothstep(1.,.95,t);}`,
  LENS+/* glsl */`vec4 fx(vec2 q,vec4 s,float fade){
   float cx=.10*sin(q.y*5.+s.w*30.),v=(q.y+.70)/1.7;vec4 c=vec4(0);
   float wake=smoothstep(.40,.16,abs(q.x-cx))*smoothstep(0.,.06,v)*pow(max(0.,1.-v),1.2);c=body(mix(vec3(.40,.50,.56),vec3(.60,.74,.82),uDark),wake*.16);c=over(c,body(vec3(1.),smoothstep(.07,.0,abs(abs(q.x-cx)-.30))*wake*.45));
   if(v>.07){float k=floor(q.y*9.),h=h11(k+s.w*51.);vec2 b=vec2(q.x-cx-(h-.5)*.2,(fract(q.y*9.)-.5)*.47)/mix(.10,.24,h)*(1.+v*.8);if(h>.25)c=over(c,bead(b*.72,vec4(h),.12)*smoothstep(1.,.8,v));}
   vec2 b=vec2(q.x,(q.y+.745)*4.23);if(b.y>0.)b.y*=.80;return over(c,bead(b,s,fwidth(q.x)*2.+.02))*fade;}`)
  drops(big,.7)
 },5)
} satisfies EffectAsset
