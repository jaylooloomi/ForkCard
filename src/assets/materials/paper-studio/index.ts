import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, mix, noise, random, rgb, smooth, TAU } from '../../kit/noise.ts'

type Rect=readonly [x0:number,y0:number,x1:number,y1:number]
/** Signed distance to a rounded rectangle, negative inside. */
const plate=(x:number,y:number,[x0,y0,x1,y1]:Rect,r:number)=>{
 const qx=Math.abs(x-(x0+x1)/2)-(x1-x0)/2+r,qy=Math.abs(y-(y0+y1)/2)-(y1-y0)/2+r
 return Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-r
}
const FS=115.2,FW=1152,FH=720
/** Rag fibres are drawn once into a grid: short, curled strands of varying length, some catching light, some shade. */
function fibres(){
 const rag=new Float32Array(FW*FH),hue=new Float32Array(FW*FH),next=random(4207)
 for(let n=0;n<620;n++){
  let x=next()*FW,y=next()*FH,a=next()*TAU;const len=24+next()*next()*130,curl=(next()-.5)*.05,w=.8+next()*.9,tone=next()-.4,peak=.45+.55*next()
  for(let s=0;s<len;s++){
   a+=curl+(next()-.5)*.06;x+=Math.cos(a);y+=Math.sin(a);const fade=peak*Math.min(1,s/9,(len-s)/9)
   for(let j=-2;j<3;j++)for(let i=-2;i<3;i++){const px=Math.floor(x)+i,py=Math.floor(y)+j;if(px<0||py<0||px>=FW||py>=FH)continue
    const v=fade*(1-smooth(w*.4,w+.6,Math.hypot(px+.5-x,py+.5-y))),k=py*FW+px;if(v>rag[k]!){rag[k]=v;hue[k]=tone}}
  }
 }
 return{rag,hue}
}
const stock=rgb('#f1f3f0'),shade=rgb('#dcdad3'),foil=rgb('#b5834a')
// One plate for both faces: it hugs the card edge, so no line can ever meet copy, QR code or portal.
const panel:Rect=[.15,.15,9.85,6.10]
/** 600 gsm cotton rag: felt-marked tooth, long rag fibres, a pillowed blind plate step at the rim and gilt edges. */
export default {
 kind:'material',id:'paper-studio',title:'Cotton letterpress',
 create:ctx=>{
  const {rag,hue}=fibres()
  return surface(ctx,{
   id:'paper-studio',ink:'#2c241d',accent:'#96602c',background:'#f0eadf',relief:1.0,
   material:{sheen:.35,sheenRoughness:.7,sheenColor:0xffffff},
   edge:{color:0xc08a50,metalness:1,roughness:.34},
   paint(x,y,o){
    const d=plate(x,y,panel,.14),press=1-smooth(-.045,.03,d),e=Math.min(x,10-x,y,6.25-y)
    const formation=fbm(x*.9,y*.9,3,3),felt=fbm(x*7,y*7,2,17),tooth=noise(x*26,y*26,23)+.6*noise(x*47+3,y*47,29)
    const k=Math.min(FH-1,Math.floor(y*FS))*FW+Math.min(FW-1,Math.floor(x*FS)),fibre=rag[k]!,tone=hue[k]!
    const rough=mix(1,.66,press)
    o.h=-.042*press+rough*(.0085*felt+.0034*tooth)+.0042*fibre*(.45+.55*rough)+.0035*formation*rough
    // Fibres are displaced into a soft lip just outside the bite of the plate.
    o.h+=.006*Math.exp(-(((d-.06)/.035)**2))
    const wall=smooth(-.06,-.01,d)*(1-smooth(-.01,.04,d)),t=clamp(.34-.30*formation-.10*felt-.05*tooth+.35*wall)
    // Leaf laid on the cut edge turns a hair on to the face.
    const gilt=1-smooth(.014,.026,e+.0015*tooth+.002*felt),q=1+.012*press-.045*fibre*(tone>0?1:-.6)
    o.r=mix(mix(stock[0],shade[0],t)*q,foil[0],gilt);o.g=mix(mix(stock[1],shade[1],t)*q,foil[1],gilt);o.b=mix(mix(stock[2],shade[2],t)*q,foil[2],gilt)
    o.rough=mix(mix(.94,.84,press),.42,gilt);o.metal=.8*gilt;o.ao=1-.22*wall-.05*clamp(-felt)*rough
   }
  })
 }
} satisfies MaterialAsset
