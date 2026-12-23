import type { ArtworkContext } from '../../contract'
import type * as THREE from 'three'
import { hero, C, TAU } from '../hero-primitives-a.ts'
export function createFront(ctx:ArtworkContext){return hero(ctx,'astronomy',h=>{
// Front: Saturn-like planet with a slanted ring and orbiting moons. Back telescope miniature remains.
h.ball('planet',.85,0xb97d4d,0,.2,.10)
const rings=h.node('oblique-rings',0,.2,.18);rings.rotation.x=.86;rings.rotation.z=.28
for(let i=0;i<5;i++)h.ring('planetary-ring',1.02+i*.085,.035,[C.gold,C.cream,C.steel,C.gold,C.cream][i],0,0,0,rings)
const orbit=h.node('moon-orbit',0,.25,.20)
h.ring('orbital-guide',1.38,.008,C.steel,0,0,-.05,orbit)
h.ball('moon',.16,C.cream,1.37,0,.04,orbit)
for(const [x,y] of [[-1.02,1.53],[.87,1.57],[-.73,-1.44],[.86,-1.31],[-.16,1.88]])h.marker('star',C.gold,x,y,.04)
const meteor=h.marker('comet-nucleus',C.white,-.9,-1.08,.2)
h.path('comet-tail',[[-1.14,-1.64,.15],[-1.04,-1.32,.15],[-.9,-1.08,.2]],.025,C.blue)
return t=>{orbit.rotation.z=t*.45;rings.rotation.z=.28+.06*Math.sin(t*.5);meteor.position.y=-1.08+.08*Math.sin(t)}
})}
