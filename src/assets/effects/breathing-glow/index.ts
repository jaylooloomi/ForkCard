import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** A device asleep on a desk: one lamp just outside a lower corner breathes, and the breath travels outwards, so
 * the far light swells after the near one. A weak warm lamp answers from the opposite edge, half a breath later. */
export default {
 kind:'effect',id:'breathing-glow',title:'Breathing glow',
 create:ctx=>createFx(ctx,'breathing-glow',fx=>{
  fx.field(/* glsl */`uniform sampler2D tStock;uniform float uTooth,uBack;
  const float RATE=.8976; /* one breath in seven seconds */
  /* Sleep curve: drawn in quickly, let out slowly, never quite dark. late is the time the light needs to get here. */
  float breath(float late){float s=RATE*(uTime-late)-1.84;return .40+.60*(exp(sin(s+.22*cos(s)))-.36788)/2.35041;}
  float lobe(vec2 p,vec2 c,vec2 s){vec2 q=(p-c)/s;return pow(1.+dot(q,q),-1.6);}
  /* Light that grazes the card catches the slopes of the stock that face its lamp. */
  float graze(vec2 slope,vec2 to){return clamp(1.+dot(slope,to)*.95,.72,1.32);}
  vec4 fx(vec2 p){
   float t=uTime,m=mix(1.,-1.,uBack);vec2 slope=(texture2D(tStock,vec2(p.x/9.96,p.y/6.21)+.5).xy*2.-1.)*uTooth;
   vec2 q=vec2(p.x*m,p.y)+uLook*vec2(m,1.)*.12,A=vec2(-5.05,-3.35),B=vec2(5.35,2.55);
   vec2 a=q-A,b=q-B;float ra=length(a*vec2(.72,1.)),rb=length(b*vec2(1.,.62));
   float ba=breath(ra*.42),bb=breath(3.5+rb*.42);
   /* The lamp is not a dot: a core and two slow lobes that lean along the lower and the left edge. */
   float near=lobe(q,A,vec2(2.05,1.55)*(.80+.30*ba)),low=lobe(q,A+vec2(2.5+.55*sin(t*.21),-.15),vec2(3.0,1.15)),side=lobe(q,A+vec2(-.1,2.1+.35*sin(t*.17+2.)),vec2(1.25,2.0));
   float fa=(near*1.02+low*.52+side*.30)*smoothstep(8.4,1.2,ra)*ba*graze(slope,normalize(vec2(-a.x*m,-a.y)));
   float fb=lobe(q,B+vec2(0.,.4*sin(t*.19)),vec2(1.55,2.5))*smoothstep(5.6,.6,rb)*1.15*bb*graze(slope,normalize(vec2(-b.x*m,-b.y)));
   float ink=mix(smoothstep(1.1,2.3,p.x),smoothstep(-.25,-.85,p.y)*smoothstep(4.9,4.2,abs(p.x)),uBack);
   /* Fall away before the host dims the copy and the QR code, so that no step can be seen there. */
   fa*=mix(1.,.16,smoothstep(mix(-3.1,-2.7,uBack),mix(-.95,-.25,uBack),p.y));
   fa=clamp(fa,0.,1.);fb=clamp(fb,0.,1.);
   vec3 blue=mix(mix(vec3(.10,.20,.95),vec3(.13,.47,1.),smoothstep(.02,.40,fa)),vec3(.70,.90,1.),smoothstep(.55,1.18,fa)),peach=mix(vec3(1.,.42,.24),vec3(1.,.74,.50),fb);
   vec4 dk=vec4(blue*fa*.68+peach*fb*.44,fa*.12);
   /* On paper the same light is a thin wash; its heart bleaches instead of getting darker. */
   vec4 lt=body(mix(vec3(1.,.62,.44),vec3(1.,.80,.62),fb),pow(fb,.85)*.62);
   lt=over(lt,body(mix(mix(vec3(.42,.52,1.),vec3(.22,.53,1.),smoothstep(.03,.45,fa)),vec3(.76,.92,1.),smoothstep(.58,1.2,fa)),pow(fa,.85)*.66));
   vec4 o=mix(lt*mix(1.,.62,ink),dk*mix(1.,.8,ink),uDark);
   float grain=(h21(gl_FragCoord.xy)+h21(gl_FragCoord.xy+17.3)-1.)/255.;
   o.rgb=max(o.rgb+grain*smoothstep(0.,.02,dot(o.rgb,vec3(1.))),0.);return o;}`,{tStock:{value:ctx.stock??null},uTooth:{value:ctx.stock?1:0},uBack:{value:ctx.mode==='back'?1:0}})
 },4.2)
} satisfies EffectAsset
