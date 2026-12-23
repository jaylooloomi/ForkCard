import type { ArtworkContext } from '../../contract'
import type * as THREE from 'three'
import { hero, C, TAU } from '../hero-primitives-a.ts'
export function createFront(ctx:ArtworkContext){return hero(ctx,'sailing',h=>{
// Front: regatta sail silhouette, layered sea swells and shifting sail under a rising sun; back retains deck/work vignette.
h.disk('sun',.45,.06,C.gold,-.64,1.3,0)
const sea=h.node('sea-swells',0,-1.34,.03)
for(let i=0;i<3;i++)h.path('wave-crest',[[-1.36,-.28+i*.3,0],[-.6,.01+i*.3,0],[.03,-.08+i*.3,.04],[.73,.05+i*.3,.08],[1.36,-.08+i*.3,.12]],.11,[C.blue,C.teal,C.cream][i],sea)
const ship=h.node('racing-yacht',.05,-.35,.24)
h.poly('sleek-hull',[[-1.14,-.44],[1.06,-.44],[.65,-.78],[-.77,-.78]],.15,C.ink,0,0,0,ship)
h.line('mast',[0,-.44,.04],[0,1.87,.04],.035,C.steel,ship,.4)
const main=h.node('main-sail',.03,-.29,.08,ship)
h.poly('linen-sail',[[0,2.0],[0,0],[1.0,0]],.055,C.white,0,0,0,main)
h.poly('jib',[[-.04,1.68],[-.04,.0],[-.94,0]],.055,C.copper,0,0,.1,ship)
h.line('boom',[0,-.29,.15],[1.08,-.29,.15],.035,C.steel,ship)
return t=>{ship.rotation.z=.06*Math.sin(t*1.3);ship.position.y=-.35+.07*Math.cos(t*1.3);main.rotation.y=.12*Math.sin(t*.75);sea.position.x=.04*Math.sin(t*.7)}
})}
