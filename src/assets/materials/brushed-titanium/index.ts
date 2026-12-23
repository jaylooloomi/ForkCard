import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, hash, noise, ramp, rgb, smooth } from '../../kit/noise.ts'

// Interference colours of a growing oxide film, coolest metal first.
const oxide=['#aba9a4','#bdab85','#b58c57','#94625a','#6d5480','#4a639a','#6095b0','#a3b7b8'].map(rgb)
const metal=rgb('#aba9a4')
/** Grade-5 plate: long directional brushing, stray handling scratches and two torch-tempered corners. */
export default {
 kind:'material',id:'brushed-titanium',title:'Brushed titanium',
 create:ctx=>surface(ctx,{
  id:'brushed-titanium',ink:'#14161a',accent:'#4b2f63',background:'#9b948b',relief:.55,
  edge:{color:0x8d8b88,metalness:1,roughness:.38},
  paint(x,y,o){
   const drift=.012*noise(x*.35,y*.8,31),yy=y+drift
   const fine=noise(x*.55,yy*58,3),mid=noise(x*.22+9,yy*23,5),broad=noise(x*.12,yy*5.5,8),dash=noise(x*2.6,yy*50,12)
   // Individual abrasive grains leave a groove that starts, bites and lifts off again.
   const row=Math.floor(yy*46),at=hash(row,1,4)*13-2,len=.6+hash(row,2,4)*3.4,along=(x-at)/len
   const cut=hash(row,3,4)>.62&&along>0&&along<1?Math.sin(along*Math.PI)*(1-Math.abs((yy*46-row)*2-1)):0
   const d1=Math.hypot(x*.62,(y+.25)*1.15),d2=Math.hypot((10-x)*.75,(6.45-y)*1.05)
   const wander=.24*fbm(x*.55,y*.8,3,41)+.05*fine+.05*mid
   const heat=Math.max(1-d1/2.35,1-d2/1.9)+wander*smooth(4.2,1.4,Math.min(d1,d2)),t=clamp(heat*1.02)
   const c=t>0?ramp(oxide,t):metal,l=1+.075*fine+.06*mid+.05*broad+.04*dash+.16*cut
   o.r=c[0]*l;o.g=c[1]*l;o.b=c[2]*l
   o.metal=1;o.rough=.36+.07*mid+.05*fine-.1*cut;o.h=.0016*fine+.0012*dash-.004*cut
  },
  glsl:{body:`
   // Horizontal grooves smear every softbox into a tall column that slides with the viewer.
   float px=vCard.x-uLook.x*1.7;
   float col=.62*exp(-pow((px+3.1)/1.05,2.))+.42*exp(-pow((px-.7)/.55,2.))+.5*exp(-pow((px-4.4)/.8,2.));
   float g=dot(diffuseColor.rgb,vec3(.333));
   diffuseColor.rgb*=.86+col*(.55+.9*g);`}
 })
} satisfies MaterialAsset
