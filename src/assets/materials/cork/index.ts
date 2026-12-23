import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { cells, clamp, fbm, hash, noise, ramp, rgb, smooth } from '../../kit/noise.ts'

const tones=['#a9743f','#bc8850','#c8965c','#d3a56c','#dfb680'].map(rgb),bark=rgb('#7a4a26')
/** Upper bound of the distance below without its noise: lets the whole text field skip the expensive part. */
const reach=(x:number,y:number)=>Math.max(.70-x,x-9.66,1.78-y,y-5.98,(2.48-x-y)*.7071+.12)
/** Distance outside the fine-milled field (negative inside), which holds both text blocks and the QR caption.
 * Noise only pushes the border outward, so no chip, pit or lenticel can land beside type. */
const field=(x:number,y:number)=>Math.max(.70-x-.30*clamp(.5+.8*noise(y*.8,3.3,41)),x-9.66,1.78-y-.95*clamp(.42+.75*noise(x*.42+1.7,.4,41))-.22*clamp(.5+.8*noise(x*1.5,y*1.5,42)),y-5.98,(2.48-x-y)*.7071+.12-.25*clamp(.5+.8*noise(x*.9,y*.9,43)))
/** Pressed agglomerated cork graded in one pour: large chips settle at the rim and base, fine granulate fills the field.
 * Granules are fused edge to edge, with lenticels, bark and closed-cell micro texture in the coarse part. */
export default {
 kind:'material',id:'cork',title:'Cork',
 create:ctx=>surface(ctx,{
  id:'cork',ink:'#1d0f04',accent:'#6f3d14',background:'#d19757',relief:.75,
  material:{sheen:.35,sheenColor:0xffdcae,sheenRoughness:.7},
  edge:{color:0xb98a58,roughness:.9},
  paint(x,y,o){
   const wx=x+.045*noise(x*4.5,y*4.5,1)+.018*noise(x*14,y*14,2),wy=y+.05*noise(x*4.5,y*4.5,3)+.018*noise(x*14,y*14,4)
   // Three granule sizes. Each one is kept or dropped whole, by where its own centre falls.
   let c:ReturnType<typeof cells>|undefined,scale=0,coarse=1
   if(reach(x,y)>-.6){
    const big=cells(wx*2.9,wy*3.3,6)
    if(big.id>.34&&field(big.cx/2.9,big.cy/3.3)>.16+.20*(big.id*7%1)){c=big;scale=3.1}
    else{const mid=cells(wx*7.4,wy*8.3,9);if(field(mid.cx/7.4,mid.cy/8.3)>.0+.22*(mid.id*7%1)){c=mid;scale=7.8}}
   }
   if(!c){c=cells(wx*10.5,wy*11.8,12);scale=11.1;coarse=0}
   const joint=coarse?smooth(.030*scale,0,c.edge)*(.45+.55*smooth(-.5,.5,noise(x*2.3,y*2.3,31))):smooth(.17,0,c.edge),dome=smooth(0,.5,c.edge)
   const dir=c.cx*12.9+c.cy*4.1,layer=noise((wx*Math.cos(dir)+wy*Math.sin(dir))*15,c.id*50,20),soft=fbm(x*3.2,y*3.2,2,21),closed=smooth(-.35,.45,noise(x*47,y*47,24))
   let m=0
   if(coarse){
    const speck=cells(x*3.3,y*7.5,27),lent=speck.id>.74&&field(speck.cx/3.3,speck.cy/7.5)>.14?smooth(.17,.07,speck.d1+.10*noise(x*20,y*20,28)):0
    m=clamp((c.id>.91?.25+.45*hash(Math.round(c.cx*9),Math.round(c.cy*9)):0)+.78*lent);o.h=-.012*lent
   }
   const t=coarse?.55+(c.id-.5)*.60+.20*layer+.26*soft-.20*closed:.50+(c.id-.5)*.40+.10*layer+.08*soft-.13*closed,k=ramp(tones,clamp(t)),d=1-(coarse?.19:.125)*joint
   o.r=(k[0]*(1-m)+bark[0]*m)*d;o.g=(k[1]*(1-m)+bark[1]*m)*d;o.b=(k[2]*(1-m)+bark[2]*m)*d
   o.h+=coarse?.006*dome-.006*joint-.0030*closed+.003*soft:.0028*dome-.0016*joint-.0018*closed;o.rough=.86-.06*dome;o.ao=1-.2*joint*(coarse?1:.4)-.3*m*.5
  }
 })
} satisfies MaterialAsset
