import type {ArtworkContext} from '../../contract.ts'
import {frontHero} from '../front-b-kit.ts'
/** Aircraft climbing along a curved route, arrival marker and small travel case. */
export const createFront=(ctx:ArtworkContext)=>frontHero(ctx,'travel',k=>{
 const {mat,box,ball,cyl,disc,ring,tube,shape,group}=k,ivory=mat(0xf0e5d4,.14,.42),navy=mat(0x496e84,.25),gold=mat(0xd5a95e,.72),teal=mat(0x6eb2a8)
 tube([[-.69,-1.35,.1],[-.95,-.36,.15],[-.5,.59,.18],[.56,.95,.15],[.72,1.40,.12]],.042,gold,undefined,'itinerary-route');ring(.34,.045,-.55,-1.40,.14,navy,undefined,'departure-ring')
 const pin=group(.61,1.35,.18,undefined,'destination-pin');shape([[-.29,.12],[-.22,.36],[0,.43],[.22,.36],[.29,.12],[.22,-.10],[0,-.40],[-.22,-.10]],.12,0,0,0,teal,pin);disc(.10,.035,0,.15,.16,ivory,pin)
 const plane=group(0,.06,.42,undefined,'itinerary-aircraft');ball(.18,.82,.17,0,0,0,ivory,plane,'fuselage');shape([[-.08,.14],[-.95,-.37],[-.87,-.59],[-.08,-.33],[.08,-.33],[.87,-.59],[.95,-.37],[.08,.14]],.09,0,0,-.04,ivory,plane,'wings');shape([[-.06,-.47],[-.44,-.75],[-.36,-.85],[0,-.71],[.36,-.85],[.44,-.75],[.06,-.47]],.08,0,0,-.03,navy,plane,'tail')
 for(const x of [-.38,.38])cyl(.09,.11,.32,x,-.26,.08,navy,plane,'jet-nacelle');for(let i=0;i<5;i++)ball(.045,.035,.015,.12,.43-i*.13,.15,navy,plane,'passenger-window')
 const bag=group(.62,-1.17,.21,undefined,'travel-case');box(.85,.95,.35,0,0,0,navy,bag,'suitcase',.09);box(.42,.12,.12,0,.54,0,ivory,bag,'handle',.025);for(const x of [-.27,.27])box(.04,.82,.04,x,0,.20,gold,bag)
 return t=>{plane.position.x=.03+.27*Math.sin(t);plane.position.y=.10+.25*Math.cos(t);plane.rotation.z=-.28+.18*Math.sin(t);pin.rotation.y=.15*Math.sin(t);bag.rotation.z=.04*Math.sin(t)}
})
