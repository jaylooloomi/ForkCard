import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, mix, noise, ramp, rgb, smooth } from '../../kit/noise.ts'

const strata=['#843b28','#ad664c','#cc997c','#e0c29f','#efe2cc'].map(rgb)
/** Dune sets, youngest first. Each erosion surface (y at x=0, slope) cuts whatever lies beneath it, so beds end in wedges.
 * dir = way the dune advanced, reach = length of a foreset, tone = mineral colour, amp = layering contrast. */
const sets=[
 {y:5.12,m:-.215,dir:1,reach:1.9,tone:.75,amp:1},
 {y:2.72,m:.165,dir:-1,reach:1.35,tone:.635,amp:1},
 {y:1.70,m:-.060,dir:1,reach:1.7,tone:.80,amp:.9},
 {y:.96,m:.045,dir:-1,reach:.55,tone:.27,amp:.8},
 {y:.60,m:.012,dir:1,reach:.6,tone:.78,amp:1.1},
 {y:-9,m:0,dir:-1,reach:4,tone:.46,amp:1}
]
const STEP=64
/** Contacts depend on x only: tabulated once, planar at large scale and broken at small scale. */
const contact=sets.map((s,k)=>Float32Array.from({length:10*STEP+3},(_,i)=>{const x=i/STEP;return s.y+s.m*x+(k<2?.17:.07)*noise(x*.42,k*3.7,2)+(k>1?.050*noise(x*2.1,k*5.1,4)+.030*noise(x*6.3,k*2.9,6):.010*noise(x*2.6,k*5.1,4))}))
const at=(k:number,x:number)=>{const u=x*STEP,i=Math.floor(u),c=contact[k]!;return c[i]!+(c[i+1]!-c[i]!)*(u-i)}
/** Canyon wall: cross-bedded dune sets meeting at angled contacts, an iron-red band, and eroded shelves
 * that throw shadow low on the card. Quartz grains flash in the shader as the light moves. */
export default {
 kind:'material',id:'sandstone',title:'Sandstone',
 create:ctx=>surface(ctx,{
  id:'sandstone',ink:'#2f1409',accent:'#87341a',background:'#eabf99',relief:1,
  material:{metalness:0,specularIntensity:.3},edge:{color:0xc68f5e,roughness:1},
  paint(x,y,o){
   let k=0,above=9;for(;k<sets.length-1;k++){const c=at(k,x);if(y>c)break;if(c<above)above=c}
   const s=sets[k]!,h=y-(k<5?at(k,x):-.6),under=above-y,bold=smooth(1.90,1.50,y)
   // Tangential foresets: flat toes on the lower contact, steepening until the next surface cuts them off.
   const f0=s.dir*x-s.reach*Math.log(1+h/.20),wob=.05*noise(x*1.7,y*1.7,11),p=(f0+wob)*4.1+.7*noise(f0*1.1,k*2.3,7),i=Math.floor(p),e=p-i
   const layer=noise(i*1.37+k*9.1,.5,14),hair=noise(p*3.1,k*4.3,16),toe=smooth(.02,.34,h),ledge=smooth(0,.7,e)*(1-smooth(.84,1,e))
   // Desert varnish runs straight down the wall, across every bed.
   const varnish=Math.max(0,noise(x*1.5+.25*noise(x,y*.6,3),y*.16,19)),stain=fbm(x*.42+4,y*.5,3,21)
   const grain=noise(x*46,y*46,24),coarse=noise(x*23,y*23,26),rough=noise(x*9,y*9,28)
   // Shelves: the bed above overhangs in places; its lip is chewed and its shadow has a real edge.
   const over=under<.6?bold*smooth(-.22,.18,noise(x*.62,k*7.7,31)):0,deep=.075+.05*noise(x*3.3,k,33)
   const shade=over?over*clamp(.62*smooth(deep*1.25,deep*.7,under)+.38*Math.exp(-under/.14)):0
   const hang=h<.2&&k>1&&k<5?bold*smooth(-.22,.18,noise(x*.62,(k+1)*7.7,31)):0,lip=hang*Math.exp(-h/.030),crest=hang*Math.exp(-Math.pow((h-.075)/.045,2))
   const seam=k>0?Math.exp(-under/.022)*(.07+.08*bold):0
   const t=clamp(s.tone+toe*s.amp*((.115+.155*bold)*layer+(.05+.07*bold)*hair+(.02+.05*bold)*(ledge-.5))+(.085+.035*bold)*grain+.075*coarse+.03*bold*rough-.17*varnish-.09*stain-seam+.13*crest)
   const c=ramp(strata,t),d=(1-.74*shade)*(1-.30*lip)
   o.r=c[0]*d;o.g=c[1]*d*(1-.05*shade);o.b=c[2]*d*(1-.02*shade)
   o.h=.007*grain+(.007+.004*bold)*coarse+(.004+.016*bold)*rough+toe*(.004+.030*bold)*ledge*(.6+.5*layer)-.085*lip+.022*crest-.05*shade
   o.rough=.96;o.ao=1-.75*shade-.3*lip;o.metal=(.30+.70*bold)*(1-shade)
  },
  glsl:{head:/* glsl */`
   vec4 qH(vec2 p){vec4 q=fract(vec4(p.xyxy)*vec4(.1031,.1030,.0973,.1099));q+=dot(q,q.wzxy+33.33);return fract((q.xxyz+q.yzzw)*q.zywx);}`,
  body:/* glsl */`
   // Quartz grains: each has one polished facet, so only a few fire at any tilt.
   float lit=texture2D(metalnessMap,vMetalnessMapUv).b;vec3 h=normalize(vec3(-.20+uLook.x*.6+.08*sin(uTime*.4),.28+uLook.y*.6+.07*cos(uTime*.33),1.));vec3 glint=vec3(0.);
   for(int i=0;i<2;i++){float size=i==0?.038:.061;vec2 q=mat2(.88,.475,-.475,.88)*vCard/size+float(i)*17.3,c=floor(q),f=fract(q)-.5;vec4 r=qH(c+float(i)*41.);
    float px=fwidth(q.x),dotR=.20+.14*r.w,m=smoothstep(dotR+px*.5,dotR-px*.5,length(f-(r.xy-.5)*.4))*min(1.,.55/max(px,.001));
    float on=pow(max(0.,dot(normalize(vec3((qH(c+91.).xy-.5)*1.1,1.)),h)),60.);glint+=mix(vec3(1.,.90,.74),vec3(1.),r.z)*m*on*step(r.z,.55);}
   totalEmissiveRadiance+=glint*lit*.62;`}
 })
} satisfies MaterialAsset
