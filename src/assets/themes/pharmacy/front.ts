import type {ArtworkContext} from '../../contract.ts'
import {frontHero} from '../front-b-kit.ts'
/** Ceramic mortar and animated pestle, plus abstract capsule forms. */
export const createFront=(ctx:ArtworkContext)=>frontHero(ctx,'pharmacy',k=>{
 const {mat,cyl,group,ball,box}=k,ivory=mat(0xf0e4d2,.04,.39),green=mat(0x4b8f80,.1),gold=mat(0xc09c65,.4),clay=mat(0x874d45)
 cyl(.83,.53,.67,0,-.78,.1,ivory,undefined,'mortar-bowl');cyl(.84,.76,.12,0,-.40,.1,green,undefined,'mortar-rim');ball(.67,.06,.47,0,-.37,.1,clay,undefined,'mortar-interior');box(1.60,.16,.48,0,-1.25,.08,green,undefined,'mortar-stand',.04)
 const pestle=group(.08,-.12,.18,undefined,'grinding-pestle');cyl(.13,.18,1.42,0,.48,0,ivory,pestle,'handle');ball(.23,.26,.22,0,-.25,0,ivory,pestle,'tip');ball(.20,.20,.19,0,1.22,0,gold,pestle)
 const capsules:ReturnType<typeof group>[]=[];for(let i=0;i<3;i++){const g=group(-.68+i*.64,1.36-.14*(i%2),.22,undefined,'capsule-symbol');cyl(.13,.13,.30,0,0,0,i%2?green:gold,g);ball(.13,.14,.13,0,.15,0,ivory,g);ball(.13,.14,.13,0,-.15,0,i%2?green:gold,g);g.rotation.z=.6-i*.4;capsules.push(g)}
 return t=>{pestle.rotation.z=.28+.20*Math.sin(t);pestle.position.x=.08+.1*Math.cos(t);capsules.forEach((g,i)=>g.rotation.y=.22*Math.sin(t+i))}
})
