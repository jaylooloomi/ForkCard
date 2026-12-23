import type {ArtworkContext} from '../../contract.ts'
import {frontHero} from '../front-b-kit.ts'
/** A visual dialog, client/advisor speech and decision token. */
export const createFront=(ctx:ArtworkContext)=>frontHero(ctx,'consulting',k=>{
 const {mat,box,shape,ball,group,ring,tube}=k,ivory=mat(0xf2e5cc),teal=mat(0x46898b),gold=mat(0xc6a463,.58),dark=mat(0x324f5a)
 const top=group(-.05,.91,.15,undefined,'client-dialogue'),lower=group(.06,-.50,.22,undefined,'advisor-dialogue')
 box(2.03,1.11,.28,0,0,0,ivory,top,'speech-shell',.14);shape([[-.66,-.45],[-.23,-.45],[-.72,-.81]],.11,0,0,-.03,ivory,top)
 box(1.85,1.02,.27,0,0,0,teal,lower,'speech-shell',.14);shape([[.67,-.43],[.22,-.43],[.72,-.78]],.11,0,0,-.03,teal,lower)
 const dots:ReturnType<typeof ball>[]=[]
 for(let i=0;i<3;i++){dots.push(ball(.12,.12,.065,-.41+i*.41,0,.18,dark,top));dots.push(ball(.12,.12,.065,-.41+i*.41,0,.17,ivory,lower))}
 tube([[-.61,.2,.06],[-.67,-.02,.06],[-.33,-.13,.06]],.028,gold)
 const token=group(0,-1.65,.27,undefined,'decision-token');ring(.25,.055,0,0,0,gold,token);shape([[-.16,0],[-.05,-.12],[.17,.14],[.23,.06],[-.05,-.23],[-.22,-.05]],.055,0,0,.05,dark,token)
 return t=>{dots.forEach((d,i)=>{const a=1+.14*Math.sin(t*2+i*.63);d.scale.set(.12*a,.12*a,.065)});token.rotation.y=.30*Math.sin(t);top.position.y=.91+.06*Math.sin(t);lower.position.y=-.50+.05*Math.cos(t)}
})
