import type { ArtworkContext } from '../../contract'
import type * as THREE from 'three'
import { hero, C, TAU } from '../hero-primitives-a.ts'
export function createFront(ctx:ArtworkContext){return hero(ctx,'science-lab',h=>{
// Front: layered molecular specimen icon with orbiting electron beads and measured vial; back retains laboratory bench.
const atom=h.node('molecular-model',0,.75,.25)
h.ball('nucleus',.31,C.copper,0,0,0,atom)
const orbitals=[] as THREE.Group[]
for(let i=0;i<3;i++){const orbital=h.node('orbital-shell',0,0,0,atom);orbital.rotation.z=i*Math.PI/3;orbital.rotation.x=.46+i*.25;h.ring('orbital-ring',.95,.025,C.steel,0,0,0,orbital);h.ball('electron',.105,[C.teal,C.gold,C.blue][i],.95,0,0,orbital);orbitals.push(orbital)}
h.poly('glass-vial',[[-.36,-.72],[.36,-.72],[.31,.43],[.15,.6],[.15,.82],[-.15,.82],[-.15,.6],[-.31,.43]],.14,C.steel,0,-.98,.03)
h.poly('liquid-level',[[-.25,-.56],[.25,-.56],[.25,.05],[-.25,.05]],.10,C.teal,0,-.98,.18)
h.box('vial-cap',.38,.15,.20,C.ink,0,-.1,.16)
const bubbles=[] as THREE.Mesh[]
for(let i=0;i<4;i++)bubbles.push(h.ball('sample-bubble',.055,C.cream,-.16+i*.10,-1.35+.11*i,.31))
return t=>{orbitals.forEach((o,i)=>o.rotation.y=t*(.45+i*.2));bubbles.forEach((b,i)=>b.position.y=-1.30+.25*Math.sin(t*1.1+i))}
})}
