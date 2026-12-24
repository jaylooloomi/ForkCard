import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** Lightness of the bare stock, 0..1 in display values: the paler it is, the less room there is above it for light. */
const tone=(hex='#f4e5d0')=>{const n=parseInt(hex.slice(1),16);return((n>>16&255)*.3+(n>>8&255)*.59+(n&255)*.11)/255}

/** Two inks between panes of glass. Three veils swell across the lower half of the card, each with one front and a long,
 * thinning body; along every veil the violet runs into the aqua and back. A front is in focus for a stretch and then
 * dissolves, as if the panes were not quite parallel. Slow: you see that it has moved, not that it moves. */
export default {
 kind:'effect',id:'gradient-flow',title:'Gradient flow',
 create:ctx=>createFx(ctx,'gradient-flow',fx=>{
  fx.field(/* glsl */`uniform float uBack,uTone;
  /* f: base height, swell, wave number, phase; g: pace, second phase, body length, lean. Returns the ink, the light its
     front catches, the shade in front of it, and which of the two inks it is here (0 violet, 1 aqua). */
  vec4 veil(vec2 p,vec4 f,vec4 g){
   float t=uTime,a=f.z*p.x+f.w+g.x*t,b=f.z*2.17*p.x+g.y-g.x*1.3*t,crest=f.x+f.y*sin(a)+f.y*.34*sin(b)+g.w*p.x;
   float slope=f.y*f.z*cos(a)+f.y*.34*f.z*2.17*cos(b)+g.w,d=(crest-p.y)/sqrt(1.+slope*slope);
   float focus=smoothstep(-.35,.95,sin(p.x*.47+f.w*1.7-t*.08)),soft=mix(.95,.10,focus),flow=.58+.42*sin(p.x*.52-f.w-t*.11);
   float ink=smoothstep(-soft*.35,soft,d)*exp(-max(d-soft*.5,0.)/g.z)*flow,k=(d-soft*.55)/.085,o=max(-d,0.);
   return vec4(ink,exp(-k*k)*focus*flow,exp(-o/.16)*smoothstep(.03,-.03,d)*focus*flow,.5+.5*sin(p.x*.60+d*.55+f.w*2.3+t*.13));}
  void lay(inout vec4 lt,inout vec4 dk,vec4 v,float gain){
   float m=smoothstep(.12,.88,v.w);
   vec3 pale=mix(vec3(.46,.44,1.),vec3(.16,.74,.88),m),night=mix(vec3(.36,.32,1.),vec3(.08,.62,.88),m);
   lt=over(lt,body(vec3(.20,.24,.44),v.z*.11*gain));lt=over(lt,body(pale,v.x*.50*gain));lt=over(lt,body(vec3(1.),v.y*.46*gain));
   dk=over(dk,body(vec3(0.),v.z*.34*gain));dk=over(dk,vec4(night*v.x*.36*gain+mix(vec3(.80,.80,1.),vec3(.72,.95,1.),m)*v.y*.19*gain,v.x*.14*gain));}
  vec4 fx(vec2 p){
   vec2 r=vec2(p.x*mix(1.,-1.,uBack),p.y-uBack*.38)+uLook*vec2(.10,.06),l=uLook*.05;vec4 lt=vec4(0.),dk=vec4(0.);
   lay(lt,dk,veil(r,vec4(-1.15,.50,.56,2.35),vec4(.105,1.4,1.05,.085)),.72);
   lay(lt,dk,veil(r+l,vec4(-1.72,.52,.49,5.55),vec4(-.085,3.9,1.15,-.05)),.92);
   lay(lt,dk,veil(r+l*2.,vec4(-2.42,.40,.66,.85),vec4(.095,.6,1.30,.03)),1.);
   float print=mix(smoothstep(1.1,2.3,p.x),smoothstep(-.25,-.85,p.y)*smoothstep(4.9,4.2,abs(p.x)),uBack);
   /* Wood, metal and grey board stand between paper and night: there a tint alone goes milky, so half of it is light. */
   float light=max(uDark,.55*smoothstep(.86,.62,uTone));vec4 o=mix(lt*mix(1.,.72,light)*mix(1.,.52,print),dk*mix(1.,.55,print),light);
   float grain=(h21(gl_FragCoord.xy)+h21(gl_FragCoord.xy+17.3)-1.)/255.;
   o.rgb=max(o.rgb+grain*smoothstep(0.,.02,dot(o.rgb,vec3(1.))),0.);return o;}`,{uBack:{value:ctx.mode==='back'?1:0},uTone:{value:tone(ctx.backdrop)}})
 },5)
} satisfies EffectAsset
