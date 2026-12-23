import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { cells, clamp, fbm, hash, noise, smooth } from '../../kit/noise.ts'

const P=.118
/** Heavy cotton duck stretched like an artist's canvas: round plied yarns over and under, bowed toward the tacks at the rim. */
export default {
 kind:'material',id:'canvas',title:'Canvas',
 create:ctx=>surface(ctx,{
  id:'canvas',ink:'#2b2319',accent:'#8a5a24',background:'#e7d5b3',relief:.62,
  material:{sheen:.3,sheenColor:0xfff2d8,sheenRoughness:.8,specularIntensity:.4},
  edge:{color:0xc9bb9f,roughness:.95},
  paint(x,y,o){
   // Tension scallops: between two tacks the cloth relaxes, so threads curve near every edge.
   const ex=Math.min(x,10-x),ey=Math.min(y,6.25-y),sx=.075*Math.exp(-ex*1.5)*Math.cos(y*4.02)*(x<5?1:-1),sy=.075*Math.exp(-ey*1.5)*Math.cos(x*3.77)*(y<3?1:-1)
   const X=(x+sx+.012*noise(x*.8,y*.8,1))/P,Y=(y+sy+.012*noise(x*.8,y*.8,2))/P
   const i=Math.floor(X),j=Math.floor(Y),u=X-i-.5,v=Y-j-.5,up=i+j&1?1:-1
   const slubA=noise(i*7.3,Y*.11,3),slubB=noise(X*.11,j*7.3,4),wa=.47+.04*slubA,wb=.47+.04*slubB
   const qa=u/wa,qb=v/wb,za=Math.abs(qa)<1?Math.sqrt(1-qa*qa):-1,zb=Math.abs(qb)<1?Math.sqrt(1-qb*qb):-1
   const ha=za<0?-9:(.62*za+.42*up*Math.cos(v*Math.PI)),hb=zb<0?-9:(.62*zb-.42*up*Math.cos(u*Math.PI))
   const warp=ha>hb,top=Math.max(ha,hb,-.8),q=warp?qa:qb,l=warp?Y:X,id=hash(warp?i:j,warp?1:2,5)
   const ply=Math.sin((l*1.0+q*.42)*Math.PI*2*1.5),fuzz=noise(x*34,y*34,8),tone=fbm(x*.5,y*.5,2,12)
   const s=cells(x*2.3,y*2.3,14),seed=s.id>.80?smooth(.055,.02,s.d1+.02*noise(x*25,y*25,15)):0
   const lit=smooth(-.5,1.08,top),k=clamp(.60+.40*lit+.035*ply*lit+.02*fuzz+.03*(id-.5)*2+.035*tone+(warp?.015:-.01)+.03*(warp?slubA:slubB))
   o.r=.915*k*(1-.45*seed);o.g=.872*k*(.955+.045*lit)*(1-.55*seed);o.b=.768*k*(.86+.14*lit)*(1-.65*seed)
   o.h=.027*Math.max(top,-.4)+.0016*ply*lit+.0012*fuzz;o.rough=.93;o.ao=.7+.3*lit
  }
 })
} satisfies MaterialAsset
