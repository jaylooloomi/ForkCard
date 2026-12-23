import type { ArtworkContext } from '../../contract'
import type * as THREE from 'three'
import { hero, C, TAU } from '../hero-primitives-a.ts'
export function createFront(ctx:ArtworkContext){return hero(ctx,'software',h=>{
// Front: asynchronous code workflow as layered editor panes and signal transport. Back original software workplace.
const page=h.node('editor-stack',0,.1,.10)
h.box('shadow-editor',2.05,2.7,.12,C.blue,.13,.06,-.08,page)
h.box('main-editor',2.12,2.65,.17,C.ink,-.07,.18,.12,page)
h.box('title-bar',2.12,.26,.045,C.steel,-.07,1.40,.23,page)
for(let i=0;i<3;i++)h.disk('editor-control',.05,.04,[C.red,C.gold,C.moss][i],-.9+i*.17,1.4,.265,page)
for(let i=0;i<8;i++){const indent=i%3===0?0:i%3*.16;h.box('syntax-line',1.06-(i%3)*.18,.075,.03,[C.teal,C.cream,C.gold][i%3],-.35+indent,1.05-i*.255,.245,page)}
const progress=h.box('executing-line',.04,.24,.045,C.white,.68,.95,.28,page)
const terminal=h.node('terminal-panel',.12,-1.38,.36)
h.box('console',2.13,.89,.14,C.night,0,0,0,terminal)
for(let i=0;i<3;i++)h.box('terminal-line',.65+i*.19,.075,.055,C.moss,-.25+i*.095,.22-i*.20,.09,terminal)
const cursor=h.box('terminal-cursor',.09,.12,.03,C.cream,.66,-.18,.12,terminal)
return t=>{progress.position.y=.95-.78*(.5+.5*Math.sin(t*.85));cursor.scale.y=.45+.55*(.5+.5*Math.cos(t*2.5))}
})}
