import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** A printed halftone that breathes: every dot stands still on an exact grid and only its size follows one slow swell,
 * full in the corners of the card and gone long before the first letter. One thin front of accent dots rides on the swell. */
export default {
 kind:'effect',id:'dot-matrix',title:'Dot matrix',
 create:ctx=>createFx(ctx,'dot-matrix',fx=>{
  const front=fx.face==='front'
  fx.field(/* glsl */`
  const float P=.1245;
  float hill(vec2 p,vec2 c,vec2 s){p=(p-c)/s;return exp(-dot(p,p));}
  /* Tone lives in the corners and along the foot of the card; copy and miniature stay clean. */
  float tone(vec2 c){float t=${front
   ?'1.25*hill(c,vec2(-5.3,-3.5),vec2(3.5,1.42))+.50*exp(-(c.y+3.1)*3.4)*smoothstep(5.4,-1.,c.x)+1.05*hill(c,vec2(5.4,3.45),vec2(1.9,1.25))+.30*exp(-(5.-c.x)*4.)'
   :'.86*hill(c,vec2(-5.4,-3.3),vec2(1.75,2.1))+.86*hill(c,vec2(5.4,-3.3),vec2(2.0,2.1))+.62*exp(-(c.y+3.1)*4.)'};
   float copy=${front?'smoothstep(-1.15,-1.75,c.y)+smoothstep(1.2,2.2,c.x)+smoothstep(-4.25,-4.75,c.x)':'smoothstep(-.35,-1.05,c.y)+smoothstep(-4.35,-4.8,c.x)'};
   return clamp(t*min(1.,copy)-.035,0.,1.);}
  vec4 fx(vec2 p){
   vec2 c=(floor(p/P)+.5)*P,q=p-c;float t=tone(c);if(t<=0.)return vec4(0.);
   float px=length(vec2(dFdx(p.x),dFdy(p.y)))*.72;
   /* One long swell, bent a little so its front is an arc and not a ruler. */
   vec2 k=c+uLook*.3;float ph=${front?'dot(k,vec2(.80,.62))':'abs(k.x)*-.86+k.y*.50'}+.55*sin(k.y*.55+k.x*.35+uTime*.11)-uTime*.36,s=.5+.5*sin(ph),w=mix(.14,1.,s*s*(3.-2.*s));
   float line=pow(max(0.,sin(ph-.62)),30.)*smoothstep(.0,.16,t);
   float r=P*(.430*sqrt(t*w)+.045*line),R=max(r,px*.72),d=length(q),cover=r*r/(R*R)*smoothstep(0.,.12,t),in_=smoothstep(R+px*.6,R-px*.6,d)*cover;
   vec3 ink=mix(vec3(.31,.35,.41),vec3(.56,.64,.73),uDark),acc=mix(vec3(.90,.50,.02),vec3(1.,.74,.30),uDark),col=mix(ink,acc,smoothstep(.12,.70,line));
   /* A trace of relief: raised varnish with its light at the upper left and a hair of shadow below. */
   col*=1.+.20*dot(q,vec2(-.55,.83))/R;
   vec4 o=body(vec3(.12,.12,.16),smoothstep(R+.026,R-.02,length(q-vec2(.008,-.017)))*cover*.20*(1.-uDark*.4));
   o=over(o,mix(body(col,in_*mix(.70,.96,line)),vec4(col*in_*mix(.72,1.,line),in_*.5),uDark));
   o+=vec4(acc,0.)*uDark*line*exp(-max(0.,d-R)*40.)*(1.-in_)*.25;
   return o;}`)
 },5.2)
} satisfies EffectAsset
