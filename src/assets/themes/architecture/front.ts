import type { ArtworkContext } from '../../contract'
import type * as THREE from 'three'
import { hero, C, TAU } from '../hero-primitives-a.ts'
export function createFront(ctx:ArtworkContext){return hero(ctx,'architecture',h=>{
// Front architectural icon: an asymmetric modernist tower with warm occupied windows and roof garden; reverse original architecture studio.
h.box('slab-base',2.58,.18,.3,C.steel,0,-1.78,0)
h.box('main-tower',1.02,3.22,.28,C.cream,.2,-.05,.05)
h.box('secondary-wing',.84,2.10,.21,C.steel,-.70,-.57,.09)
h.box('elevator-core',.31,3.48,.18,C.ink,.85,0,.18)
const occupied=[] as THREE.Mesh[]
for(let r=0;r<7;r++)for(let c=0;c<3;c++)occupied.push(h.box('facade-bay',.18,.23,.045,(r+c)%3===0?C.gold:C.night,-.1+c*.29,-1.31+r*.40,.23))
for(let r=0;r<4;r++)h.box('wing-window',.6,.20,.055,C.blue,-.7,-1.29+r*.42,.24)
h.box('roof-garden',.93,.09,.1,C.moss,.18,1.59,.26)
for(let i=0;i<3;i++){h.line('tree-trunk',[i*.25-.1,1.6,.26],[i*.25-.1,1.82,.26],.025,C.ink);h.ball('roof-tree',.11,C.moss,i*.25-.1,1.84,.26)}
const lift=h.box('elevator-car',.17,.34,.052,C.gold,.85,-1.35,.31)
return t=>{lift.position.y=1.25*Math.sin(t*.55);occupied.forEach((o,i)=>o.scale.z=.7+.3*Math.sin(t*.8+i))}
})}
