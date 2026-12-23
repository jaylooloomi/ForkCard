import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { cells, clamp, fbm, hash, mix, mixRGB, noise, rgb, smooth, type RGB } from '../../kit/noise.ts'

const feldspar=['#64646a','#5a5a60','#6b6764','#545459','#6e625e'].map(rgb),quartz=['#484a51','#3b3e44','#515359'].map(rgb),mica=['#131418','#1c1c20','#22201f'].map(rgb),pale=rgb('#a9a5a1')
const fine=['#3f4046','#46474d','#4c4c51','#525155','#565250'].map(rgb),fleck=rgb('#2f3035')
/** Upper bound of the distance below without its noise: lets the whole text field skip the expensive part. */
const reach=(x:number,y:number)=>Math.max(.70-x,x-9.66,1.78-y,y-5.98,(2.48-x-y)*.7071+.12)
/** Distance outside the fine-grained body (negative inside). It holds the front text, the back text and the QR caption;
 * noise only ever pushes the contact outward, so no crystal can grow into a line of type. */
const contact=(x:number,y:number)=>Math.max(.70-x-.30*clamp(.5+.8*noise(y*.8,3.3,33)),x-9.66,1.78-y-.95*clamp(.42+.75*noise(x*.42+1.7,.4,33))-.22*clamp(.5+.8*noise(x*1.5,y*1.5,34)),y-5.98,(2.48-x-y)*.7071+.12-.25*clamp(.5+.8*noise(x*.9,y*.9,35)))
/** Polished dark granite as quarried across a contact: a fine-grained aplite body against coarse porphyritic rock
 * with interlocking feldspar, smoky quartz and biotite books. Every crystal is whole; nothing fades. */
export default {
 kind:'material',id:'granite',title:'Granite',
 create:ctx=>surface(ctx,{
  id:'granite',ink:'#ffffff',accent:'#e3c3a4',background:'#504d4e',
  material:{clearcoat:.45,clearcoatRoughness:.06},
  edge:{color:0x4a4a50,roughness:.35,clearcoat:.4},
  paint(x,y,o){
   const wx=x+.030*noise(x*8,y*8,1)+.010*noise(x*27,y*27,2),wy=y+.030*noise(x*8,y*8,3)+.010*noise(x*27,y*27,4)
   const grain=noise(x*38,y*38,50),pick=(a:RGB[],v:number)=>a[Math.min(a.length-1,Math.floor(v*a.length))]!
   let c:RGB|undefined,rough=.2,h=0,seam=1
   if(reach(x,y)>-.45){
    // A crystal belongs to the coarse rock only if its own centre lies beyond the contact.
    const big=cells(wx*3.5,wy*3.1,5),small=cells(wx*8.5,wy*9.5,9),bs=contact(big.cx/3.5,big.cy/3.1),ss=contact(small.cx/8.5,small.cy/9.5)
    if(small.id<.23+.20*fbm(x*.9,y*.9,2,31)&&ss>.02+.14*(small.id*9%1)){
     // Biotite: stacked sheets, glinting where a cleavage plane meets the polish.
     const ang=small.cx*9.1,lam=Math.sin(((wx*Math.cos(ang)+wy*Math.sin(ang))*95));c=mixRGB(pick(mica,small.id*4%1),[.30,.29,.28],.16*smooth(.3,1,lam));rough=.34;h=-.0012
    }else if(bs>.10+.22*(big.id*7%1)){
     seam=1-.30*smooth(.10,0,big.edge)
     if(big.id>.42){
      // Feldspar: zoned crystal with perthite lamellae along its own axis.
      const ang=big.cx*7.7,p=(wx-big.cx/3.5)*Math.cos(ang)+(wy-big.cy/3.1)*Math.sin(ang),lam=noise(p*34,big.cy*9+((wy-big.cy/3.1)*3),60)
      const shade=.97+.10*clamp(p*5,-1,1)+.05*lam-.10*smooth(.45,.8,big.d1)+.05*smooth(.30,.26,big.d1);c=pick(feldspar,(big.id-.42)/.58);c=[c[0]*shade,c[1]*shade,c[2]*shade]
      if(hash(Math.round(big.cx*50),Math.round(big.cy*50),7)>.84)c=mixRGB(c,pale,.36)
     }else{const s=.92+.2*fbm(x*3,y*3,2,70);c=pick(quartz,big.id/.42);c=[c[0]*s,c[1]*s,c[2]*s];rough=.14}
    }else{
     // Medium crystals grade the contact, so the rock coarsens by grain size instead of along a line.
     const med=cells(wx*6.8,wy*6.1,17),ms=contact(med.cx/6.8,med.cy/6.1)
     if(ms>-.02+.30*(med.id*7%1)){const s=.96+.08*noise(wx*24,wy*9+med.cx*5,61);c=med.id>.4?pick(feldspar,(med.id-.4)/.6):pick(quartz,med.id/.4);c=[c[0]*s,c[1]*s,c[2]*s];seam=1-.26*smooth(.11,0,med.edge)}
    }
   }
   if(!c){
    // Aplite: the same minerals, sugar-grained. Tones stay close and no pale grain is allowed to sit beside type.
    const g=cells(wx*10.5,wy*9.6,14),turn=g.cx*7.7,p=(wx*10.5-g.cx)*Math.cos(turn)+(wy*9.6-g.cy)*Math.sin(turn),shade=1+.09*clamp(p*1.6,-1,1);c=pick(fine,g.id);c=[c[0]*shade,c[1]*shade,c[2]*shade];seam=1-.15*smooth(.13,0,g.edge)
    if(g.id*13%1<.15)c=mixRGB(c,fleck,.5)
   }
   const k=seam*(1+.035*grain);o.r=c[0]*k;o.g=c[1]*k;o.b=c[2]*k
   o.h=h;o.rough=mix(rough,.4,clamp(1.2*(1-seam)))
  }
 })
} satisfies MaterialAsset
