import type { ArtworkContext } from '../../contract'
import type * as THREE from 'three'
import { hero, C, TAU } from '../hero-primitives-a.ts'
export function createFront(ctx:ArtworkContext){return hero(ctx,'cycling',h=>{
// Road cycling identity: winding hill climb and moving bicycle, route chevrons and roadside pines; back is the drivetrain engineering miniature.
h.poly('rolling-hill',[[-1.42,-1.85],[-1.42,.25],[-.86,.02],[-.4,.77],[.15,.31],[.75,1.5],[1.42,.75],[1.42,-1.85]],.12,0x789369,0,0,-.04)
h.disk('golden-sun',.42,.07,C.gold,-.81,1.42,-.04)
h.path('road',[[-1.18,-1.62,.16],[-.37,-1.05,.18],[.58,-.25,.18],[.72,.47,.18],[.22,1.03,.18]],.25,C.ink)
h.path('road-centreline',[[-1.18,-1.62,.42],[-.37,-1.05,.42],[.58,-.25,.42],[.72,.47,.42],[.22,1.03,.42]],.025,C.cream)
for(const [x,y] of [[-.95,-.55],[1.06,-.95],[1.08,.58]]){h.line('pine-trunk',[x,y,.17],[x,y+.52,.17],.035,C.ink);h.poly('pine-crown',[[-.25,0],[0,.64],[.25,0]],.09,C.teal,x,y+.23,.16)}
const bike=h.node('ride-hero',-.08,-.17,.48);bike.rotation.z=.25
const rear=h.node('rear-wheel',-.72,-.25,0,bike),front=h.node('front-wheel',.78,-.25,0,bike)
for(const wheel of [rear,front]){h.ring('rubber-tyre',.39,.047,C.ink,0,0,0,wheel);h.ring('alloy-rim',.32,.018,C.steel,0,0,0,wheel);for(let j=0;j<6;j++){const a=j*Math.PI/3;h.line('spoke',[0,0,0],[.32*Math.cos(a),.32*Math.sin(a),0],.009,C.steel,wheel)}}
const P=(x:number,y:number)=>[x,y,.04] as [number,number,number]
for(const [a,b] of [[P(-.72,-.25),P(-.25,.45)],[P(-.25,.45),P(.46,.43)],[P(.46,.43),P(.06,-.23)],[P(.06,-.23),P(-.25,.45)],[P(.06,-.23),P(-.72,-.25)],[P(.46,.43),P(.78,-.25)]])h.line('bicycle-tube',a,b,.042,C.copper,bike)
h.box('saddle',.26,.06,.16,C.ink,-.28,.56,.04,bike);h.line('drop-bar',[.46,.43,.04],[.65,.64,.06],.035,C.steel,bike);h.line('handlebar',[.58,.64,.06],[.78,.64,.06],.03,C.ink,bike)
const rider=h.node('cyclist',-.23,.63,.09,bike)
h.ball('helmet',.11,C.gold,.24,.28,0,rider);h.line('torso',[0,0,0],[.22,.2,0],.075,C.teal,rider);h.line('arm',[.21,.18,0],[.49,.02,0],.034,C.cream,rider)
const legs=h.node('pedal-stroke',.04,-.06,.04,rider)
h.line('thigh',[-.02,.05,0],[.14,-.16,0],.046,C.ink,legs);h.line('shin',[.14,-.16,0],[.03,-.46,0],.034,C.ink,legs)
return t=>{rear.rotation.z=front.rotation.z=-t*2.1;legs.rotation.z=.18*Math.sin(t*2.1);bike.position.x=-.08+.1*Math.sin(t*.75);bike.position.y=-.17+.06*Math.sin(t*1.5)}
})}
