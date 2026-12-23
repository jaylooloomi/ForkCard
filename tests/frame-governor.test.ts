import test from 'node:test'
import assert from 'node:assert/strict'
import {FrameGovernor,QUALITY} from '../src/frame-governor.ts'
/** Plays `seconds` of frames whose length depends on the level; returns the levels passed through. */
function play(g:FrameGovernor,seconds:number,ms:(level:number,i:number)=>number,from=1){
 const seen=[g.level];g.active=1;let t=from;for(let i=0;t<from+seconds*1000;i++){t+=ms(g.level,i);g.frame(t);if(g.level!==seen.at(-1))seen.push(g.level)}
 return seen
}
test('a machine that keeps up never leaves full quality',()=>{
 for(const ms of [16.7,11.1,8.3,6.9])assert.deepEqual(play(new FrameGovernor(),120,()=>ms),[0])
 assert.deepEqual(QUALITY[0],{world:1,scale:1})
})
test('a slow GPU steps down only as far as it needs to',()=>{
 assert.deepEqual(play(new FrameGovernor(),5,l=>[40,28,17,12][l]!),[0,1,2])
 assert.deepEqual(play(new FrameGovernor(),120,l=>[90,70,50,38][l]!),[0,1,2,3],'the lowest level is kept while it helps')
 assert.deepEqual(play(new FrameGovernor(),60,l=>[900,700,520,400][l]!),[0,1,2,3],'even at one or two frames per second')
})
test('quality returns after a passing slowdown, and failed attempts become rare',()=>{
 const g=new FrameGovernor();assert.deepEqual(play(g,2.6,()=>28),[0,1]);assert.deepEqual(play(g,30,()=>16.7,1e5),[1,0])
 const seen=play(new FrameGovernor(),600,l=>[40,17][l]??17);assert.ok(seen.length>=4&&seen.length<=18,'changes in ten minutes: '+seen.length);assert.ok(Math.max(...seen)<=1)
})
test('a display capped at 30 Hz gets its full quality back for good, also with a stall',()=>{
 for(const hitch of [33.3,245]){
  const g=new FrameGovernor();assert.deepEqual(play(g,120,(l,i)=>i===30?hitch:33.3),[0,1,2,3,0])
  g.renew();assert.deepEqual(play(g,60,()=>33.3,1e6),[0],'a new look does not repeat the search')
 }
 const g=new FrameGovernor();play(g,5,l=>[40,28,17][l]!);assert.equal(g.level,2);g.renew()
 assert.deepEqual(play(g,60,()=>33.3,1e6),[2,3,0],'also when the cap arrives later')
})
test('a known level carries over to the next look',()=>{
 const cost=(l:number)=>[90,70,50,38][l]!,g=new FrameGovernor();play(g,60,cost);g.renew();assert.equal(g.level,3)
 const seen=play(g,60,cost,1e6);assert.equal(seen.at(-1),3);assert.ok(seen.length<=3,'at most one probe at full quality')
})
test('turns, pauses and background tabs do not count as slow rendering',()=>{
 let i=0;assert.deepEqual(play(new FrameGovernor(),120,()=>++i%50?16.7:900),[0]);assert.deepEqual(play(new FrameGovernor(),600,()=>++i%50?16.7:60000),[0])
 const g=new FrameGovernor();g.active=2;for(let t=1;t<60000;t+=60)g.frame(t);assert.equal(g.level,0)
 g.active=1;for(let t=60001;t<120000;t+=60){g.rest();g.frame(t)}assert.equal(g.level,0)
})
