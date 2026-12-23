import type {ArtworkContext} from '../../contract.ts'
import {frontHero} from '../front-b-kit.ts'
/** Layered protection shield and an insured home. */
export const createFront=(ctx:ArtworkContext)=>frontHero(ctx,'insurance',k=>{
 const {mat,box,shape,group,ring,disc}=k,blue=mat(0x4e778d,.25),gold=mat(0xc9a567,.57),cream=mat(0xf0e4cf),wood=mat(0xad7859),ink=mat(0x304b56)
 const home=group(0,-1.08,.14,undefined,'insured-home');box(1.46,.93,.40,0,0,0,cream,home,'house',.035);shape([[-.84,.45],[0,1.0],[.84,.45]],.44,0,0,-.22,wood,home,'roof')
 box(.36,.58,.04,0,-.14,.23,wood,home,'door');for(const x of [-.49,.49])box(.24,.29,.05,x,.11,.23,ink,home,'window',.02)
 const shield=group(0,.68,.55,undefined,'protective-shield'),outline=[[-.91,.73],[0,1.03],[.91,.73],[.80,-.26],[.51,-.67],[0,-.93],[-.51,-.67],[-.80,-.26]]
 shape(outline,.19,0,0,0,gold,shield);shape(outline.map(p=>p.map(v=>v*.86)),.13,0,0,.20,blue,shield);shape([[-.40,.02],[-.20,-.22],[.40,.43],[.53,.28],[-.20,-.43],[-.54,-.10]],.05,0,0,.36,cream,shield,'protect-mark')
 const seal=group(0,-1.68,.32,undefined,'policy-seal');ring(.22,.046,0,0,0,gold,seal);disc(.15,.07,0,0,.01,blue,seal)
 return t=>{shield.position.y=.68+.09*Math.sin(t);shield.rotation.y=.13*Math.sin(t);seal.rotation.y=.32*Math.sin(t)}
})
