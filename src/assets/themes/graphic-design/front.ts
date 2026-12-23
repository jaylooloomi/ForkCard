import type {ArtworkContext} from '../../contract.ts'
import {frontHero} from '../front-b-kit.ts'
/** Print swatch book spreads into a fan and a vector pen nib rotates beneath. */
export const createFront=(ctx:ArtworkContext)=>frontHero(ctx,'graphic-design',k=>{
 const {mat,box,group,disc,shape,tube}=k,ink=mat(0x344c58),cream=mat(0xf2e4cf),gold=mat(0xd0a15f,.58)
 const fan=group(0,-.45,.14,undefined,'color-swatch-fan'),cards:ReturnType<typeof group>[]=[]
 for(const [i,c] of [0x4b8195,0x80b39c,0xf0c374,0xc47866,0x8e6f9e,0xe4d6be].entries()){const g=group(0,0,i*.036,fan,'print-color-swatch');box(.42,2.34,.07,0,1,0,cream,g,'swatch-stock',.035);box(.34,1.66,.035,0,1.18,.052,mat(c),g,'pigment-swatch',.015);box(.25,.025,.015,0,.22,.052,ink,g);cards.push(g)}
 disc(.14,.12,0,0,.25,gold,fan,'binding')
 const nib=group(.22,-1.29,.25,undefined,'vector-nib');shape([[-.35,-.49],[-.50,.24],[0,.61],[.50,.24],[.35,-.49],[0,-.20]],.13,0,0,0,ink,nib,'pen-nib');disc(.075,.03,0,.18,.15,gold,nib);tube([[0,.12,.17],[0,-.15,.17],[0,-.30,.17]],.023,gold,nib)
 return t=>{cards.forEach((c,i)=>c.rotation.z=(i-2.5)*(.28+.065*Math.sin(t)));nib.rotation.z=-.14+.10*Math.sin(t)}
})
