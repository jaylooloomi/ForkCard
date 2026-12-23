import type { ArtworkContext } from '../../contract'
import type * as THREE from 'three'
import { hero, C, TAU } from '../hero-primitives-a.ts'
export function createFront(ctx:ArtworkContext){return hero(ctx,'game-development',h=>{
// Front: compact isometric adventure board, traversing player and floating collectible. Back development/game studio.
h.poly('isometric-board',[[-1.15,-.81],[0,-1.51],[1.15,-.81],[0,-.12]],.18,C.teal)
for(let r=0;r<3;r++)for(let c=0;c<3;c++){h.box('platform-tile',.56,.15,.12,(r+c)%2?C.moss:C.cream,(c-r)*.36,-.79+(r+c)*.22,.20)}
h.box('tower-pillar',.55,1.55,.19,C.steel,.7,.18,.15);h.poly('tower-roof',[[-.42,0],[0,.47],[.42,0]],.15,C.copper,.7,.95,.18)
h.box('bridge',.95,.13,.18,C.gold,-.4,.19,.22)
const player=h.node('adventurer',-.68,-.39,.30)
h.ball('character-head',.17,C.gold,0,.28,0,player);h.box('character-jacket',.30,.29,.16,C.blue,0,.04,0,player);h.box('boots',.29,.10,.15,C.ink,0,-.13,0,player)
const coin=h.ring('collectible',.22,.07,C.gold,-.36,.67,.38)
const gem=h.marker('level-reward',C.teal,.70,1.60,.32);gem.scale.setScalar(1.5)
return t=>{player.position.x=-.68+.42*Math.sin(t*.8);player.position.y=-.39+.11*Math.abs(Math.sin(t*2));coin.rotation.y=t*1.4;gem.rotation.y=t*.9}
})}
