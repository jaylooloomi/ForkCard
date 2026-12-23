import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { cells, clamp, fbm, noise, ramp, rgb, smooth } from '../../kit/noise.ts'

const tones=['#582d14','#76401d','#8d5227','#9f6335','#ae7646'].map(rgb),thread=rgb('#efe0c2')
/** Bridle-grade veg-tan: full grain with irregular pebbles, pull-up tone, burnished border and waxed saddle stitch. */
export default {
 kind:'material',id:'natural-leather',title:'Natural leather',
 create:ctx=>surface(ctx,{
  id:'natural-leather',ink:'#fff9ee',accent:'#f2cf9c',background:'#8f5022',relief:.8,
  material:{sheen:.25,sheenColor:0xffc890,sheenRoughness:.5,specularIntensity:.8},
  edge:{color:0x54290f,roughness:.36,clearcoat:.3},
  paint(x,y,o){
   const rim=Math.min(x,10-x,y,6.25-y)
   const pull=fbm(x*.30,y*.42,3,3),dens=noise(x*.45,y*.5,5)
   const wx=x+.03*noise(x*7,y*7,6),wy=y+.03*noise(x*7,y*7,7),stretch=1+.18*noise(x*.4,y*.3,8)
   const a=cells(wx*11.5,wy*13.5*stretch,9),b=cells(wx*25,wy*27,10)
   // Creases have varying depth: some pebbles fuse, others are cut deep.
   const deep=smooth(-.45,.5,noise(x*3.1,y*3.1,11)+.3*dens),ca=smooth(.20,.02,a.edge)*(.30+.70*deep),cb=smooth(.22,.03,b.edge)*.38
   const crease=Math.max(ca,cb),follicle=b.id>.86?smooth(.22,.08,b.d1):0
   const wrinkle=smooth(.90,.985,1-Math.abs(noise(x*.55+.5*pull,y*1.9+.7*pull,12)))*smooth(.1,.55,noise(x*.5+3,y*.5,13))
   const burn=smooth(.42,.02,rim),t=clamp(.50+.36*pull+.10*(a.id-.5)-.20*crease-.22*follicle-.05*wrinkle-.42*burn+.05*noise(x*30,y*30,14)),c=ramp(tones,t)
   let r=c[0],g=c[1],bb=c[2],h=.0052*smooth(0,.42,a.edge)*(.3+.7*deep)-.0038*cb-.004*follicle-.004*wrinkle,rough=.52+.12*crease-.10*pull-.10*burn,ao=1-.22*crease
   // Edge crease line, then the stitch groove with slanted waxed thread.
   const line=Math.exp(-(((rim-.052)/.012)**2));h-=.010*line;r*=1-.22*line;g*=1-.24*line;bb*=1-.26*line
   const side=Math.min(y,6.25-y)<Math.min(x,10-x),along=side?x:y,off=rim-.142
   if(Math.abs(off)<.07){
    const n=side?50:31,len=(side?10:6.25)/n,q=(along/len%1-.5)*len,sl=off-q*.22,groove=smooth(.055,.02,Math.abs(off)),end=Math.abs(q)/(len*.40)
    h-=.012*groove;r*=1-.22*groove;g*=1-.22*groove;bb*=1-.22*groove
    const e=(sl/.027)**2+end**6
    if(e<1&&along>.2&&along<(side?9.8:6.05)){const z=Math.sqrt(1-e),tw=Math.sin((q+sl*1.6)*190);r=thread[0]*(.62+.38*z+.05*tw);g=thread[1]*(.60+.40*z+.05*tw);bb=thread[2]*(.56+.44*z+.05*tw);h=.024*z+.0018*tw;rough=.5;ao=1}
    else if(end>1&&along>.2&&along<(side?9.8:6.05)){const hole=smooth(.026,.012,Math.hypot(sl,(end-1.24)*len*.4));r*=1-.6*hole;g*=1-.6*hole;bb*=1-.6*hole;h-=.02*hole}
   }
   o.r=r;o.g=g;o.b=bb;o.h=h;o.rough=clamp(rough);o.ao=ao
  }
 })
} satisfies MaterialAsset
