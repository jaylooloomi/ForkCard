import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {catalog} from '../src/assets/catalog.ts'
import {initialSelection,normalizeSelection} from '../src/settings-state.ts'
import {COLUMN,QR} from '../src/card-layout.ts'
import {fitCard} from '../src/site/camera.ts'
const base={material:'paper-studio',theme:'ai-robots',effect:'none'}
const qs=(str='')=>new URLSearchParams(str)
test('settings use all 50 choices independently for 125,000 combinations',()=>{
 for(const entries of Object.values(catalog)){assert.equal(entries.length,50);assert.equal(new Set(entries.map(e=>e.id)).size,50)}
 assert.equal(Object.values(catalog).reduce((n,entries)=>n*entries.length,1),125000)
 for(const m of catalog.materials)assert.equal(normalizeSelection({...base,material:m.id}).material,m.id)
 for(const t of catalog.themes)assert.equal(normalizeSelection({...base,theme:t.id}).theme,t.id)
 for(const e of catalog.effects)assert.equal(normalizeSelection({...base,effect:e.id}).effect,e.id)
})
test('fresh visitor does not save or inherit another profile; explicit local settings stay independent',()=>{
 let reads=0,writes=0,removed=0; const storage={getItem(k:string){reads++;assert.equal(k,'forkcard:own');return null},setItem(){writes++},removeItem(){removed++}}
 assert.deepEqual(initialSelection(base,qs(),storage,'forkcard:own'),base)
 assert.deepEqual([reads,writes,removed],[1,0,0])
 const persisted={...storage,getItem(){return JSON.stringify({material:'brushed-titanium',theme:'pets',effect:'rain'})}}
 assert.deepEqual(initialSelection(base,qs(),persisted,'forkcard:own'),{material:'brushed-titanium',theme:'pets',effect:'rain'})
 assert.deepEqual(initialSelection(base,qs('preview=1&material=marble&theme=INVALID'),persisted),{...base,material:'marble'})
 assert.deepEqual(initialSelection(base,qs('material=marble'),storage,'forkcard:own'),base)
})
test('invalid, malformed or blocked preference storage leaves verified profile defaults intact',()=>{
 const get=(value:string)=>({getItem(){return value},setItem(){},removeItem(){}})
 assert.deepEqual(initialSelection(base,qs(),get('bad JSON')),base)
 assert.deepEqual(initialSelection(base,qs(),get('null')),base)
 assert.deepEqual(initialSelection(base,qs(),get('{"material":"bogus","theme":"pets","effect":"invalid"}')),{...base,theme:'pets'})
 assert.deepEqual(initialSelection(base,qs(),{...get(''),getItem(){throw Error('blocked')}}),base)
})
test('landscape business-card layout explicitly disables flex shrinking and preserves the 90:54 physical ratio',()=>{
 const face=readFileSync(new URL('../src/card-face.css',import.meta.url),'utf8')
 assert.match(face,/\.card-shell\{[^}]*width:100%;aspect-ratio:5 \/ 3;container-type:inline-size\}/)
 assert.match(readFileSync(new URL('../src/site.css',import.meta.url),'utf8'),/\.card-viewport\{position:absolute;[^}]*aspect-ratio:5 \/ 3/)
 const scene=readFileSync(new URL('../src/scene.ts',import.meta.url),'utf8')
 assert.match(scene,/height=Math\.max\(ART_HEIGHT,ART_WIDTH\*h\/w\),width=height\*w\/h/)
 assert.match(scene,/camera\.left=-width\/2;camera\.right=width\/2/)
 // The text column, the space beside it and the QR code share one card: left 8.5, 54 of text, 27 of code, 4.5 to the edge.
 const css=readFileSync(new URL('../src/card-qr.css',import.meta.url),'utf8'),qrStyle=css.match(/\.qr-link\{position:absolute;left:([\d.]+)%;top:([\d.]+)%;width:([\d.]+)%/)
 assert.ok(qrStyle,'explicit QR dimensions')
 const [left,top,qrPercent]=qrStyle.slice(1).map(Number)
 assert.deepEqual([left*15,top*9,qrPercent*15],[QR.left,QR.top,QR.size].map(n=>+n.toFixed(6)))
 assert.ok(QR.left-COLUMN.left-COLUMN.width>=60);assert.ok(1500-QR.left-QR.size>=60)
 assert.doesNotMatch(css,/max-width|@media/)
 // The places site.css keeps for the card on these screens.
 for(const [box,upright] of [[{left:14,top:62,width:362,height:610},true],[{left:14,top:62,width:332,height:546},true],[{left:310,top:54,width:506,height:272},false],[{left:483,top:103,width:909,height:666},false]] as const) {
   const {width}=fitCard(box,upright)
   // With the quiet-zone preserved by drawCardQr, the minimum displayed
   // bitmap is at least the 64px tested by the QR decoder.
   assert.ok(width*qrPercent/100>=64)
 }
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8')
 assert.match(main,/installSettings\(/);assert.match(main,/forkcard:preferences:v1:/);assert.match(main,/showPreviewPhase\('fallback'\)/);assert.match(main,/settings\.setRenderer\(phase,scenes\.length===2\)/)
})
