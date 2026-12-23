import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { cells, clamp, fbm, fract, mix, mixRGB, noise, ramp, rgb, smooth } from '../../kit/noise.ts'

const fired=['#8a4a31','#ad6748','#c0805f','#cf9673','#dcae90'].map(rgb),lime=rgb('#ecd9c4'),soot=rgb('#7c3a24')
/** Air pits and grog may only break the surface below the copy or in the outer margins. */
const open=(x:number,y:number)=>y<1.62||x<.10||x>9.68
/** Unglazed garden terracotta: wheel-thrown finger rings, grog grit, lime bloom and a coggle-rolled border. */
export default {
 kind:'material',id:'terracotta',title:'Terracotta',
 create:ctx=>surface(ctx,{
  id:'terracotta',ink:'#2a0f07',accent:'#6e2412',background:'#d48a60',relief:.85,
  material:{metalness:0,specularIntensity:.35},edge:{color:0xb5633f,roughness:1},
  paint(x,y,o){
   // Finger rings: shallow, unevenly spaced, slightly climbing like a real spiral.
   const wy=y+.03*x+.05*noise(x*.35,y*.4,2),ph=wy*1.75+.5*noise(.3,wy*.55,5),wear=noise(x*.35,wy*.7,41),low=smooth(1.95,1.35,y),ring=Math.cos(ph*6.283)*(.6+.55*wear)*(1+.9*low),drag=noise(x*.8,wy*30,7)
   const cloud=fbm(x*.42,y*.6,3,9),grit=noise(x*36,y*36,12),pit=cells(x*4.5,y*4.5,3),pr=.06+.15*fract(pit.id*73),hole=pit.id>.90&&open(pit.cx/4.5,pit.cy/4.5)?smooth(pr,pr*.4,pit.d1+.05*noise(x*11,y*11,4)):0
   const g=cells(x*9+3,y*9,8),gs=.08+.24*fract(g.id*97),grog=g.id>.90&&open((g.cx-3)/9,g.cy/9)?smooth(gs,gs*.6,g.d1):0
   // Coggle wheel: leaf-and-dart rolled between two scored lines, uneven hand pressure.
   const top=y>3.1,by=top?(y-6.035)/.112:(y-.35)/.17,near=Math.abs(by)<1.62,press=near?.75+.25*noise(x*.7,top?1:5,15):0;let cut=0
   if(Math.abs(by)<1.5){
    const u=fract(x/.36+.02*noise(x*2,1,3))*2-1,leaf=smooth(.12,-.12,Math.abs(u)-.80*Math.sqrt(Math.max(0,1-by*by))),vein=smooth(.17,.05,Math.abs(u))
    cut=Math.max(leaf*(1-.75*vein)*smooth(1,.86,Math.abs(by)),smooth(.15,.05,Math.abs(Math.abs(by)-1.28)))*press
   }
   // Potter's comb: five teeth dragged in one wavy pass below the copy, clay pushed up beside each groove.
   let comb=0,burr=0;if(y>.72&&y<1.72){const v=(y-1.20-.17*Math.sin(x*5.6+.9*noise(x*.5,3,17))-.05*noise(x*.7,5,18))/.074+2,n=Math.max(0,Math.min(4,Math.round(v))),q=Math.abs(v-n),hand=.72+.28*noise(x*1.3,n*2.1,19);comb=smooth(.30,.10,q)*hand;burr=Math.exp(-Math.pow((q-.43)/.10,2))*hand}
   const band=near?smooth(1.62,1.45,Math.abs(by)):0,m=Math.min(x,10-x,y,6.25-y)
   const bloom=clamp(smooth(.05,.55,fbm(x*.8+2,y*.9,3,21))*(.35+.65*smooth(2.4,.2,m))*.62+.12*grit*smooth(2,0,m))
   let c=ramp(fired,clamp(.56+.34*cloud+.09*ring*(1-band)+.05*drag+.07*grit-.30*cut-.24*comb+.09*burr))
   c=mixRGB(c,lime,bloom*(1-.35*cut)*.75);if(grog)c=mixRGB(c,g.id>.98?soot:lime,grog*.45*fract(g.id*53))
   const d=1-.30*hole-.16*cut-.14*comb;o.r=c[0]*d;o.g=c[1]*d;o.b=c[2]*d
   o.h=.026*ring*(1-band)+.0022*drag+.0020*grit-.016*hole+.003*grog-.034*cut-.020*comb+.009*burr+.006*cloud
   o.rough=mix(.88,.98,bloom);o.ao=1-.55*cut-.4*comb-.4*hole
  }
 })
} satisfies MaterialAsset
