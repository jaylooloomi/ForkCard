import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {swipeAxis,swipeDistance,cardLocalRect} from '../src/card-orientation.ts'
import {faceAfterSwipe} from '../src/config.ts'
test('portrait responsive wrapper fits the rotated 5:3 card, safe area, browser toolbar and controls',()=>{
 const cases=[
  {w:360,h:780,left:0,right:0,top:0,bottom:0},
  {w:390,h:844,left:0,right:0,top:47,bottom:34},
  {w:390,h:480,left:0,right:0,top:47,bottom:34},
  {w:360,h:420,left:20,right:20,top:25,bottom:20}
 ]
 for(const {w,h,left,right,top,bottom} of cases){
  const screenWidth=w-Math.max(12,left)-Math.max(12,right)
  const screenHeight=h-190-top-bottom
  const cardWidth=Math.min(screenWidth*5/3,Math.max(1,screenHeight))
  const cardHeight=cardWidth*3/5
  assert.ok(Math.abs(cardWidth/cardHeight-5/3)<1e-9)
  assert.ok(cardHeight<=screenWidth+1e-9&&cardWidth<=screenHeight+1e-9)
  assert.ok(cardHeight>0&&cardWidth>0)
  if(h>=780)assert.ok(cardHeight>=w*.85,'use most of mobile width when enough height')
 }
 const css=readFileSync(new URL('../src/portrait.css',import.meta.url),'utf8')
 assert.match(css,/\.card-viewport\{display:contents\}/)
 assert.match(css,/@media\(max-width:600px\) and \(orientation:portrait\)/)
 assert.match(css,/width:calc\(var\(--rotated-long-side\) \* \.6\);height:var\(--rotated-long-side\)/)
 assert.match(css,/transform:translate\(-50%,-50%\) rotate\(90deg\)/)
 assert.match(css,/--portrait-visible-height:100dvh/)
 assert.match(css,/safe-area-inset-left/);assert.match(css,/safe-area-inset-right/)
 assert.match(css,/\.card\{touch-action:none\}/)
 const rotationOccurrences=css.match(/rotate\(90deg\)/g)||[]
 assert.equal(rotationOccurrences.length,1,'rotation CSS confined to portrait phone')
})
test('portrait natural vertical swipe plus legacy horizontal swipe, with axis locking and diagonal rejection',()=>{
 assert.equal(swipeAxis(2,-80,true),'y')
 assert.equal(swipeAxis(80,2,true),'x')
 assert.equal(swipeAxis(2,-80,false),null)
 assert.equal(swipeAxis(80,2,false),'x')
 assert.equal(swipeAxis(40,40,true),null)
 assert.equal(swipeAxis(4,9,true),null)
 assert.equal(swipeDistance(5,-90,'y'),-90)
 assert.equal(swipeDistance(-90,4,'x'),-90)
 assert.equal(faceAfterSwipe(0,swipeDistance(5,-90,'y'),0),1)
 assert.equal(faceAfterSwipe(0,swipeDistance(5,90,'y'),1),0)
 assert.equal(faceAfterSwipe(0,swipeDistance(-90,5,'x'),0),1)
 assert.equal(faceAfterSwipe(0,swipeDistance(90,5,'x'),1),0)
})
test('rotated screen rectangles invert to physical landscape capture coordinates',()=>{
 const box={left:20,top:40,width:300,height:500}
 const rotate=(x:number,y:number,w:number,h:number)=>({left:box.left+box.width-y-h,top:box.top+x,width:h,height:w})
 assert.deepEqual(cardLocalRect(box,box,true),{left:20,top:40,width:500,height:300})
 for(const [x,y,w,h] of [[0,0,500,300],[20,80,34,2],[350,40,80,80],[10,10,120,30]]){
  assert.deepEqual(cardLocalRect(rotate(x,y,w,h),box,true),{left:box.left+x,top:box.top+y,width:w,height:h})
 }
 const normal={left:10,top:20,width:500,height:300}
 assert.deepEqual(cardLocalRect(normal,normal,false),normal)
 const curl=readFileSync(new URL('../src/page-curl.ts',import.meta.url),'utf8')
 assert.match(curl,/const box=localRect\(face\)/)
 assert.match(curl,/const rect=localRect\(scene\)/)
 assert.match(curl,/const b=localRect\(qr\)/)
 assert.doesNotMatch(curl,/drawQrTileFrame/)
 assert.match(curl,/const c=localRect\(caption\)/)
})
test('the responsive wrapper includes the rigid card body only, controls and export stay outside',()=>{
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8')
 assert.match(main,/<div class="card-viewport"><div class="card-shell"/)
 assert.match(main,/<div class="card-body" id="card-body">/)
 assert.doesNotMatch(main,/curl-canvas|createPageCurl|class="hint"/)
 assert.match(main,/<nav class="flip-controls"/)
 assert.match(main,/portraitPhone\.addEventListener\('change'/)
 assert.match(main,/if\(turning!==current\|\|version!==animationVersion\)return/)
 assert.match(main,/settings\.isOpen\(\)/)
 const exp=readFileSync(new URL('../src/download.ts',import.meta.url),'utf8')
 assert.match(exp,/const W=1500,H=900/)
})
