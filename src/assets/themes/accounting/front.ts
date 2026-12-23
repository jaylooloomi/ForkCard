import type {ArtworkContext} from '../../contract.ts'
import {frontHero} from '../front-b-kit.ts'
/** A mechanical abacus and ledger slip with moving count beads. */
export const createFront=(ctx:ArtworkContext)=>frontHero(ctx,'accounting',k=>{
 const {mat,box,cyl,ball,group}=k,wood=mat(0x62472e),gold=mat(0xc6a05b,.68),cream=mat(0xf3e3c1),ink=mat(0x35515f),red=mat(0xa75847)
 const frame=group(0,.12,.12,undefined,'abacus-frame')
 for(const x of [-.94,.94])box(.13,2.52,.23,x,0,0,wood,frame,'frame-post',.02)
 for(const y of [-1.21,1.21])box(2.02,.14,.26,0,y,0,wood,frame,'crossbar',.03)
 const beads:ReturnType<typeof ball>[]=[]
 for(let r=0;r<5;r++){const y=-.92+r*.46,rod=cyl(.025,.025,1.77,0,y,.06,gold,frame);rod.rotation.z=Math.PI/2;for(let i=0;i<5;i++)beads.push(ball(.13,.15,.12,-.70+i*.32,y,.09,r%2?ink:red,frame,'abacus-bead'))}
 box(2.05,.18,.50,0,-1.45,.11,wood,undefined,'abacus-plinth',.04)
 const receipt=group(.64,-1.27,.40,undefined,'ledger-slip');box(.64,.71,.035,0,0,0,cream,receipt,'paper',.01)
 for(let i=0;i<4;i++)box(.34,.025,.012,0,.17-i*.12,.025,ink,receipt,'entry-mark')
 return t=>{beads.forEach((b,i)=>{const r=Math.floor(i/5),c=i%5;b.position.x=-.70+c*.32+.07*Math.sin(t+r*.66)*(c%2?1:-1)});receipt.rotation.z=.08*Math.sin(t)}
})
