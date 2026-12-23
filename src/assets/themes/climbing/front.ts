import type { ArtworkContext } from '../../contract'
import type * as THREE from 'three'
import { hero, C, TAU } from '../hero-primitives-a.ts'
export function createFront(ctx:ArtworkContext){return hero(ctx,'climbing',h=>{
// Expedition summit: a carved mountain silhouette, alpine bivouac and climber raising a summit pennant; back retains indoor climbing wall.
h.poly('foothills',[[-1.3,-1.3],[-.85,-.35],[-.15,-.9],[.35,.1],[1.2,-1.3]],.12,C.moss,0,-.4,-.06)
h.poly('alpine-peak',[[-1.25,-1.6],[-1.03,-.55],[-.65,.1],[-.35,.38],[.15,1.55],[.63,.53],[1.28,-1.6]],.22,0x617c78)
h.poly('snowcap',[[-.35,.38],[.15,1.55],[.63,.53],[.32,.62],[.14,.43],[-.11,.68]],.072,C.white,0,.01,.24)
h.poly('trail-scar',[[-1.03,-.55],[-.65,.1],[-.35,.38],[-.17,.06],[-.58,-.7],[-.61,-1.34]],.05,0xbca078,0,0,.24)
h.path('expedition-route',[[-.8,-1.18,.31],[-.4,-.9,.33],[-.6,-.4,.33],[-.26,.18,.34],[.15,1.46,.35]],.036,C.gold)
for(let i=0;i<6;i++)h.marker('route-point',C.cream,-.8+i*.16,-1.1+i*.39,.36)
const pole=h.line('flagstaff',[.15,1.53,.27],[.15,2.02,.27],.024,C.steel)
const flag=h.node('summit-flag',.15,1.94,.31)
h.poly('pennant',[[0,0],[.46,-.15],[0,-.25]],.025,C.red,0,0,0,flag)
h.poly('base-camp-tent',[[-.43,-.34],[0,.35],[.43,-.34]],.15,C.copper,-.65,-1.24,.31)
h.poly('tent-door',[[-.13,-.3],[0,.11],[.13,-.3]],.03,C.cream,-.65,-1.24,.49)
const explorer=h.node('ascending-explorer',-.25,.02,.46)
h.ball('helmet',.12,C.gold,0,.36,0,explorer);h.box('jacket',.24,.32,.16,C.teal,0,.12,0,explorer)
h.line('walking-pole',[.11,.15,.1],[.24,-.16,.1],.025,C.steel,explorer)
h.line('boot-left',[-.05,-.03,0],[-.14,-.18,0],.05,C.ink,explorer)
h.line('boot-right',[.05,-.03,0],[.12,-.19,0],.05,C.ink,explorer)
return t=>{flag.rotation.y=.35*Math.sin(t*2);explorer.position.y=.02+.14*Math.sin(t*.8);explorer.rotation.z=.08*Math.sin(t*.8)}
})}
