import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { cells, clamp, fbm, mix, noise, smooth } from '../../kit/noise.ts'

// Main fractures, measured across the bedding: [offset, core width, halo width, strength, gold]
const veins:[number,number,number,number,number][]=[[-3.1,.016,.42,.60,.2],[-1.05,.030,.75,1,.9],[.62,.010,.22,.42,0],[2.35,.024,.60,.85,.7],[4.3,.018,.5,.7,.3],[5.6,.012,.3,.5,0]]
/** Polished Calacatta: bold diagonal fractures with one-sided smoky halos, healed cross-veins and ochre iron traces. */
export default {
 kind:'material',id:'marble',title:'Marble',
 create:ctx=>surface(ctx,{
  id:'marble',ink:'#26231f',accent:'#8a6430',background:'#ebe4de',
  material:{clearcoat:.85,clearcoatRoughness:.05,ior:1.5},
  edge:{color:0xe4dfd6,roughness:.28,clearcoat:.5},
  paint(x,y,o){
   const X=x-5,Y=y-3.1
   const u0=X*.62+Y*.78,v=-X*.78+Y*.62
   const big=fbm(v*.26+3,u0*.22,3,3),mid=noise(v*1.05,u0*.7,12),fine=fbm(v*4.2,u0*3.6,3,20)
   const u=u0+1.35*big+.20*mid+.075*fine
   let grey=0,core=0,gold=0
   for(let i=0;i<veins.length;i++){
    const c=veins[i]!;if(Math.abs(u-c[0])>.5+2.4*c[2])continue
    const k=noise(v*.55+i*7.3,i*3.1,40+i),d=u-c[0]-.5*k,a=Math.abs(d),pulse=clamp(.62+.75*noise(v*.8-i*5.7,i*2.3,30+i))
    if(a>2.4*c[2])continue
    const line=Math.exp(-a/(c[1]*(.5+1.6*pulse))),halo=Math.exp(-a/(c[2]*(d>0?1:.28))*2.4)
    core=Math.max(core,line*c[3]*(.35+.65*pulse));grey+=halo*c[3]*(.42+.60*pulse);gold+=(line*.8+halo*.4)*c[4]*smooth(.05,.55,noise(v*.7+9,i*4.7,50+i))
   }
   // Healed cross-fractures: only where the main veins already broke the stone.
   const near=grey+.45*fbm(x*.5,y*.5,2,60);let web=0,hair=0
   if(near>.02){const q=cells(x*.62+.45*big+.09*fine,y*.62+.35*mid+.09*fine,6);web=Math.exp(-q.edge/.013)*smooth(.02,.55,near)}
   if(grey>.25){const q2=cells(x*1.5+.5*mid+.12*fine,y*1.5+.5*big+.12*fine,8);hair=Math.exp(-q2.edge/.018)*smooth(.25,.9,grey)}
   const cloud=smooth(-.35,.75,fbm(x*.34+big,y*.42,3,70)),grain=noise(x*21,y*21,80)
   const g=clamp(.13*cloud+.44*Math.min(1,grey)*(.8+.5*fine+.35*mid)+.44*core+.26*web+.20*hair)
   gold=clamp(gold*.75)
   o.r=.940-.66*g+.02*gold+.006*grain;o.g=.938-.640*g-.055*gold+.006*grain;o.b=.930-.585*g-.215*gold+.006*grain
   o.h=-.0008*core;o.rough=mix(.16,.30,clamp(core+web))
  }
 })
} satisfies MaterialAsset
