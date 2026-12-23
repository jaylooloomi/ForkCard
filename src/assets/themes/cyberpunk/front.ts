import type { ArtworkContext } from '../../contract'
import type * as THREE from 'three'
import { hero, C, TAU } from '../hero-primitives-a.ts'
export function createFront(ctx:ArtworkContext){return hero(ctx,'cyberpunk',h=>{
// Front: neon city gate and hovering transport, rather than duplicate back diorama.
for(let i=0;i<5;i++){let x=-1.06+i*.53,ht=1.4+(i%3)*.36;h.box('urban-spire',.43,ht,.22,C.night,x,-.75+ht/2,.04);for(let j=0;j<4;j++)h.box('neon-window',.24,.055,.035,i%2?C.teal:C.copper,x,-.5+j*.34,.18)}
const gate=h.node('neon-portal',0,.42,.3)
h.ring('portal-ring',.82,.075,C.teal,0,0,0,gate,.2);h.ring('portal-rim',.95,.025,C.copper,0,0,-.03,gate,.4)
const drone=h.node('hover-transport',0,-.55,.42)
h.poly('hover-body',[[-.68,-.13],[-.38,.18],[.36,.18],[.68,-.13],[.4,-.25],[-.4,-.25]],.18,C.steel,0,0,0,drone)
h.box('windscreen',.47,.13,.06,C.night,0,.07,.21,drone)
for(const x of [-.54,.54])h.box('thruster',.19,.10,.09,C.gold,x,-.22,.15,drone)
h.path('neon-lane',[[-1.1,-1.57,.16],[0,-1.06,.16],[1.12,-1.57,.16]],.035,C.teal)
return t=>{drone.position.y=-.55+.14*Math.sin(t*1.4);drone.position.x=.17*Math.cos(t*.7);gate.rotation.z=.08*Math.sin(t*.5)}
})}
