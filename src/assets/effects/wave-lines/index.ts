import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Sixteen parallel lines drawn in one breath. They lie on a slowly turning ribbon: where it faces us the bundle opens,
 * where it stands on edge the lines gather into one. The near edge is drawn firm, the far edge as a hairline. */
export default {
 kind:'effect',id:'wave-lines',title:'Wave lines',
 create:ctx=>createFx(ctx,'wave-lines',fx=>{
  const front=fx.face==='front'
  fx.field(/* glsl */`
  const float N=16.;
  /* Everything that depends on x alone: centre line, half width, turn of the ribbon. */
  vec3 ribbon(float x){float t=uTime;return ${front
   ?'vec3(-2.12-.26*sin(x*.60+.2+t*.10)-.09*sin(x*1.13-t*.16),.80+.13*sin(x*.45-t*.12+2.4)-.02*x,x*.50-t*.17+.45*sin(x*.36+t*.09)+.35)'
   :'vec3(-1.86-.30*sin(x*.52+2.2+t*.10)-.10*sin(x*1.07-t*.16),.86+.14*sin(x*.45-t*.12),x*.46-t*.17+.42*sin(x*.38+t*.09)+1.9)'};}
  /* A flat ribbon would cross in one point; a slightly bowed one folds over itself like cloth. */
  float at(vec3 r,float s){return r.x+r.y*(s*cos(r.z+uLook.x*.10)+(s*s-.36)*.42*sin(r.z));}
  vec4 fx(vec2 p){
   vec3 r=ribbon(p.x),n=ribbon(p.x+.02);if(abs(p.y-r.x)>r.y*1.3+.2)return vec4(0.);
   float px=length(vec2(dFdx(p.x),dFdy(p.y)))*.72,S=sin(r.z),breath=.80+.20*sin(p.x*.55-uTime*.30);
   vec3 ink=mix(vec3(.14,.19,.30),vec3(.74,.83,.95),uDark),acc=mix(vec3(.72,.10,.28),vec3(1.,.50,.60),uDark);
   float dist[16],near[16];float shade=0.;
   for(int i=0;i<16;i++){float s=(float(i)+.5)/N*2.-1.,y=at(r,s),m=(at(n,s)-y)/.02,k=inversesqrt(1.+m*m),z=.5+.5*s*S;dist[i]=(p.y-y)*k;near[i]=z;
    float e=(p.y-y+.03+.07*z)*k/(.018+.05*z);shade+=exp(-e*e)*.10*z;}
   vec4 o=body(vec3(.10,.12,.20),min(shade,.42)*mix(.72,.5,uDark));
   /* Far lines first, so the near ones pass over them. */
   for(int j=0;j<16;j++){int i=S>0.?j:15-j;float z=near[i],w=mix(.0045,.0165,z*z),W=max(w,px*.6),a=smoothstep(W+px*.6,W-px*.6,abs(dist[i]))*w/W*mix(.34,1.,z)*breath;
    vec3 c=i==4?acc:ink;o=over(o,mix(body(c,a*.95),vec4(c*a,a*.88),uDark));}
   /* The miniature stays the main thing: in front of it the lines step back. */
   return o*${front?'(1.-.62*smoothstep(1.,2.3,p.x))':'(1.-.66*smoothstep(4.5,3.,abs(p.x)))'};}`)
 },4.8)
} satisfies EffectAsset
