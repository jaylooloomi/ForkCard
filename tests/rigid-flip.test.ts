import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rigidPose,turnEase,turnDuration} from '../src/rigid-flip.ts'
import {cardSides} from '../src/site/slab.ts'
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
 assert.match(main,/\$\{cardSides\(\)\}/)
 assert.doesNotMatch(main,/snapshotFace|createPageCurl|curl-canvas|clipPath/)
 assert.match(main,/card\.addEventListener\('lostpointercapture'/)
 assert.match(main,/window\.addEventListener\('resize'/)
 assert.match(main,/version!==animationVersion/)
 assert.match(main,/front\.inert=true;back\.inert=true/)
 // Only the slab leans and turns. The element that takes the gesture stays still.
 assert.match(main,/body\.style\.transform=`rotateX/);assert.doesNotMatch(main,/\bcard\.style\.transform/)
 assert.doesNotMatch(main,/class="hint"/)
})
test('the side of the slab closes round all four corners: no gap, no overhang, lit from one lamp',()=>{
 const r=1.2,pieces=[...cardSides().matchAll(/--a:([\d.]+)deg;--x:([^;]+);--y:([^;]+);--out:([^;]+);--len:([^;]+);--lit:(#fff|#000) (\d+)%/g)]
 assert.equal(pieces.length,20)
 const value=(text:string)=>Number(new Function('return '+text.replaceAll('calc','').replaceAll('var(--corner)',String(r)).replaceAll('cqw','').replaceAll('.6px','0'))())
 const ends=pieces.map(([,angle,x,y,out,length])=>{
  const a=Number(angle)*Math.PI/180,o=value(out!),half=value(length!)/2,cx=value(x!)+Math.cos(a)*o,cy=value(y!)+Math.sin(a)*o
  return {angle:Number(angle),from:[cx+Math.sin(a)*half,cy-Math.cos(a)*half],to:[cx-Math.sin(a)*half,cy+Math.cos(a)*half]}
 }).sort((a,b)=>a.angle-b.angle)
 ends.forEach((piece,i)=>{
  const next=ends[(i+1)%ends.length]!,gap=Math.hypot(piece.to[0]!-next.from[0]!,piece.to[1]!-next.from[1]!)
  assert.ok(gap<.03,`${piece.angle}: ${gap}`)
  for(const [x,y] of [piece.from,piece.to])assert.ok(x!>-.03&&x!<100.03&&y!>-.03&&y!<60.03)
 })
 const lit=new Map(pieces.map(m=>[Number(m[1]),(m[6]==='#fff'?1:-1)*Number(m[7])]))
 assert.ok(lit.get(270)!>0&&lit.get(180)!>0&&lit.get(90)!<0&&lit.get(0)!<0,'light falls from above left')
})
