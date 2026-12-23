import type {ArtworkContext} from '../../contract.ts'
import {frontHero} from '../front-b-kit.ts'
/** Projector with actual turning spools and lens focus, separate from the dolly/slate rear. */
export const createFront=(ctx:ArtworkContext)=>frontHero(ctx,'filmmaking',k=>{
 const {mat,box,group,disc,ring,tube}=k,black=mat(0x29383d,.48,.33),steel=mat(0x9eaeb0,.77,.26),gold=mat(0xd3a55e,.45),glass=mat(0x5398ad,.33,.22)
 box(1.94,1.13,.64,0,-.73,.16,black,undefined,'projector-body',.09);box(1.70,.83,.10,0,-.73,.53,steel,undefined,'projector-panel',.04);box(1.90,.17,.61,0,-1.42,.14,black,undefined,'projector-foot',.02)
 const lens=group(.45,-.67,.62,undefined,'projector-focus');disc(.36,.21,0,0,0,black,lens,'barrel');ring(.30,.055,0,0,.15,steel,lens);disc(.25,.05,0,0,.20,glass,lens,'optical-lens')
 const reels:ReturnType<typeof group>[]=[];for(const [x,y,r] of [[-.47,.53,.56],[.46,1.17,.47]]){const reel=group(x,y,.20,undefined,'spinning-film-reel');disc(r,.12,0,0,0,black,reel,'spool');ring(r-.05,.05,0,0,.085,steel,reel);for(let i=0;i<5;i++){const a=i*2*Math.PI/5,o=box(.09,r*.75,.09,.24*Math.sin(a),.24*Math.cos(a),.10,steel,reel,'spoke',.01);o.rotation.z=-a}disc(.11,.10,0,0,.13,gold,reel);reels.push(reel)}
 tube([[-.50,0,.1],[-.42,-.17,.2],[.48,-.17,.2],[.57,.70,.1]],.037,gold,undefined,'film-thread')
 return t=>{reels[0].rotation.z=t;reels[1].rotation.z=-t*2;lens.rotation.z=.15*Math.sin(t);lens.position.z=.62+.035*Math.cos(t)}
})
