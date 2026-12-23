import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, hash, noise, smooth } from '../../kit/noise.ts'

const P=.060
/** Washed flax: fine irregular yarns that swell into slubs, melange threads, and one drawn-thread hemstitch. */
export default {
 kind:'material',id:'linen',title:'Linen',
 create:ctx=>surface(ctx,{
  id:'linen',ink:'#241d13',accent:'#6b4a1f',background:'#d3be9d',relief:.62,
  material:{sheen:.45,sheenColor:0xf5e8cf,sheenRoughness:.6,specularIntensity:.5},
  edge:{color:0xa99a7e,roughness:.95},
  paint(x,y,o){
   const wave=.030*fbm(x*.5,y*.7,2,1),wave2=.030*fbm(x*.7,y*.5,2,2)
   const X=(x+wave)/P,Y=(y+wave2)/P,i=Math.floor(X),j=Math.floor(Y),up=i+j&1?1:-1
   // Flax never spins even: every yarn has its own weight, colour and random long swellings.
   const slub=(n:number,l:number,s:number)=>{const a=noise(n*5.31,l*.055+n*.7,s);return .10*noise(n*3.7,l*.13,s+1)+.42*smooth(.40,.78,a)-.13*hash(n,s,3)}
   const sa=slub(i,Y,3),sb=slub(j,X,6),u=X-i-.5,v=Y-j-.5,qa=u/(.475+.12*Math.max(-.2,sa)),qb=v/(.475+.12*Math.max(-.2,sb))
   const za=Math.abs(qa)<1?Math.sqrt(1-qa*qa):-1,zb=Math.abs(qb)<1?Math.sqrt(1-qb*qb):-1
   let ha=za<0?-9:(.55+sa)*za+.42*up*Math.cos(v*Math.PI),hb=zb<0?-9:(.55+sb)*zb-.42*up*Math.cos(u*Math.PI)
   // Hemstitch: weft drawn out of a narrow ladder and the warp gathered into bundles.
   const hx=x-.125,lad=smooth(.060,.046,Math.abs(hx));let bar=0
   if(lad>0){const c=((y/.125)%1+1)%1-.5,pinch=.30-.12*(1-Math.min(1,Math.abs(hx)/.055)),q=c/pinch;bar=Math.abs(q)<1?Math.sqrt(1-q*q):0;ha=ha*(1-lad)-9*lad;hb=hb*(1-lad)+lad*(bar>0?.9*bar+.12*Math.sin(c*95):-9)}
   const warp=ha>hb,top=Math.max(ha,hb,-.8),n=warp?i:j,l=warp?Y:X,id=hash(n,warp?1:2,5),sl=warp?sa:sb
   const strand=noise(l*.32+n*9,(warp?u:v)*7+n*3,9),mel=noise(n*2.9,l*.05,11),tone=fbm(x*.35,y*.35,2,12)
   const lit=smooth(-.5,1.05,top),edge=lad>0?0:smooth(.03,.0,Math.abs(Math.abs(hx)-.078))
   const k=clamp(.58+.36*lit+.055*strand+.075*(id-.5)+.035*mel+.07*Math.max(0,sl)+.04*tone+.10*edge+.08*lad*bar-(lad>0&&top<-.5?.02:0)),warm=clamp(.5+.6*(id-.5)+.4*mel)
   o.r=(.862+.03*warm)*k;o.g=(.818+.005*warm)*k*(.965+.035*lit);o.b=(.738-.05*warm)*k*(.88+.12*lit)
   o.h=.0125*Math.max(top,-.75)+.0010*strand+.012*edge;o.rough=.88-.08*lit;o.ao=.74+.26*lit
  }
 })
} satisfies MaterialAsset
