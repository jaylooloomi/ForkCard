import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {catalog} from '../src/assets/catalog.ts'
import {initialSelection,normalizeSelection} from '../src/settings-state.ts'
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
 const css=readFileSync(new URL('../src/portrait.css',import.meta.url),'utf8')
 assert.match(css,/\.card-shell\s*\{[^}]*flex:\s*0 0 auto;[^}]*aspect-ratio:\s*5\s*\/\s*3;/s)
 assert.match(css,/safe-area-inset-top/);assert.match(css,/safe-area-inset-bottom/)
 const scene=readFileSync(new URL('../src/scene.ts',import.meta.url),'utf8')
 assert.match(scene,/height=Math\.max\(ART_HEIGHT,ART_WIDTH\*h\/w\),width=height\*w\/h/)
 assert.match(scene,/camera\.left=-width\/2;camera\.right=width\/2/)
 const copy=readFileSync(new URL('../src/card-copy.css',import.meta.url),'utf8')
 assert.match(copy,/\.back-copy\{top:8%;left:8\.5%;right:auto;width:60%;max-width:60%\}/)
 assert.match(copy,/\.qr-link\{top:8%;right:7%;width:20%/)
 for(const [w,h] of [[390,844],[360,780],[844,390],[1440,900]]) {
   const reserve=h<=550&&w>h?118:w>600?220:185
   const width=Math.min(w*.94,860,(h-reserve)*5/3),height=width*3/5
   assert.ok(Math.abs(width/height-5/3)<1e-10)
   assert.ok(width<=w&&height+reserve<=h+1e-6)
 }
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8')
 assert.match(main,/installSettings\(/);assert.match(main,/forkcard:preferences:v1:/);assert.match(main,/settings\.setRenderer\('fallback'\)/)
})
