import type { ArtworkContext } from '../../contract'
import type * as THREE from 'three'
import { hero, C, TAU } from '../hero-primitives-a.ts'
export function createFront(ctx:ArtworkContext){return hero(ctx,'retro-arcade',h=>{
// Front: upright arcade cabinet and live brick-breaker playfield, back preserves arcade equipment workshop.
const cab=h.node('arcade-cabinet',0,.03,.14)
h.poly('cabinet-silhouette',[[-.97,-1.65],[.97,-1.65],[.89,-.15],[.73,1.07],[.95,1.55],[-.95,1.55],[-.73,1.07],[-.89,-.15]],.20,C.night,0,0,0,cab)
h.box('bezel',1.52,1.50,.10,C.teal,0,.46,.24,cab)
h.box('display',1.37,1.31,.045,C.black,0,.46,.31,cab)
for(let r=0;r<3;r++)for(let c=0;c<4;c++)h.box('arcade-brick',.25,.12,.035,[C.red,C.gold,C.teal][r],(c-1.5)*.29,.87-r*.19,.36,cab)
const ball=h.ball('arcade-ball',.07,C.white,0,.15,.38,cab)
const paddle=h.box('player-paddle',.34,.07,.04,C.gold,0,-.13,.37,cab)
h.box('control-deck',1.66,.24,.18,C.steel,0,-.48,.24,cab)
h.ball('joystick',.10,C.red,-.54,-.41,.42,cab)
h.disk('control-button',.09,.08,C.gold,.26,-.48,.40,cab);h.disk('control-button',.09,.08,C.teal,.52,-.48,.4,cab)
h.box('coin-door',.48,.34,.055,C.ink,0,-1.15,.24,cab)
return t=>{ball.position.x=.52*Math.sin(t*2.2);ball.position.y=.33+.36*Math.sin(t*3.1);paddle.position.x=.40*Math.sin(t*2.2+.35)}
})}
