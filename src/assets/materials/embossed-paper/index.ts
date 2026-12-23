import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { TAU, clamp, fbm, noise, random, smooth } from '../../kit/noise.ts'

type Flower={x:number;y:number;r:number;n:number;a:number}
const flowers:Flower[]=[{x:.75,y:.55,r:1.75,n:13,a:.2},{x:3.55,y:-.05,r:1.15,n:11,a:.6},{x:9.35,y:5.75,r:1.75,n:13,a:.5},{x:6.55,y:6.35,r:1.10,n:11,a:.1},{x:5.75,y:.05,r:.72,n:9,a:.3}]
type Leaf={x:number;y:number;c:number;s:number;l:number;w:number;b:number}
const leaves:Leaf[]=[]
{const r=random(59);for(const f of flowers)for(let i=0;i<9;i++){const a=f.a+i/9*TAU+.25*(r()-.5),l=f.r*(.62+.42*r());leaves.push({x:f.x+Math.cos(a)*f.r*.72,y:f.y+Math.sin(a)*f.r*.72,c:Math.cos(a+.3*(r()-.5)),s:Math.sin(a+.3*(r()-.5)),l,w:l*(.19+.05*r()),b:(r()-.5)*.5})}}
/** One dahlia as five overlapping rings of cupped petals; returns die depth 0..1 or 0 outside. */
function dahlia(x:number,y:number,f:Flower){
 const dx=x-f.x,dy=y-f.y,p=Math.hypot(dx,dy)/f.r;if(p>1)return 0
 const th=Math.atan2(dy,dx)+f.a;let h=0
 for(let k=0;k<5;k++){
  const R=1-.185*k,q=p/R;if(q>=1)continue
  const n=f.n-(k>2?3:0),s=th/TAU*n+k*.5,i=Math.round(s),e=(s-i)*2,wide=Math.pow(Math.max(0,1-Math.pow(q,3.2)),.42),t=e/Math.max(.001,wide)
  if(Math.abs(t)>=1)continue
  const cup=Math.pow(1-t*t,.55),rib=.055*Math.exp(-((t/.10)**2))+.035*Math.cos(t*15)
  h=Math.max(h,.16+.145*k+.20*cup*(.45+.75*q)-rib*q)
 }
 const bud=p/.17;if(bud<1){const g=th*3+p*60;h=Math.max(h,.86+.16*Math.sqrt(1-bud*bud)+.03*Math.sin(g)*bud)}
 return h
}
/** Heavy celadon cotton, blind-embossed with sculpted dahlias. The ornament is carried by relief alone. */
export default {
 kind:'material',id:'embossed-paper',title:'Embossed paper',
 create:ctx=>surface(ctx,{
  id:'embossed-paper',ink:'#1f2e2c',accent:'#5e5a2e',background:'#e0e4d8',relief:1,
  material:{sheen:.25,sheenColor:0xffffff,sheenRoughness:.6,specularIntensity:.6},
  edge:{color:0xbcc8c1,roughness:.95},
  paint(x,y,o){
   let d=0
   for(const f of flowers)if(Math.abs(x-f.x)<f.r&&Math.abs(y-f.y)<f.r)d=Math.max(d,dahlia(x,y,f))
   if(d===0)for(const f of leaves){
    const dx=x-f.x,dy=y-f.y,u=(dx*f.c+dy*f.s)/f.l;if(u<=0||u>=1)continue
    const v=(dy*f.c-dx*f.s-f.b*u*u*f.l*.5)/(f.w*Math.pow(Math.sin(Math.PI*Math.pow(u,.8)),.9)+1e-4);if(Math.abs(v)>=1)continue
    const rib=.10*Math.exp(-((v/.10)**2))+.045*Math.sin((u*13-Math.abs(v)*2.6)*TAU*.5);d=Math.max(d,.05+.26*Math.pow(1-v*v,.5)-rib*(1-Math.abs(v)*.6))
   }
   const felt=noise(x*13,y*13,4)+.7*noise(x*27,y*27,5),tooth=noise(x*55,y*55,6),cloud=noise(x*1.2,y*1.2,7),flat=clamp(d*3)
   // Pressed fibres are smoother and a touch brighter; unpressed stock keeps its felt mark.
   const k=.012*cloud+.008*tooth*(1-.6*flat)+.035*d-.025*smooth(0,.06,d)*smooth(.2,.06,d)
   o.r=.808+k;o.g=.846+k;o.b=.822+k
   o.h=.115*d+(.0030*felt+.0012*tooth)*(1-.7*flat);o.rough=.86-.24*flat;o.ao=clamp(.86+.3*d+.14*(1-flat))
  }
 })
} satisfies MaterialAsset
