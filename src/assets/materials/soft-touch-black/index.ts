import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, mix, noise, smooth } from '../../kit/noise.ts'

/** Distance to the nearest line of a family (0 on the line, .5 between lines). */
const line=(v:number)=>Math.abs(v-Math.round(v))
/** One bake serves both faces; only the lighting knows which side it is on. */
const face=(mode:string)=>`\n#define FACE_BACK ${mode==='back'?'1.':'0.'}\n#define FACE_ON_FRONT ${mode==='back'?0:1}\n`
/** Peach-skin laminate over black board with a raised spot-gloss guilloche radiating from the portal. */
export default {
 kind:'material',id:'soft-touch-black',title:'Soft-touch black',
 create:ctx=>{const s=surface(ctx,{
  id:'soft-touch-black',ink:'#f3efe8',accent:'#c9b79c',background:'#2a2625',relief:1,
  material:{metalness:0,sheen:.55,sheenRoughness:.62,sheenColor:0x6f6a70,specularIntensity:.75},
  edge:{color:0x0f0f10,roughness:.85},
  paint(x,y,o){
   const dx=x-8.2,dy=y-3.12,r=Math.sqrt(dx*dx+dy*dy),a=Math.atan2(dy,dx)
   // Two counter-phased petals interlace into the lace of a banknote rosette.
   const sway=.20*smooth(.6,3.2,r)*Math.cos(a*12),pitch=4.1
   const l1=line((r+sway)*pitch),l2=line((r-sway)*pitch),d=Math.min(l1,l2)
   const reach=(1-smooth(2.5,4.7,r+.25*Math.cos(a*7)+.9*smooth(1.7,2.6,y)*smooth(6.7,5.9,x)))
   const varnish=(1-smooth(.12,.19,d))*smooth(.02,.3,reach)
   const skin=noise(x*41,y*41,3),soft=noise(x*17,y*17,5),cloud=fbm(x*.5,y*.7,3,8)
   const v=.112+.010*cloud+.007*skin+.004*soft
   o.r=mix(v,.045,varnish);o.g=mix(v*.995,.045,varnish);o.b=mix(v*1.03,.05,varnish)
   o.metal=clamp(varnish)
   o.h=.0010*skin+.0009*soft+.0045*varnish
   o.rough=mix(.80+.05*skin+.03*cloud,.17+.03*soft,clamp(varnish))
  },
  glsl:{head:face(ctx.mode),body:/* glsl */`
   // Spot gloss mirrors a long strip light that rolls over the lace as the card tilts.
   float gloss=texture2D(metalnessMap,vMetalnessMapUv).b;
   float along=dot(vCard,normalize(vec2(.86,-.50)))-1.1-uLook.x*3.2+uLook.y*1.6;
   float strip=exp(-along*along*1.5)+.55*exp(-pow(along+3.1,2.)*2.2);
#if FACE_ON_FRONT
   // Front: the light lies low across the lace, under the copy, and runs up behind the portal.
   float low=dot(vCard,vec2(.31,-.951))-2.45-uLook.x*.45+uLook.y*.30+.05*vCard.x*vCard.x*.5;
   strip=max(exp(-low*low*2.4),strip*smoothstep(1.7,3.4,vCard.x));
#endif
   // Whatever still spills toward the copy is flagged off gradually.
   float open=max(smoothstep(1.0,2.3,vCard.x),(1.-FACE_BACK)*smoothstep(-.9,-1.9,vCard.y));
   totalEmissiveRadiance+=gloss*vec3(1.,.95,.88)*(.006+.40*strip*strip*mix(.05,1.,open))*clamp(.75+.9*(normal.y-normal.x),.2,1.6);
   // The suede film scatters a faint bloom where the same light grazes it.
   totalEmissiveRadiance+=(1.-gloss)*vec3(.0085,.0080,.0085)*exp(-pow(along+1.4,2.)*.10);`}
 });s.surface.customProgramCacheKey=()=>'surface:soft-touch-black:'+ctx.mode;return s}
} satisfies MaterialAsset
