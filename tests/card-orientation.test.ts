import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {swipeAxis,swipeDistance,cardLocalRect} from '../src/card-orientation.ts'
import {faceAfterSwipe} from '../src/config.ts'
import {fitCard,cardTransform,createLean} from '../src/site/camera.ts'
test('the largest whole 5:3 card fits the place reserved for it, lying or upright, and is moved instead of resized',()=>{
 const boxes=[{left:14,top:62,width:332,height:546},{left:14,top:109,width:362,height:540},{left:20,top:40,width:320,height:150},{left:470,top:110,width:900,height:640},{left:0,top:0,width:0,height:0}]
 for(const box of boxes)for(const rotated of [false,true]){
  const fit=fitCard(box,rotated),w=rotated?fit.width*.6:fit.width,h=rotated?fit.width:fit.width*.6
  if(box.width){
   assert.ok(w<=box.width+1e-9&&h<=box.height+1e-9,'stays inside')
   assert.ok(Math.abs(w-box.width)<1e-9||Math.abs(h-box.height)<1e-9,'uses all the room of one side')
  }else assert.equal(fit.width,1)
  assert.equal(fit.x,box.left+box.width/2);assert.equal(fit.y,box.top+box.height/2)
  const base=900,m=cardTransform(fit,base).match(/^translate3d\((-?[\d.]+)px,(-?[\d.]+)px,0\) scale\(([\d.]+)\) rotate\((0|90)deg\)$/)
  assert.ok(m,'a transform only');assert.equal(m[4],rotated?'90':'0')
  // The origin is the middle of the 900 x 540 layout box, so the middle lands on the middle.
  assert.ok(Math.abs(Number(m[1])+base/2-fit.x)<.01&&Math.abs(Number(m[2])+base*.3-fit.y)<.01)
  assert.ok(Math.abs(Number(m[3])*base-fit.width)<.1)
 }
 // An upright phone gives nearly all its width to the short side of the card.
 assert.ok(fitCard(boxes[1]!,true).width*.6>=390*.8)
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8'),css=readFileSync(new URL('../src/site.css',import.meta.url),'utf8'),face=readFileSync(new URL('../src/card-face.css',import.meta.url),'utf8')
 assert.match(main,/matchMedia\('\(max-width:600px\) and \(orientation:portrait\)'\)/)
 assert.match(main,/isRotated=\(at:View=view\)=>portraitPhone\.matches&&at==='viewer'/)
 for(const view of ['viewer','customise','language'])assert.ok(main.includes(`<i class="spot" data-for="${view}"></i>`),view)
 // An up or down stroke turns the rotated card; the browser may not scroll with it.
 assert.match(face,/\[data-card-orientation=rotated\] \.card\{touch-action:none\}/)
 for(const side of ['top','bottom','left','right'])assert.ok(css.includes('safe-area-inset-'+side),side)
})
test('the lean of the card follows the hand, comes to rest and then stops asking for frames',()=>{
 const poses:[number,number][]=[],frames:((time:number)=>void)[]=[]
 const lean=createLean((x,y)=>poses.push([x,y]),frame=>frames.push(frame))
 lean.set(2,-4);assert.deepEqual(poses,[[2,-4]]);assert.equal(frames.length,0)
 lean.to(5,3,0);lean.to(5,3.5,0);assert.equal(frames.length,1,'one loop however often it is called')
 let time=0,count=0
 while(frames.length){frames.shift()!(time+=16);assert.ok(++count<400,'comes to rest')}
 assert.deepEqual(poses.at(-1),[5,3.5])
 for(const [x,y] of poses)assert.ok(x>1.9&&x<6&&y>-4.1&&y<5)
 lean.nudge(-60,120);assert.equal(frames.length,1)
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
test('only the card turns with the phone; its tools stay outside the moving part and a turn in progress is dropped',()=>{
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8')
 const from=main.indexOf('<div class="card-viewport"'),to=main.indexOf('<section class="caption"'),hand=main.indexOf('<div class="hand"')
 assert.ok(from>0&&to>from&&hand>to)
 const moving=main.slice(from,to)
 assert.match(moving,/<div class="card-shell" role="group">\s*<div class="card" id="card"><div class="card-body" id="card-body">/)
 assert.doesNotMatch(moving,/<button|id="save-link"|role="status"/)
 assert.doesNotMatch(main,/curl-canvas|createPageCurl|class="hint"/)
 const change=main.slice(main.indexOf("portraitPhone.addEventListener('change'"));assert.match(change.slice(0,300),/dragStart=null\s*if\(turning\)completeTurn\(false\)/)
 assert.match(main,/if\(turning!==current\|\|version!==animationVersion\)return/)
 assert.match(main,/if\(settings\.isOpen\(\)\|\|!menu\.hidden/)
 const exp=readFileSync(new URL('../src/download.ts',import.meta.url),'utf8')
 assert.match(exp,/const W=1500,H=900/)
})
