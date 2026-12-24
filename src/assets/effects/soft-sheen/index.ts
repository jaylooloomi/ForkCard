import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Lightness of the bare stock, 0..1 in display values: the paler it is, the less room there is above it for light. */
const tone=(hex='#f4e5d0')=>{const n=parseInt(hex.slice(1),16);return((n>>16&255)*.3+(n>>8&255)*.59+(n&255)*.11)/255}

/** A print tilted under one long softbox: a satin lobe with a fine core travels over the card and the stock's own
 * relief bends it, so cotton breaks the core into fibres and glass keeps it clean. Then a long pause. */
export default {
 kind:'effect',id:'soft-sheen',title:'Soft sheen',
 create:ctx=>createFx(ctx,'soft-sheen',fx=>{
  fx.field(/* glsl */`uniform sampler2D tStock;uniform float uTooth,uTone,uBack;
  /* Across the band, in card units from its crest: x broad lobe, y satin lobe, z fine core. The far side falls off more slowly. */
  vec3 lobes(float d){float wide=d>0.?.95:1.65,satin=d>0.?.34:.62;return vec3(exp(-d*d/(wide*wide*2.)),exp(-d*d/(satin*satin*2.)),exp(-(d-.05)*(d-.05)/.0115));}
  vec4 fx(vec2 p){
   const float CYCLE=17.,CROSS=11.5;const vec2 N=vec2(.883,.469),T=vec2(-.469,.883);
   float c=mod(uTime+1.55,CYCLE)/CROSS,u=min(c,1.),e=mix(u,u*u*(3.-2.*u),.45);
   float along=dot(p,T),crest=mix(-8.4,8.8,e)+uLook.x*.55+uLook.y*.25;
   /* The card is never quite flat: the reflection bows and sways a little along its length. */
   float d=dot(p,N)-crest+.030*along*along+.10*sin(along*.72+uTime*.16);
   vec2 slope=(texture2D(tStock,vec2(p.x/9.96,p.y/6.21)+.5).xy*2.-1.)*uTooth;
   float bend=clamp(dot(slope,N),-.4,.4);
   float silk=(vnoise(vec2(along*2.6,d*46.))-.5)*smoothstep(.55,.2,fwidth(d)*46.*.5);
   vec3 l=lobes(d+bend*.85);l.x=lobes(d+bend*.3).x;
   float reach=.62+.38*sin(along*.55+1.1+uTime*.07);l.z*=reach;l.y*=.72+.28*reach;l.yz*=1.+silk*.22;
   /* The same lamp, second pane: a faint parallel echo ahead of the crest. */
   float echo=exp(-(d-2.55+bend)*(d-2.55+bend)/.050)*.30*reach;
   /* Between two passes the lamp stands just outside two corners of the card. */
   float idle=.34*exp(-dot(p-vec2(5.6,3.7),p-vec2(5.6,3.7))/5.5)+.26*exp(-dot(p+vec2(5.6,3.7),p+vec2(5.6,3.7))/5.5);
   float light=l.x*.28+l.y*.50+l.z*.46+echo+idle;
   /* Printed ink is darker than pale stock, so the same white would veil the picture: hold it back there. */
   float ink=mix(smoothstep(1.1,2.3,p.x),smoothstep(-.25,-.85,p.y)*smoothstep(4.9,4.2,abs(p.x)),uBack);
   float room=mix(.18,.20,uDark)/(1.06-uTone)*mix(1.,mix(.36,.92,uDark),ink);
   /* Leave the QR corner on a slope of its own, long before the host cuts it. */
   float quiet=1.-uBack*smoothstep(.1,2.3,p.x)*smoothstep(-1.5,.1,p.y);room*=quiet;
   vec3 cool=vec3(.80,.87,1.),warm=vec3(1.,.988,.965),hue=mix(cool,warm,smoothstep(.25,.95,light));
   float shade=(l.x*(1.-.92*l.y)*(1.-l.z)+idle*.5)*.115*smoothstep(.35,.92,uTone)*mix(1.,.62,ink)*quiet;
   vec4 o=body(vec3(.37,.42,.52),shade);
   float a=clamp(light*room*mix(1.,.86,uDark),0.,.92);
   o=over(o,vec4(hue*a,a*mix(1.,.45,uDark)));
   float grain=(h21(gl_FragCoord.xy)+h21(gl_FragCoord.xy+17.3)-1.)/255.;
   o.rgb=max(o.rgb+grain*smoothstep(0.,.02,o.a),0.);return o;}`,{tStock:{value:ctx.stock??null},uTooth:{value:ctx.stock?1:0},uTone:{value:tone(ctx.backdrop)},uBack:{value:ctx.mode==='back'?1:0}})
 },4.2)
} satisfies EffectAsset
