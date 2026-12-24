import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, noise } from '../../kit/noise.ts'

/** The blind mark: columns of small squares that grow along the hairline they stand on. */
const front=/* glsl */`
 float die(vec2 p){
  vec2 q=p-vec2(-1.02,-2.33),c=clamp(floor(q/.195),vec2(0.),vec2(8.,2.));
  return min(pad(q-(c+.5)*.195,vec2(.020+.0062*c.x),.012),pad(p-vec2(-1.70,-2.47),vec2(2.43,.0095),.0095));
 }`
/** The back is full to the brim: there only the margin beside the code is free. */
const back=/* glsl */`
 float die(vec2 p){vec2 q=p-vec2(4.755,2.635);float c=clamp(floor(-q.y/.195+.5),0.,4.);return pad(q+vec2(0.,c*.195),vec2(.0696-.0070*c),.012);}`
const head=(die:string)=>/* glsl */`
 float pad(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
 ${die}
 // Depth of the die, with walls never finer than the pixel that has to show them.
 float bite(vec2 p,float w){return smoothstep(w,-w,die(p));}`
/** Calendered bright-white board, three sheets glued around a cobalt core that shows only where the card is cut. */
export default {
 kind:'material',id:'smooth-white',title:'Smooth white',
 create:ctx=>{const s=surface(ctx,{
  id:'smooth-white',ink:'#15181e',accent:'#1c49bf',background:'#eef1f4',relief:1,
  material:{metalness:0,ior:1.48,specularIntensity:.7,sheen:.22,sheenRoughness:.5,sheenColor:0xffffff},
  edge:{color:0x163da6,roughness:.55},
  paint(x,y,o){
   // Formation: the fibres flocked a little before the wire drained them. Calendering closes the rest.
   const flock=fbm(x*2.6,y*3.0,3,11),fine=noise(x*15,y*13,5),skin=noise(x*47,y*47,9),t=.0065*flock+.0030*fine+.0022*skin
   o.r=.940+t;o.g=.968+t;o.b=.990+t*.7
   o.h=.0010*flock+.00022*fine+.00016*skin;o.rough=clamp(.50-.05*flock+.02*fine);o.metal=0
  },
  glsl:{head:head(ctx.mode==='front'?front:back),body:/* glsl */`
   vec2 p=vCard;float px=fwidth(p.x),w=max(.0065,px*.7);
   vec2 e2=vec2(4.98,3.105)-abs(p);float e=min(e2.x,e2.y);vec2 out2=e2.x<e2.y?vec2(sign(p.x),0.):vec2(0.,sign(p.y));
   // One large window far away: a silk sheen that falls off across the sheet.
   float s=dot(p,vec2(.80,-.60))+uLook.x*1.5-uLook.y*.7;
   float sheen=.75*exp(-pow((s+3.1)/1.7,2.))+1.2*smoothstep(.0,1.3,s)*smoothstep(3.5,1.9,s);
   diffuseColor.rgb*=mix(vec3(.98,.995,1.01),vec3(.82,.848,.885),smoothstep(-2.8,5.2,s))+.24*sheen;
   // The die: light comes from the upper left, so the near wall drops its shadow on to the floor.
   float h=bite(p,w),k=.020+px*.6;
   vec2 g=vec2(bite(p+vec2(w,0.),w)-bite(p-vec2(w,0.),w),bite(p+vec2(0.,w),w)-bite(p-vec2(0.,w),w));
   float lit=dot(g,normalize(vec2(.6,-.8))),shade=h*(1.-bite(p+vec2(-.6,.8)*k,w));
   diffuseColor.rgb*=1.-vec3(.085,.075,.060)*h-vec3(.42,.39,.34)*shade-.16*max(-lit,0.);
   totalEmissiveRadiance+=vec3(.22,.225,.23)*max(lit,0.);
   // The cut: a rolled white shoulder, a hair of shadow, then the cobalt core.
   float roll=smoothstep(.110,.044,e),core=1.-smoothstep(.040-px*.6,.040+px*.6,e),side=dot(out2,vec2(-.6,.8));
   diffuseColor.rgb*=1.+roll*(side>0.?.06:-.12*abs(side));
   normal=normalize(normal+vec3(out2*roll*.10,0.));
   vec3 cobalt=mix(vec3(.008,.040,.30),vec3(.015,.080,.51),.5+.5*side)*(1.+.5*sheen);
   diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.22*smoothstep(.030,.0,abs(e-.042))),cobalt,core);
   roughnessFactor=mix(roughnessFactor,.42,core);`}
 });s.surface.customProgramCacheKey=()=>'surface:smooth-white:'+ctx.mode;return s}
} satisfies MaterialAsset
