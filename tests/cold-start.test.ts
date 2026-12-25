import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {startColdWork,assertRenderedContext,isWebGLUnavailable,WebGLUnavailable} from '../src/cold-start.ts'
import {bootFailureMessage,bootRetryLabel} from '../src/preview-copy.ts'
import {locales} from '../src/config.ts'
import {createLatestPreviewQueue} from '../src/preview-queue.ts'
function deferred<T>(){let resolve!:(x:T)=>void;const promise=new Promise<T>(r=>{resolve=r});return{promise,resolve}}
test('cold gate waits for both face preparation and fonts; cancellation discards any late candidate',async()=>{
 const front=deferred<string>(),back=deferred<string>(),fonts=deferred<string>(),disposed:string[][]=[]
 const boot=startColdWork(async current=>{await front.promise;await back.promise;await fonts.promise;return ['ready',String(current())]},v=>disposed.push(v),500)
 let result:string[]|null|undefined
 boot.promise.then(x=>{result=x})
 front.resolve('front');back.resolve('back');await new Promise(r=>setImmediate(r));assert.equal(result,undefined)
 boot.cancel();assert.equal(await boot.promise,null)
 fonts.resolve('fonts');await new Promise(r=>setImmediate(r));assert.deepEqual(disposed,[['ready','false']])
})
test('timeout is finite and ignores late success; new request can commit',async()=>{
 const first=deferred<string>(),discarded:string[]=[]
 const boot=startColdWork(()=>first.promise,x=>discarded.push(x),10)
 await assert.rejects(boot.promise,/timed out/)
 first.resolve('stale');await new Promise(r=>setImmediate(r));assert.deepEqual(discarded,['stale'])
 const next=startColdWork(async()=> 'actual selection',()=>{},100)
 assert.equal(await next.promise,'actual selection')
})
test('rapid cold selections cancel obsolete queue job and do not reveal a stale candidate',async()=>{
 const old=deferred<string>(),commits:string[]=[],discarded:string[]=[],errors:unknown[]=[]
 let cancel=()=>{}
 const queue=createLatestPreviewQueue<{id:string},string>({
  loading:()=>{},prepare:j=>{const c=startColdWork(()=>j.selection.id==='old'?old.promise:Promise.resolve(j.selection.id),x=>discarded.push(x),500);cancel=c.cancel;return c.promise},
  commit:x=>commits.push(x),discard:x=>discarded.push(x),failed:e=>errors.push(e)
 })
 queue.request({id:'old'});await new Promise(r=>setImmediate(r));cancel();queue.request({id:'latest'})
 await queue.idle();assert.deepEqual(commits,['latest']);old.resolve('old');await new Promise(r=>setImmediate(r))
 assert.deepEqual(discarded,['old']);assert.deepEqual(errors,[])
})
test('only genuine WebGL unavailable errors qualify for fallback, and both actual buffers must be usable',()=>{
 const canvas=(gl:unknown)=>({getContext:()=>gl}) as HTMLCanvasElement
 assert.throws(()=>assertRenderedContext(canvas(null)),WebGLUnavailable)
 assert.throws(()=>assertRenderedContext(canvas({isContextLost:()=>true})),WebGLUnavailable)
 assert.throws(()=>assertRenderedContext(canvas({isContextLost:()=>false,drawingBufferWidth:1,drawingBufferHeight:2})),/dimensions/)
 assert.doesNotThrow(()=>assertRenderedContext(canvas({isContextLost:()=>false,drawingBufferWidth:400,drawingBufferHeight:240})))
 const rendered={isContextLost:()=>false,drawingBufferWidth:400,drawingBufferHeight:240,readPixels:(...args:unknown[])=>((args[6] as Uint8Array)[3]=255)}
 assert.doesNotThrow(()=>assertRenderedContext(canvas(rendered),true))
 assert.throws(()=>assertRenderedContext(canvas({...rendered,readPixels:()=>{}}),true),/empty/)
 assert.equal(isWebGLUnavailable(Error('Error creating WebGL context.')),true)
 for(const error of [Error('Initial preview timed out'),Error('asset failed'),Error('font failed')])assert.equal(isWebGLUnavailable(error),false)
})
test('source gates initial artwork and QR only on viewer; removes gate after both real frames and localized font load',()=>{
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8')
 const css=readFileSync(new URL('../src/card-face.css',import.meta.url),'utf8')
 assert.ok(main.indexOf("query.get('view')==='download'")<main.indexOf("root.dataset.boot='loading'"))
 assert.ok(main.indexOf("root.dataset.boot='loading'")<main.indexOf('mount.innerHTML='))
 assert.match(main,/const home=homeDesign\(p\)/)
 assert.match(main,/let baseline=query\.get\('preview'\)==='1'\?p:home/)
 assert.match(main,/if\(storage\?\.getItem\(preferenceKey\)\)baseline=p/)
 assert.match(main,/initialSelection\(baseline,query,storage,preferenceKey\)/)
 assert.match(main,/previewShown=true,loadingTimer/)
 assert.match(main,/await prepareCardFonts\(cardOf\(own\),fontLocale\)/)
 assert.match(main,/scene\.setActive\(true\);assertRenderedContext\(canvas,true\)/)
 assert.match(main,/if\(bootUnrevealed\)for\(const canvas of candidate.canvases\)assertRenderedContext\(canvas\)/)
 assert.match(main,/settings\.commit\(applied\)\s*bootUnrevealed=false;root\.dataset\.boot='ready'/)
 assert.match(main,/bootUnrevealed&&!isWebGLUnavailable\(error\)/)
 assert.match(main,/card\.inert=bootUnrevealed/)
 assert.match(css,/:root:is\(\[data-boot="loading"\],\[data-boot="failed"\]\) \.card-shell\{visibility:hidden;pointer-events:none\}/)
 assert.match(css,/:root:is\(\[data-boot="loading"\],\[data-boot="failed"\]\) \.card-shell \*\{visibility:hidden!important\}/)
 // It keeps its size while hidden: WebGL measures it.
 assert.doesNotMatch(css,/data-boot[^{]*card-shell\{[^}]*display:none/)
 for(const l of locales){assert.ok(bootFailureMessage(l));assert.ok(bootRetryLabel(l))}
})
