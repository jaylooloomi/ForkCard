import type { ArtworkContext } from '../../contract'
import type * as THREE from 'three'
import { hero, C, TAU } from '../hero-primitives-a.ts'
export function createFront(ctx:ArtworkContext){return hero(ctx,'photography',h=>{
// Front: large camera optical cross-section and film strip; older back studio preserved.
const cam=h.node('camera-optics',0,.15,.2)
h.box('black-camera-body',2.38,1.36,.28,C.ink,0,0,0,cam,.25)
h.poly('pentaprism',[[-.50,0],[-.32,.35],[.32,.35],[.50,0]],.17,C.steel,-.12,.67,0,cam)
h.disk('lens-barrel',.61,.38,C.black,.15,-.02,.22,cam,.2)
h.ring('focus-ring',.54,.093,C.steel,.15,-.02,.44,cam,.65)
h.disk('lens-glass',.43,.08,C.blue,.15,-.02,.55,cam,.32)
h.ring('lens-reflection',.33,.027,C.teal,.15,-.02,.6,cam,.3)
const aperture=h.node('aperture-iris',.15,-.02,.62,cam)
for(let i=0;i<6;i++){const a=i*TAU/6;const blade=h.poly('iris-blade',[[0,.05],[.37,.05],[.24,.24],[.02,.28]],.026,C.ink,0,0,0,aperture);blade.rotation.z=a}
h.box('grip',.34,1.0,.11,C.black,.92,-.06,.19,cam)
h.disk('shutter-button',.12,.08,C.gold,.81,.73,.05,cam,.6)
const strip=h.node('film-strip',0,-1.32,.16)
h.box('film-edge',2.22,.60,.07,C.ink,0,0,0,strip)
for(let i=0;i<3;i++){h.box('frame',.56,.36,.04,[C.copper,C.moss,C.teal][i],-.7+i*.7,0,.06,strip);for(const y of [-.245,.245])h.box('sprocket',.10,.055,.03,C.cream,-.7+i*.7,y,.06,strip)}
return t=>{aperture.rotation.z=.25*Math.sin(t*.8);strip.position.x=.09*Math.sin(t*.7)}
})}
