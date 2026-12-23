import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rigidPose,turnEase,turnDuration} from '../src/rigid-flip.ts'
test('rigid flip rotates front out and correctly oriented back in; reverse retraces',()=>{
 for(const [p,angle,side] of [[0,0,0],[.25,45,0],[.5,90,null],[.75,135,1],[1,180,1]] as const){
  const a=rigidPose(0,p),b=rigidPose(1,1-p)
  assert.equal(a.angle,angle);assert.equal(a.visible,side);assert.deepEqual(a,b)
 }
 assert.equal(rigidPose(0,-1).angle,0);assert.equal(rigidPose(1,2).angle,0)
 // Pairwise distances of vertices invariant under the rigid turn.
 const vertices=[[-3,-2,.02],[3,2,.02],[-3,2,-.02],[3,-2,-.02]]
 for(let i=0;i<=20;i++){
  const a=rigidPose(0,i/20).angle*Math.PI/180
  const transformed=vertices.map(([x,y,z])=>[x*Math.cos(a)+z*Math.sin(a),y,-x*Math.sin(a)+z*Math.cos(a)])
  for(let j=0;j<vertices.length;j++)for(let k=0;k<vertices.length;k++){
   const distance=(v:number[][])=>Math.hypot(...v[j].map((n,nth)=>n-v[k][nth]))
   assert.ok(Math.abs(distance(vertices)-distance(transformed))<1e-9)
  }
 }
})
test('monotonic gentle easing and bounded duration',()=>{
 assert.equal(turnEase(0),0);assert.equal(turnEase(1),1);assert.equal(turnEase(.5),.5)
 for(let n=0;n<100;n++)assert.ok(turnEase(n/100)<=turnEase((n+1)/100))
 assert.ok(turnDuration(0)<turnDuration(1));assert.equal(turnDuration(1),turnDuration(2))
})
test('actual app uses live two-sided slab, culling, edges, stable pointer target and fallback-independent animation',()=>{
 const css=readFileSync(new URL('../src/rigid-flip.css',import.meta.url),'utf8')
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8')
 assert.match(css,/transform-style:preserve-3d/)
 assert.match(css,/backface-visibility:hidden/)
 assert.match(css,/\.card-body \.back\{transform:rotateY\(180deg\) translateZ/)
 for(const name of ['left','right','top','bottom'])assert.match(main,new RegExp('card-edge '+name))
 assert.doesNotMatch(main,/snapshotFace|createPageCurl|curl-canvas|clipPath/)
 assert.match(main,/card\.addEventListener\('lostpointercapture'/)
 assert.match(main,/window\.addEventListener\('resize'/)
 assert.match(main,/version!==animationVersion/)
 assert.match(main,/front\.inert=true;back\.inert=true/)
 assert.match(css,/place-items:center;width:44px;height:44px/)
 assert.doesNotMatch(main,/class="hint"/)
})
