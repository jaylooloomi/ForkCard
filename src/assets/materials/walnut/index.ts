import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { cells, clamp, fbm, hash, mix, noise, ramp, rgb, smooth } from '../../kit/noise.ts'

const tones=['#2a1b14','#40291d','#56392a','#694836','#7d5943'].map(rgb)
/** Flat-sawn black walnut: a plane cut through tapering growth cones, so the centre opens into cathedral
 * arches and the sides close to straight grain. Diffuse pores, chatoyant figure, hand-rubbed oil. */
export default {
 kind:'material',id:'walnut',title:'Walnut',
 create:ctx=>surface(ctx,{
  id:'walnut',ink:'#fff1dc',accent:'#e2b47c',background:'#603d28',relief:.6,
  material:{sheen:.2,sheenRoughness:.45,sheenColor:0xc98a55,specularIntensity:.85},
  edge:{color:0x452716,roughness:.5},
  paint(x,y,o){
   const drift=.55*noise(x*.16,2.7,2)+.10*noise(x*.6,y*.4,3),wy=y-3.35-drift
   const wob=.15*fbm(x*.42,y*.75,3,5)+.03*noise(x*1.7,wy*3.2,8)
   const R=(Math.sqrt(wy*wy+1.5)+.15*x+wob)/.255
   const wide=R+.9*noise(R*.31,.5,12),n=Math.floor(wide),f=wide-n,seed=hash(n,3,7)
   // Early wood is pale and open, late wood darkens gradually, then the ring ends on a crisp line.
   const late=Math.pow(smooth(.12,.97,f),1.6)*(1-smooth(.975,1,f))*(.25+.75*seed),zone=noise(R*.23,x*.06,14)
   const along=x*.9+wy*.12,fibre=noise(along*1.4,wy*58,11),streak=fbm(x*.22,wy*7+wob*4,3,14)
   const curl=noise(x*1.9+wy*.9,y*.42,21)*smooth(-.2,.6,noise(x*.3,y*.3,23))
   const p=cells(x*3.1,wy*46+wob*30,9),pore=(1-smooth(.05,.30,p.d1))*(p.id>.38?1:0)*(.45+.55*smooth(.6,.1,f))
   const t=clamp(.62-.36*late+.20*zone+.20*streak+.075*fibre*1.25+.10*curl),c=ramp(tones,t),d=1-.50*pore
   o.r=c[0]*d;o.g=c[1]*d;o.b=c[2]*d
   o.h=.0010*fibre-.0045*pore;o.rough=clamp(.40+.10*late+.05*fibre+.22*pore-.10*curl);o.ao=1-.3*pore
  }
 })
} satisfies MaterialAsset
