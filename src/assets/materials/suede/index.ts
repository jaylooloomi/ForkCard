import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, noise, ramp, random, rgb, smooth } from '../../kit/noise.ts'

const tones=['#412c27','#573d36','#6f5047','#87655a','#9c7b6c'].map(rgb)
/** Where the nap was last brushed: strokes of a fingertip, each laying the pile over in its own direction. */
type Stroke={x:number;y:number;c:number;s:number;l:number;w:number;b:number;t:number}
const strokes:Stroke[]=[]
{const r=random(77);for(let i=0;i<17;i++){const a=[-.42,.30,-.16,.62,-.70][i%5]!+.3*(r()-.5);strokes.push({x:r()*10,y:(i*2.65+r())%6.25,c:Math.cos(a),s:Math.sin(a),l:1.2+1.6*r(),w:.24+.26*r(),b:(r()-.5)*.55,t:i%2?1:-1})}}
/** Taupe suede: split-hide nap that turns light or dark with its lie, finger strokes, velvety rim light, no gloss. */
export default {
 kind:'material',id:'suede',title:'Suede',
 create:ctx=>surface(ctx,{
  id:'suede',ink:'#fff6e8',accent:'#ecc99a',background:'#6f4534',relief:.8,
  material:{sheen:1,sheenColor:0xa88c78,sheenRoughness:.55,specularIntensity:.25},
  edge:{color:0x4a392f,roughness:1},
  paint(x,y,o){
   let lie=.55*fbm(x*.42,y*.55,3,3),mark=0
   for(const k of strokes){const dx=x-k.x,dy=y-k.y,u=dx*k.c+dy*k.s,v=dy*k.c-dx*k.s-k.b*u*u;if(Math.abs(u)>k.l||Math.abs(v)>k.w)continue
    const e=v/k.w,body=smooth(1,.62,Math.abs(e)+.12*noise(x*2.2,y*2.2,30))*smooth(k.l,k.l*.15,Math.abs(u));lie=lie*(1-.8*body)+k.t*(.27+.16*e)*body;mark+=smooth(.70,.86,Math.abs(e))*smooth(1,.9,Math.abs(e))*body}
   const w=.05*noise(x*4,y*4,8),n1=noise((x*.94+y*.34)*13,(y*.94-x*.34+w)*36,9)+.7*noise((x*.90+y*.44)*30,(y*.90-x*.44)*66,10),n2=noise((x*.80-y*.60)*13,(y*.80+x*.60+w)*36,11)+.7*noise((x*.87-y*.50)*30,(y*.87+x*.50)*66,13)
   // Two families of hair directions; the lie of the pile decides which one shows.
   const side=smooth(-.3,.3,lie),nap=n1*side+n2*(1-side),clump=fbm(x*7.5,y*7.5,3,12),pit=smooth(.25,.8,noise(x*23+3*noise(x*5,y*5,15),y*23+3*noise(x*5,y*5,16),14))*smooth(-.1,.5,noise(x*4,y*4,17))
   const t=clamp(.47+.44*lie+.12*nap+.20*clump-.10*pit-.08*mark),c=ramp(tones,t)
   o.r=c[0];o.g=c[1];o.b=c[2];o.h=.0024*nap+.0065*clump-.004*pit-.004*mark;o.rough=.96;o.ao=1-.2*pit
  }
 })
} satisfies MaterialAsset
