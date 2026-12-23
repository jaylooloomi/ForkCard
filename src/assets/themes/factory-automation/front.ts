import type { ArtworkContext } from '../../contract'
import type * as THREE from 'three'
import { hero, C, TAU } from '../hero-primitives-a.ts'
export function createFront(ctx:ArtworkContext){return hero(ctx,'factory-automation',h=>{
// Front precision robotic pick-and-place cell. Reverse is the original full automation line.
h.box('cell-outline',2.62,.16,.15,C.steel,0,-1.7,0)
for(const x of [-1.17,1.17])h.box('guard-upright',.075,3.5,.13,C.ink,x,.1,0)
h.box('guard-header',2.4,.11,.12,C.steel,0,1.83,0)
h.box('conveyor',2.22,.23,.22,C.ink,0,-1.13,.14)
for(let i=0;i<7;i++)h.box('roller',.24,.12,.18,C.steel,(i-3)*.3,-1.05,.29)
const puck=h.box('workpiece',.34,.24,.15,C.gold,-.7,-.82,.38)
const arm=h.node('robot-arm',-.73,-.75,.46)
h.disk('base-bearing',.22,.14,C.ink,0,0,0,arm,.5)
const shoulder=h.node('shoulder',0,.05,.1,arm)
h.line('upper-link',[0,0,0],[0,1.12,0],.135,C.copper,shoulder)
h.disk('elbow',.18,.12,C.steel,0,1.12,.02,shoulder,.6)
const elbow=h.node('forearm',0,1.12,.07,shoulder)
h.line('lower-link',[0,0,0],[.72,0,0],.11,C.copper,elbow)
h.box('end-effector',.34,.19,.12,C.ink,.76,0,0,elbow)
for(const y of [-.13,.13])h.box('gripper-jaw',.23,.06,.07,C.steel,.94,y,0,elbow)
return t=>{shoulder.rotation.z=-.3+.24*Math.sin(t*.9);elbow.rotation.z=-.45+.26*Math.cos(t*.9);puck.position.x=.65*Math.sin(t*.9)}
})}
