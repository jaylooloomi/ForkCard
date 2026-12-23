import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { cells, clamp, fbm, hash, noise, ramp, rgb, smooth } from '../../kit/noise.ts'

const tones=['#83603c','#a37d52','#bc986b','#cfb087','#e0c7a2'].map(rgb)
/** Quarter-sawn white oak: ring-porous straight grain crossed by silvery medullary ray flecks. */
export default {
 kind:'material',id:'oak',title:'Oak',
 create:ctx=>surface(ctx,{
  id:'oak',ink:'#2b1a0b',accent:'#734512',background:'#cfa675',relief:.9,
  material:{clearcoat:.12,clearcoatRoughness:.42,sheen:.2,sheenColor:0xffe8c4,sheenRoughness:.5},
  edge:{color:0xb58a55,roughness:.65},
  paint(x,y,o){
   const wy=y+.05*x+.30*noise(x*.13,y*.12,2)+.035*noise(x*.7,y*.9,3)
   const R=wy/.235+.8*noise(wy*.8,.3,5),n=Math.floor(R),f=R-n,ring=hash(n,1,6)
   // Ring-porous: a crowded band of open vessels at the start of every year, dense wood after it.
   const early=smooth(.46,.10,f)*smooth(0,.05,f)*(.5+.6*ring)
   const p=cells(x*2.5+n*3.1,wy*52,9),pore=smooth(.36,.10,p.d1)*(p.id>.72-.66*early?1:0)*(.25+.75*early)
   const fibre=1.2*noise(x*1.1,wy*66,11),streak=fbm(x*.2,wy*3.4,3,14)
   // Medullary rays surface as tapered ribbons that lean across the grain, thickest in drifting patches.
   const lean=.34*noise(x*.35,y*.5,20),u=(x-(wy)*(.62+lean)),vv=wy*1+.1*x
   const patch=smooth(-.42,.42,noise(x*.33+4,y*.42,21)),ray=noise(u*8.2+.7*noise(vv*2.6,u*1.3,23),vv*1.7+u*.35,22)+.16*noise(x*3,wy*34,24)
   const fleck=smooth(.30,.66,ray+.18*patch-.06)*patch*(.55+.45*noise(vv*3,u*2,25)),rim=smooth(.14,.34,ray+.18*patch-.06)*patch*(1-fleck)
   const t=clamp(.60-.20*early+.10*(ring-.5)+.16*streak+.075*fibre*(1-.8*fleck)+.30*fleck-.06*rim),c=ramp(tones,t),q=1-.46*pore*(1-.6*fleck)
   o.r=c[0]*q;o.g=c[1]*q;o.b=c[2]*q
   o.h=.0010*fibre-.0055*pore*(1-fleck)+.0016*fleck;o.rough=clamp(.56-.24*fleck+.2*pore+.04*fibre);o.ao=1-.35*pore*(1-fleck)
  }
 })
} satisfies MaterialAsset
