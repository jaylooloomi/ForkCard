import type { ArtworkContext } from '../../contract'
import type * as THREE from 'three'
import { hero, C, TAU } from '../hero-primitives-a.ts'
export function createFront(ctx:ArtworkContext){return hero(ctx,'space-station',h=>{
// Front: compact orbital habitat with articulated solar arrays and moving capsule. Back station scene preserved.
const body=h.node('orbital-station',0,.2,.11);body.rotation.z=.18
h.box('habitat-beam',2.3,.21,.16,C.steel,0,0,0,body,.6)
h.disk('habitat-module',.39,.38,C.cream,0,0,.19,body,.2)
h.disk('docking-ring',.26,.07,C.blue,0,0,.42,body,.45)
const arrays=h.node('solar-array-axis',0,0,.05,body)
for(const x of [-.83,.83])for(const y of [-.71,.71]){h.box('solar-frame',.68,1.28,.09,C.gold,x,y,0,arrays,.5);for(let r=0;r<4;r++)for(let c=0;c<2;c++)h.box('photovoltaic-cell',.25,.26,.045,C.blue,x+(c-.5)*.29,y+(r-1.5)*.29,.075,arrays)}
h.line('antenna',[0,.38,.25],[0,1.47,.25],.028,C.steel,body)
const capsule=h.node('visiting-capsule',.7,-1.53,.2)
h.disk('capsule',.19,.20,C.white,0,0,0,capsule);h.disk('window',.085,.065,C.night,0,0,.17,capsule)
return t=>{arrays.rotation.z=.08*Math.sin(t*.6);capsule.position.x=.85*Math.sin(t*.75);capsule.rotation.z=t*.15}
})}
