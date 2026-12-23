import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, hash, mixRGB, noise, ramp, rgb, smooth, type RGB } from '../../kit/noise.ts'

const P=.040,indigo=['#141c31','#1c2843','#283a5b','#3d5275','#7286a6'].map(rgb),weft=rgb('#8391a6'),gold=rgb('#d79a45')
/** Selvedge denim: true 3/1 right-hand twill, ring-dyed slubby warp worn at the crowns, felled seam in tobacco thread. */
export default {
 kind:'material',id:'denim',title:'Denim',
 create:ctx=>surface(ctx,{
  id:'denim',ink:'#fbf6ea',accent:'#e6b267',background:'#1f3454',relief:.7,
  material:{sheen:.25,sheenColor:0x7f9ac8,sheenRoughness:.7,specularIntensity:.35},
  edge:{color:0x223250,roughness:.95},
  paint(x,y,o){
   const seam=x-.02,fold=smooth(.215,.190,Math.abs(seam)),rope=noise(y*2.1+x*2.4,x*1.2,40)
   const X=(x+.012*noise(x*.9,y*.7,1))/P,Y=(y+.012*noise(x*.7,y*.9,2)+.02*fold*rope)/(P*.92)
   const i=Math.floor(X),j=Math.floor(Y),u=X-i-.5,v=Y-j-.5,m=((j-i)%4+4)%4
   const slub=noise(i*5.7,Y*.028,3),shade=hash(i,1,6)-.5,wear=fbm(x*.34,y*.55,3,9)
   // m==0: the pale weft surfaces for one pick; the other three the warp floats over it.
   const q=u/(.47+.10*slub),za=Math.abs(q)<1?Math.sqrt(1-q*q):0,bend=m===0?Math.abs(v)*1.1-.45:m===1?1-.55*smooth(.1,-.5,v):m===3?1-.55*smooth(-.1,.5,v):1
   const ha=za*Math.max(0,bend),hb=m===0?.62*Math.sqrt(Math.max(0,1-(v/(.40+.12*noise(j*3.1,X*.09,15)))**2)):.05,warp=ha>=hb,top=Math.max(ha,hb),spin=Math.sin((Y*.55+q*.32)*6.28)
   const crease=smooth(.35,.95,1-Math.abs(noise(x*.32+y*.10,y*1.25-x*.30,12))*2.4)*smooth(-.1,.5,noise(x*.35,y*.3,13))
   const worn=.10*wear+.09*crease+.42*smooth(.72,.98,Math.abs(seam)/.215)*fold*(.6+.7*rope)+.10*fold*rope+.12*smooth(.16,.0,Math.min(x,10-x,y,6.25-y))
   let c:RGB=warp?ramp(indigo,clamp(.06+.36*top+.13*shade+.15*slub+.05*spin+1.25*worn)):mixRGB(weft,indigo[2]!,clamp(.78-.55*top-worn*.9-.25*noise(X*.21,Y*.21,16)))
   let h=.0125*top+.0012*spin*(warp?1:0)+.050*fold+.012*fold*rope,rough=.92,ao=.68+.32*top
   // Two rows of heavy topstitching sit in puckered dimples along the seam.
   for(const at of [.066,.158]){
    const off=x-at-.004*noise(y*3,at*9,20);if(Math.abs(off)>.044)continue
    const L=.18,k=y/L+at*3,d=(k-Math.floor(k)-.5)*L,e=(off/.0185)**2+(d/(L*.43))**6;h-=.012*smooth(.05,.0,Math.abs(off))
    if(e<1){const z=Math.sqrt(1-e),tw=Math.sin((d+off*1.3)*170),n=.60+.40*z+.07*tw;c=[gold[0]*n,gold[1]*n,gold[2]*n];h+=.020*z+.0016*tw;rough=.55;ao=1}
    else{const s=1-.35*smooth(2.6,1,e);c=[c[0]*s,c[1]*s,c[2]*s]}
   }
   o.r=c[0];o.g=c[1];o.b=c[2];o.h=h;o.rough=rough;o.ao=ao
  }
 })
} satisfies MaterialAsset
