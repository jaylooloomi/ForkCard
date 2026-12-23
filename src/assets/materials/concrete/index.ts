import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { cells, clamp, fbm, fract, noise, ramp, rgb, smooth } from '../../kit/noise.ts'

const cement=['#716f6b','#918f8a','#a9a7a1','#bdbbb4','#cfcdc6'].map(rgb)
/** Formwork is laid out around the copy: the shutter joint and its row of tie holes sit below it. */
const JOINT=1.50,ties=[[1.15,.64],[3.35,.64],[5.65,.64],[.40,5.90]] as const
/** Where a void may open: under the joint, or in the outer margins. Beside line starts only pinholes, or a void would read as a bullet. */
const open=(x:number,y:number,left=.40)=>y<1.62||x<left||x>9.68||y>5.96
/** Fair-faced architectural concrete: formwork joint, tie-rod cones, bugholes, laitance clouds and one hairline crack. */
export default {
 kind:'material',id:'concrete',title:'Concrete',
 create:ctx=>surface(ctx,{
  id:'concrete',ink:'#1d1c1a',accent:'#8a3b12',background:'#b7b0a5',relief:.9,
  material:{metalness:0,specularIntensity:.45},edge:{color:0x8f8d88,roughness:.95},
  paint(x,y,o){
   // Two lifts meet at a horizontal shutter joint: a leaked fin, tonal shift and slight step; one board edge below it.
   const jy=y-JOINT-.010*noise(x*3,1,2),side=jy<0?1:0,vy=x-4.50-.008*noise(y*3,7,2),joint=Math.max(smooth(.030,.010,Math.abs(jy)),side?.8*smooth(.024,.008,Math.abs(vy)):0),near=side?Math.min(-jy,Math.abs(vy)):9,leak=near<.9?Math.exp(-near*7)*(.5+.5*noise(x*2.3,y*2.3,5)):0
   const cloud=fbm(x*.42+side*9,y*.5,4,7),tide=noise(x*.9,y*3.2+.8*cloud,12),sand=noise(x*42,y*42,15),fines=noise(x*19,y*19,17)
   const streak=y>1.5?Math.max(0,noise(x*3.4,y*.22,19))*smooth(1.5,6.2,y):0
   // Bugholes: air trapped against the form, many pinholes, very few large voids.
   const b=cells(x*6.3,y*6.3,25),c=cells(x*16,y*16,27),hit=b.id>.92&&open(b.cx/6.3,b.cy/6.3,.10),rb=.09+.38*Math.pow(fract(b.id*613),4)
   const vb=hit?smooth(rb,rb*.62,b.d1+.10*noise(x*9,y*9,28)):0,vc=c.id>.94&&open(c.cx/16,c.cy/16)?smooth(.26,.12,c.d1):0,hole=Math.max(vb,vc*.7)
   const stone=cloud>-.1&&b.id<.11?smooth(.30,.18,b.d1+.05*noise(x*20,y*20,2))*smooth(0,.5,cloud+.1):0
   let cone=0,ring=0;if(y<1||y>5.5&&x<.8)for(const t of ties){const d=Math.hypot(x-t[0],y-t[1]);cone=Math.max(cone,smooth(.165,.128,d)*(.55+.45*smooth(.135,.02,d)));ring=Math.max(ring,Math.exp(-Math.pow((d-.19)/.032,2)))}
   const cp=!side||x<1.2||x>3.2?9:x-2.05-.55*noise(y*.55,2,37)-.10*fbm(y*2.6,4,3,38),crack=smooth(.016,.003,Math.abs(cp))*smooth(1.75,.5,y+.2*noise(x,y,1))
   const t=clamp(.54+.42*cloud+.09*tide+.045*sand+.05*fines-.16*streak-.10*leak-.09*side+.10*ring+.10*stone*side),k=ramp(cement,t),d=(1-.46*hole)*(1-.66*cone)*(1-.55*joint)*(1-.55*crack)
   o.r=k[0]*d;o.g=k[1]*d;o.b=k[2]*d
   o.h=.0026*sand+.003*fines+.008*cloud-.040*Math.max(vb*(.5+rb),vc*.35)-.085*cone-.022*joint-.010*side-.012*crack+.006*ring
   o.rough=.90-.12*smooth(-.2,.5,cloud)+.08*hole;o.ao=1-.6*Math.max(hole,cone)
  }
 })
} satisfies MaterialAsset
