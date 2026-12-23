import type { ArtworkContext } from '../../contract'
import type * as THREE from 'three'
import { hero, C, TAU } from '../hero-primitives-a.ts'
export function createFront(ctx:ArtworkContext){return hero(ctx,'industrial-pc',h=>{
// Front: precision exploded electronics module; reverse preserves rail-mounted industrial system.
const unit=h.node('rugged-edge-unit',0,-.26,.10)
h.box('ribbed-case',2.38,2.7,.25,C.ink,0,0,0,unit,.65)
for(let i=0;i<9;i++)h.box('cooling-fin',.15,2.25,.25,C.steel,(i-4)*.25,.13,.22,unit,.6)
h.box('connector-panel',2.15,.53,.18,C.black,0,-1.1,.38,unit)
for(let i=0;i<4;i++){h.box('industrial-port',.31,.28,.08,C.steel,(i-1.5)*.48,-1.1,.51,unit,.55);h.box('port-cavity',.2,.17,.045,C.black,(i-1.5)*.48,-1.1,.56,unit)}
for(let i=0;i<4;i++)h.disk('mounting-bolt',.065,.06,C.gold,(i%2?1:-1)*1.06,i<2?1.13:-1.3,.37,unit,.6)
const cover=h.node('detached-interface-module',0,1.56,.22)
h.box('panel-mount',2.15,.9,.18,C.steel,0,0,0,cover,.55);h.box('panel-glass',1.84,.63,.08,C.night,0,0,.13,cover)
const status=h.box('heartbeat-display',.15,.38,.04,C.moss,-.7,0,.19,cover)
for(let i=0;i<4;i++)h.box('status-column',.14,.09+i*.08,.045,C.teal,-.45+i*.29,-.12+i*.04,.18,cover)
return t=>{cover.position.y=1.56+.11*Math.sin(t*.9);status.scale.y=.65+.35*Math.sin(t*2)}
})}
