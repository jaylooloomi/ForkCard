import type { ArtworkContext } from '../../contract'
import type * as THREE from 'three'
import { hero, C, TAU } from '../hero-primitives-a.ts'
export function createFront(ctx:ArtworkContext){return hero(ctx,'mechanical-cad',h=>{
// Front: exploded gear and precision bearing study rather than machine/tool display.
const rotor=h.node('spur-gear',0,.62,.24)
h.disk('gear-blank',.75,.20,C.steel,0,0,0,rotor,.65)
h.ring('bore',.29,.075,C.ink,0,0,.16,rotor,.4)
for(let i=0;i<18;i++){const a=i*TAU/18;const tooth=h.box('gear-tooth',.20,.24,.20,C.steel,.81*Math.cos(a),.81*Math.sin(a),0,rotor,.65);tooth.rotation.z=a}
const bearing=h.node('bearing-cross-section',0,-.90,.31)
h.ring('outer-race',.76,.11,C.ink,0,0,0,bearing,.6);h.ring('inner-race',.40,.09,C.gold,0,0,.05,bearing,.7)
const balls=h.node('ball-cage',0,0,.05,bearing)
for(let i=0;i<8;i++){const a=i*TAU/8;h.ball('ball-bearing',.12,C.steel,.58*Math.cos(a),.58*Math.sin(a),.02,balls)}
h.line('alignment-axis',[0,-1.8,.02],[0,1.8,.02],.024,C.gold)
h.box('reference-datum',2.4,.06,.05,C.teal,0,-1.82,0)
return t=>{rotor.rotation.z=t*.45;balls.rotation.z=-t*.6}
})}
