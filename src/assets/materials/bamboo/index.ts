import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { cells, clamp, fbm, hash, mix, noise, ramp, rgb, smooth } from '../../kit/noise.ts'

const tones=['#a97d45','#c49b61','#d5b27b','#e4c995'].map(rgb),H=.781
/** Edge-laminated bamboo: narrow culm strips with staggered growth nodes and dense vascular bundles. */
export default {
 kind:'material',id:'bamboo',title:'Bamboo',
 create:ctx=>surface(ctx,{
  id:'bamboo',ink:'#2f1c0a',accent:'#7a4a14',background:'#ddb073',relief:.8,
  material:{clearcoat:.35,clearcoatRoughness:.24,sheen:.15,sheenColor:0xffe6b0,sheenRoughness:.4},
  edge:{color:0xc99a58,roughness:.55},
  paint(x,y,o){
   const s=Math.floor(y/H),v=y/H-s,seed=hash(s,4,1),tilt=(seed-.5)*.02*x
   // Each strip comes from another culm, so its nodes land elsewhere.
   const span=3.5+1.3*hash(s,2,8),at=(x+span*((s*.618+.21)%1))/span,k=Math.round(at),bow=.045*Math.cos((v-.5)*3)+.018*noise(v*3+s*7,k*3,9)
   const d=(at-k)*span+bow+(hash(s,k,5)-.5)*.9,a=Math.abs(d)
   // Fibres pinch and swirl as they cross the diaphragm.
   const yy=y+tilt+.028*Math.exp(-a*5)*Math.sin((v-.4)*8+k)*Math.sign(d)
   const fibre=noise(x*.55+s*9,yy*30,11),fine=noise(x*1.6+s*5,yy*85,12),long=fbm(x*.18+s*3,yy*4,2,13)
   const p=cells(x*1.15+s*3.7,yy*40,15),bundle=smooth(.36,.10,p.d1)*(.35+.65*p.id)*smooth(-.4,.5,fibre+(v-.3))
   const scar=Math.exp(-((d/.014)**2)),lip=Math.exp(-(((d-.05)/.034)**2)),blush=Math.exp(-a*3.2)*(d<0?1:.45)
   const seam=Math.min(v,1-v)*H,joint=smooth(.016,.002,seam)
   const t=clamp(.60+(seed-.5)*.46+.15*fibre+.10*fine+.14*long-.30*bundle-.16*blush+.16*lip),c=ramp(tones,t),q=1-.42*scar*(.7+.5*fine)-.40*joint
   o.r=c[0]*q;o.g=c[1]*q*(1-.03*blush);o.b=c[2]*q*(1-.08*blush)
   o.h=.0010*fine+.014*lip-.010*scar-.012*joint-.0014*bundle;o.rough=clamp(mix(.40,.55,bundle)+.05*fibre+.15*(scar+joint));o.ao=1-.35*joint
  }
 })
} satisfies MaterialAsset
