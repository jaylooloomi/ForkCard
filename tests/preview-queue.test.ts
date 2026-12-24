import test from 'node:test'
import assert from 'node:assert/strict'
import {createLatestPreviewQueue} from '../src/preview-queue.ts'
import {previewMessage} from '../src/preview-copy.ts'
import {readFileSync} from 'node:fs'
import {locales} from '../src/config.ts'
import {createAppearanceDraft} from '../src/settings-state.ts'
type Selection={material:string;theme:string;effect:string}
const base={material:'paper-studio',theme:'ai-robots',effect:'none'}
function deferred<T>(){let resolve!:(value:T)=>void,reject!:(error:unknown)=>void;const promise=new Promise<T>((r,j)=>{resolve=r;reject=j});return {promise,resolve,reject}}
test('rapid independent axis changes preserve old preview until newest complete request commits, never stale results',async()=>{
 const jobs:ReturnType<typeof deferred<Selection>>[]=[],started:Selection[]=[],committed:Selection[]=[],discarded:Selection[]=[],errors:unknown[]=[],loading:Selection[]=[]
 let visible=base
 const queue=createLatestPreviewQueue<Selection,Selection>({
  loading:j=>loading.push(j.selection),
  prepare:async j=>{started.push(j.selection);const d=deferred<Selection>();jobs.push(d);return d.promise},
  commit:x=>{committed.push(x);visible=x},discard:x=>discarded.push(x),failed:e=>errors.push(e)
 })
 const first={...base,theme:'ic-design'};queue.request(first)
 const second={...first,material:'jade-resin'};queue.request(second)
 const last={...second,effect:'sakura'};queue.request(last)
 assert.deepEqual(visible,base)
 assert.deepEqual(started,[first]);assert.deepEqual(loading,[first,second,last])
 jobs[0].resolve(first);await new Promise<void>(resolve=>setImmediate(resolve))
 assert.deepEqual(discarded,[first]);assert.deepEqual(started,[first,last]);assert.deepEqual(visible,base)
 jobs[1].resolve(last);await queue.idle()
 assert.deepEqual(committed,[last]);assert.deepEqual(visible,last);assert.deepEqual(errors,[])
})
test('request snapshots survive mutable callers; failed latest selection keeps previous rendered state',async()=>{
 const failure=Error('asset missing'),calls:Selection[]=[],errors:unknown[]=[]
 let previous=base
 const queue=createLatestPreviewQueue<Selection,Selection>({
 loading:()=>{},prepare:async j=>{calls.push(j.selection);if(j.selection.theme==='ic-design')throw failure;return j.selection},
 commit:next=>{previous=next},discard:()=>{},failed:error=>errors.push(error)
 })
 const valid={...base,material:'marble'};queue.request(valid);valid.material='jade-resin';await queue.idle()
 assert.deepEqual(previous,{...base,material:'marble'})
 queue.request({...base,theme:'ic-design',effect:'rain'});await queue.idle()
 assert.equal(errors[0],failure);assert.deepEqual(previous,{...base,material:'marble'})
 assert.deepEqual(calls[1],{...base,theme:'ic-design',effect:'rain'})
})
test('stale failed request is ignored and close retires late candidate without a commit',async()=>{
 const jobs:ReturnType<typeof deferred<Selection>>[]=[],errors:unknown[]=[],discarded:Selection[]=[],commits:Selection[]=[]
 const q=createLatestPreviewQueue<Selection,Selection>({
 loading:()=>{},prepare:async()=>{const d=deferred<Selection>();jobs.push(d);return d.promise},
 commit:x=>commits.push(x),discard:x=>discarded.push(x),failed:e=>errors.push(e)
 })
 q.request(base);q.request({...base,theme:'pets'})
 jobs[0].reject(Error('obsolete'));await new Promise<void>(resolve=>setImmediate(resolve))
 assert.equal(errors.length,0);assert.equal(jobs.length,2)
 q.close();jobs[1].resolve({...base,theme:'pets'});await q.idle()
 assert.equal(commits.length,0);assert.equal(discarded.length,1)
})
test('eight locale messages distinguish loading previous, fallback, failure and success',()=>{
 for(const locale of locales){
  const messages=[previewMessage(locale,'loading'),previewMessage(locale,'loading',true),previewMessage(locale,'fallback'),previewMessage(locale,'failed')]
  assert.equal(new Set(messages).size,4);assert.ok(messages.every(Boolean));assert.equal(previewMessage(locale,'three'),'')
 }
})
test('viewer prepares fresh hidden canvases, validates IDs, keeps old renderer until commit and exposes real loading state',()=>{
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8')
 const css=readFileSync(new URL('../src/card-face.css',import.meta.url),'utf8')
 const prepare=main.slice(main.indexOf('async function preparePreview'),main.indexOf('function boot3d'))
 assert.match(prepare,/loadAssets\(requested\)/)
 assert.match(prepare,/assets\.materialId!==requested\.material\|\|assets\.themeId!==requested\.theme\|\|assets\.effectId!==requested\.effect/)
 assert.match(prepare,/document\.createElement\('canvas'\)/)
 assert.match(prepare,/preview-candidate/)
 assert.doesNotMatch(prepare,/delete root\.dataset\.renderer|scenes\.length=0|root\.dataset\.material=/)
 const commit=main.slice(main.indexOf('function boot3d'),main.indexOf('const previewQueue'))
 assert.match(commit,/scenes\.splice\(0,scenes\.length,\.\.\.candidate\.scenes\)/)
 assert.match(commit,/s\.setActive\(i===face\)/)
 assert.ok(commit.indexOf('candidate.scenes.entries()')<commit.indexOf('scenes.splice('),'new GPU activation must precede retiring active art')
 assert.match(commit,/root\.dataset\.renderer='three'/)
 assert.match(main,/card\.setAttribute\('aria-busy'/)
 assert.match(main,/role="status" aria-live="polite"/)
 assert.match(css,/\.real-scene\.preview-candidate\{opacity:0!important;visibility:hidden!important/)
})

test('only latest successful matching appearance commits its persistence; a failed or stale request never changes applied QR snapshot',()=>{
 const draft=createAppearanceDraft(base,base)
 assert.equal(draft.commit(base),'none') // no write on default initial preview
 const first=draft.choose('theme','ic-design')!
 const second=draft.choose('material','marble')!
 assert.deepEqual(second,{...base,theme:'ic-design',material:'marble'})
 assert.equal(draft.choose('effect','not-an-id'),null)
 assert.deepEqual(draft.applied(),base)
 assert.equal(draft.commit(first),null)
 assert.deepEqual(draft.applied(),base)
 const latest=draft.choose('effect','rain')!
 assert.deepEqual(draft.requested(),latest)
 assert.equal(draft.commit(latest),'save')
 assert.deepEqual(draft.applied(),latest)
 assert.equal(draft.commit(latest),'none')
 const reset=draft.reset()
 assert.deepEqual(draft.applied(),latest)
 assert.equal(draft.commit(reset),'reset')
 assert.deepEqual(draft.applied(),base)
})
test('UI changes requested state without writing storage or changing QR until successful render commit',()=>{
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8')
 const settings=readFileSync(new URL('../src/settings.ts',import.meta.url),'utf8')
 assert.match(main,/cardQrTarget\(location.href,applied,shown,locale,textFinish,strength\)/)
 assert.match(main,/s=>\{selected=s;requestPreview\(\)\}/)
 assert.match(main,/applied=\{\.\.\.job.selection\};person=candidate\.card;shown=cardOf\(person\);settings.commit\(applied\)/)
 const choose=settings.slice(settings.indexOf('function choose'),settings.indexOf('function fly'))
 assert.doesNotMatch(choose,/localStorage|cleanPreviewUrl|\.commit\(/)
 const commit=settings.slice(settings.indexOf('function commit'),settings.indexOf('function close'))
 assert.match(commit,/draft.commit\(applied\)/)
 assert.match(commit,/localStorage.setItem\(key,JSON.stringify\(applied\)\)/)
})
