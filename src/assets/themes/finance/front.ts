import type {ArtworkContext} from '../../contract.ts'
import {frontHero} from '../front-b-kit.ts'
/** Savings vault with real rotating combination and latch. */
export const createFront=(ctx:ArtworkContext)=>frontHero(ctx,'finance',k=>{
 const {mat,box,disc,ring,group}=k,navy=mat(0x283e4e,.43,.30),steel=mat(0xa9bdc5,.76,.28),gold=mat(0xd6b25b,.74,.28),dark=mat(0x162931)
 box(2.11,2.04,.64,0,.55,.09,navy,undefined,'vault-case',.09);box(1.86,1.80,.12,0,.55,.47,steel,undefined,'vault-door',.05);ring(.70,.055,0,.55,.54,dark)
 const dial=group(0,.55,.64,undefined,'vault-dial');disc(.52,.12,0,0,0,navy,dial);ring(.42,.035,0,0,.084,gold,dial)
 for(let i=0;i<12;i++){const a=i*Math.PI/6;box(.045,.13,.04,.39*Math.sin(a),.39*Math.cos(a),.12,steel,dial,'dial-index').rotation.z=-a}
 box(.10,.67,.05,0,0,.16,gold,dial,'dial-hand',.02)
 const latch=group(.64,.11,.61,undefined,'vault-latch');box(.10,.49,.12,0,0,.03,dark,latch,'lever',.02)
 box(1.90,.15,.51,0,-.63,.13,navy,undefined,'vault-plinth',.03)
 for(let s=0;s<3;s++)for(let j=0;j<s+3;j++){const o=disc(.24,.06,-.62+s*.52,-1.55+j*.088,.17,s===0?steel:gold);o.rotation.x=1.12}
 const coin=group(.65,-1.13,.44,undefined,'deposit-coin');disc(.27,.072,0,0,0,gold,coin);ring(.20,.018,0,0,.055,steel,coin)
 return t=>{dial.rotation.z=t;latch.rotation.z=.14*Math.sin(t);coin.rotation.y=.4*Math.sin(t);coin.position.y=-1.13+.10*Math.sin(t)}
})
