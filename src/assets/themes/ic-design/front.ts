import type { ArtworkContext } from '../../contract'
import type * as THREE from 'three'
import { hero, C, TAU } from '../hero-primitives-a.ts'
export function createFront(ctx:ArtworkContext){return hero(ctx,'ic-design',h=>{
// A layered semiconductor die and package cross-section; backside retains fab metrology station.
const substrate=h.node('chip-exploded-stack',0,.2,.15)
h.box('ceramic-substrate',2.08,1.65,.18,C.ink,0,-.75,0,substrate,.15)
const die=h.node('floating-die',0,.18,.25,substrate)
h.box('silicon-die',1.50,1.42,.19,C.blue,0,0,0,die,.4)
for(let row=0;row<4;row++)for(let col=0;col<4;col++)h.box('logic-cell',.26,.26,.048,(row+col)%3?C.teal:C.gold,(col-1.5)*.32,(row-1.5)*.31,.13,die,.25)
for(let i=0;i<6;i++){const x=(i-2.5)*.29;h.line('gold-bump',[x,-1.49,.11],[x,-1.66,.11],.04,C.gold,substrate,.65)}
for(let i=0;i<6;i++){const y=(i-2.5)*.24;h.line('package-pin',[-1.06,y-.75,.05],[-1.2,y-.75,.05],.035,C.steel,substrate,.7);h.line('package-pin',[1.06,y-.75,.05],[1.2,y-.75,.05],.035,C.steel,substrate,.7)}
const cap=h.node('heat-spreader',0,1.28,.13,substrate)
h.box('metal-cap',2.08,.45,.27,C.steel,0,0,0,cap,.7)
h.box('cap-inset',1.66,.24,.04,C.gold,0,0,.16,cap,.5)
const pulse=h.ball('traveling-signal',.07,C.white,-.68,.52,.42,die)
h.path('signal-trace',[[-.8,-.66,.43],[-.4,-.3,.43],[-.4,.66,.43],[.6,.66,.43]],.025,C.gold,die)
return t=>{die.position.y=.18+.09*Math.sin(t*.9);cap.position.y=1.28+.08*Math.cos(t*.9);pulse.position.x=.72*Math.sin(t*1.2)}
})}
