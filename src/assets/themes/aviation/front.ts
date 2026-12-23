import type { ArtworkContext } from '../../contract'
import type * as THREE from 'three'
import { hero, C, TAU } from '../hero-primitives-a.ts'
export function createFront(ctx:ArtworkContext){return hero(ctx,'aviation',h=>{
// Front: airfoil jet in flight over layered cloud/route ribbons. Back stays flight operations vignette.
h.poly('route-cloudbank',[[-1.3,-1.5],[-1.3,-.63],[-.8,-.51],[-.52,-.12],[-.05,-.56],[.3,-.53],[.75,-.86],[1.34,-.7],[1.34,-1.5]],.08,C.cream)
const jet=h.node('banking-aircraft',0,.16,.18);jet.rotation.z=-.20
h.poly('fuselage',[[0,1.38],[-.14,.95],[-.17,-1.18],[0,-1.39],[.17,-1.18],[.14,.95]],.18,C.white,0,0,0,jet)
h.poly('swept-wings',[[-1.17,-.46],[-1.16,-.08],[-.16,.58],[.16,.58],[1.16,-.08],[1.17,-.46],[.2,-.09],[-.2,-.09]],.086,C.steel,0,0,.08,jet)
h.poly('tailplane',[[-.62,-1.11],[-.18,-.65],[.18,-.65],[.62,-1.11],[.12,-1.03],[-.12,-1.03]],.09,C.teal,0,0,.12,jet)
h.box('cockpit',.18,.29,.045,C.night,0,.85,.22,jet)
for(const x of [-.35,.35])h.disk('jet-engine',.16,.16,C.ink,x,-.16,.14,jet,.5)
for(let i=0;i<5;i++)h.box('cabin-window',.065,.10,.035,C.night,-.08,.48-i*.18,.235,jet)
for(const x of [-1.03,1.03])h.box('wingtip-marking',.13,.16,.035,C.teal,x,-.18,.20,jet)
const beacon=h.ball('navigation-beacon',.043,C.red,1.09,-.19,.22,jet)
h.path('flight-track',[[-1.05,-1.57,.21],[-.43,-1.12,.21],[.05,-.61,.21],[.69,.08,.21],[1.08,1.37,.21]],.025,C.gold)
return t=>{jet.rotation.z=-.20+.09*Math.sin(t*.85);jet.position.y=.16+.10*Math.cos(t*.85);beacon.scale.setScalar(.7+.3*Math.cos(t*2))}
})}
