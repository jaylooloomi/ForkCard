import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

const NOISE=/* glsl */`
float gn(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);
 float a=dot(h22(i)*2.-1.,f),b=dot(h22(i+vec2(1,0))*2.-1.,f-vec2(1,0)),c=dot(h22(i+vec2(0,1))*2.-1.,f-vec2(0,1)),d=dot(h22(i+vec2(1,1))*2.-1.,f-vec2(1,1));
 return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
float gf(vec2 p){float a=.6,v=0.;for(int i=0;i<FX_OCTAVES-1;i++){v+=a*gn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}`

/** Incense smoke: laminar threads leave the ember line, fold into sheets, then shear apart on the room's air. */
export default {
 kind:'effect',id:'smoke',title:'Smoke',
 create:ctx=>createFx(ctx,'smoke',fx=>{
  fx.field(NOISE+/* glsl */`
  vec2 plume(vec2 p,float x0,float s,float k){
   float y=p.y+3.1,t=uTime*.9,A=smoothstep(.25,3.2,y);
   float path=.34*A*gn(vec2(y*.55-t*.24,s))*2.4+.16*A*gn(vec2(y*1.3-t*.42,s+5.))*2.+.10*y*y*.42;
   float u=p.x-x0-path;vec2 q=vec2(u*1.15,y*.72-t*.40)+s;
   vec2 w=vec2(gn(q),gn(q+17.)),v=vec2(gn(q*2.1+w*1.4-vec2(0.,t*.25)),gn(q*2.1+w*1.4+31.));
   float W=(.085+.34*pow(y,1.02)*(.55+.45*A))*k,xi=u/W+A*(w.x*2.5+v.x*1.15),env=exp(-xi*xi*1.15);if(env<.004)return vec2(0);
   /* Folded sheets: each fold is brightest where it turns edge-on. */
   float ph=xi*3.1+2.6*gn(vec2(xi*.9+s,y*.62-t*.33))+A*v.y*3.4+s*2.,f1=.5+.5*sin(ph),f2=.5+.5*sin(ph*1.9+2.2*w.y+1.);
   float sheet=.34+.85*pow(f1,mix(1.4,2.2,A))+.42*f2*f2;float worn=smoothstep(-.42,.32,gf(q*1.6+v*.6)+.30*(1.-A));
   float rho=env*sheet*worn*mix(1.35,.80,smoothstep(0.,4.6,y))*smoothstep(6.1,3.0,y);return vec2(rho,pow(f1,6.)*env*worn);}
  vec4 fx(vec2 p){
   float y=p.y+3.1;vec2 a=plume(p,-3.45,3.,1.),b=plume(p,-.55,11.,1.25),c=plume(p,2.95,23.,.9);
   float haze=max(0.,.5+gf(vec2(p.x*.35-uTime*.05,y*.5-uTime*.08))*1.5)*smoothstep(4.8,.6,y)*.30;
   float d=1.-exp(-(a.x+b.x+c.x)*1.12),h=min(1.,a.y+b.y+c.y);
   vec3 deep=vec3(.20,.20,.29),thin=vec3(.47,.46,.56);vec4 pale=over(body(vec3(.55,.55,.62),haze),body(mix(thin,deep,d),clamp(d*.92,0.,1.)));pale=over(pale,body(vec3(.95,.95,.98),h*.20*d));
   vec3 cool=mix(vec3(.42,.50,.66),vec3(.86,.90,.97),clamp(d*1.1+h*.4,0.,1.));cool=mix(cool,vec3(1.,.66,.40),exp(-y*1.5)*.7);
   vec4 night=over(body(vec3(.30,.36,.46),haze*.75),vec4(cool*d*.80,d*.60));return mix(pale,night,uDark);}`)
  // A few ash flecks give the drift a scale.
  fx.sprites(34,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){float life=uTime*mix(.05,.11,s.x)+s.y,t=fract(life),c=floor(life);pos=vec3(mix(-4.3,4.2,h11(c*3.+i*411.))+.4*sin(t*7.+s.z*30.)*t+t*.8,-2.6+t*5.2,0.);size=vec2(mix(.018,.045,s.z*s.z))*vec2(1.,.55+.45*abs(sin(uTime*(1.+s.w)+s.x*9.)));angle=uTime*(s.w-.5)*2.+s.z*6.;fade=sin(min(1.,t*1.05)*3.1416)*.8;}`,
  /* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q)*(1.+.2*sin(atan(q.y,q.x)*3.+s.w*20.));return body(mix(vec3(.32,.30,.34),vec3(.72,.74,.78),uDark),smoothstep(1.,.55,d)*fade);}`)
 },5)
} satisfies EffectAsset
