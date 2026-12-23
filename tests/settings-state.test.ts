import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {catalog} from '../src/assets/catalog.ts'
import {initialSelection,normalizeSelection} from '../src/settings-state.ts'
import {locales,profileForLocale,type Profile} from '../src/config.ts'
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
 const copy=readFileSync(new URL('../src/card-copy.css',import.meta.url),'utf8')
 const shared=copy.match(/\.front-copy,\.back-copy\s*\{[^}]*left:([\d.]+)%;right:auto;width:([\d.]+)%;max-width:([\d.]+)%/)
 const qr=readFileSync(new URL('../src/card-qr.css',import.meta.url),'utf8')
 const qrStyle=copy.match(/\.qr-link\s*\{[^}]*top:([\d.]+)%;right:([\d.]+)%;padding:([\d.]+)cqw/)
 const qrWidth=qr.match(/#qr-link\s*\{width:([\d.]+)%/)
 assert.ok(shared&&qrStyle&&qrWidth,'protected columns and explicit QR dimensions')
 const [left,width,maxWidth]=shared.slice(1).map(Number),[top,right,padding]=qrStyle.slice(1).map(Number),qrPercent=Number(qrWidth[1])
 assert.equal(left,8.5);assert.equal(width,59);assert.equal(maxWidth,59);assert.equal(top,8)
 assert.equal(qrPercent,27);assert.match(qr,/right:4\.5%;top:6\.5%;padding:0/);assert.ok(100-4.5-qrPercent-left-width>=1)
 assert.match(copy,/\.back-copy\{top:8\.5%/)
 assert.match(copy,/overflow-wrap:break-word/)
 assert.match(copy,/grid-template-columns:minmax\(0,1fr\)/)
 assert.match(copy,/\.expertise\{[^}]*width:100%/)
 assert.match(qr,/max-width:232px/)
 // The places site.css keeps for the card on these screens.
 for(const [box,upright] of [[{left:14,top:62,width:362,height:610},true],[{left:14,top:62,width:332,height:546},true],[{left:310,top:54,width:506,height:272},false],[{left:483,top:103,width:909,height:666},false]] as const) {
   const {width}=fitCard(box,upright)
   // With the quiet-zone preserved by drawCardQr, the minimum displayed
   // bitmap is at least the 64px tested by the QR decoder.
   assert.ok(Math.min(width*qrPercent/100,232)>=64)
 }
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8')
 assert.match(main,/installSettings\(/);assert.match(main,/forkcard:preferences:v1:/);assert.match(main,/showPreviewPhase\('fallback'\)/);assert.match(main,/settings\.setRenderer\(phase,scenes\.length===2\)/)
})

test('all eight demo profile translations fit reserved horizontal print columns under a conservative source-level text estimate',t=>{
 // Git may check text out with CRLF on Windows; the proof covers the text.
 const text=(path:string)=>readFileSync(new URL(path,import.meta.url),'utf8').replace(/\r\n/g,'\n')
 const raw=text('../profile.json')
 // Demo-specific metrics are not a mandatory length limit for somebody else's
 // intentionally customized fork. Generic column/QR geometry is always tested.
 if(createHash('sha256').update(raw).digest('hex')!=='8a6fed2dce97bb16a4ed4dc69a1fd8f52b4fea0fd6574e7e4ece5c47f6f281aa'){
   t.skip('personalized profile; manually verify its localized text fit')
   return
 }
 const profile=JSON.parse(raw) as Profile
 assert.equal(profile.name,'Linden Wren')
 assert.equal(profile.alternateName,'葉知微')
 for(const locale of locales){
   const value=profileForLocale(profile,locale)
   assert.ok(['Linden Wren','葉知微','リンデン・レン','린든 렌'].includes(value.name))
   assert.ok(['Linden Wren','葉知微','Linden Wren · 葉知微'].includes(value.alternateName))
 }
 const copy=readFileSync(new URL('../src/card-copy.css',import.meta.url),'utf8')
 const proof=JSON.parse(readFileSync(new URL('./profile-layout-proof.json',import.meta.url),'utf8'))
 assert.equal(proof.profileSha256,createHash('sha256').update(raw).digest('hex'))
 assert.equal(proof.fontCoverageSha256,createHash('sha256').update(text('../src/assets/fonts/coverage.json')).digest('hex'))
 assert.equal(proof.bodySize,47.25);assert.equal(proof.backLimit,570)
 // Assert the actual typography tokens used by this estimate, including long-field overrides.
 for(const [selector,size] of [['name','5.4'],['alternate','2.6'],['title','2.65'],['company','2.3'],['agents','3.9'],['tagline','3.15']]){
   assert.match(copy,new RegExp('#'+selector+'\\[data-long=true\\]\\{font-size:'+size.replace('.','\\.')+'cqw\\}'))
 }
 // Source-level sanity check, not a browser/font measurement. CJK glyphs
 // are a full em; broad Latin capitals get more space than lowercase.
 const em=(s:string)=>Array.from(s).reduce((sum,c)=>sum+(/[\u3000-\u30ff\u3400-\u9fff\uac00-\ud7af]/u.test(c)?1:/\s/u.test(c)?.34:/[MW]/u.test(c)?.95:/[A-Z]/u.test(c)?.78:/[\p{L}\p{N}]/u.test(c)?.62:.55),0)
 const lines=(s:string|undefined,limit:number,normal:number,long:number)=>{const text=s||'';const size=text.length>limit?long:normal;return [Math.max(1,Math.ceil(em(text)*size/59)),size] as const}
 for(const locale of locales){
   const p=profileForLocale(profile,locale)
   const name=lines(p.name,16,6.2,5.4),alt=lines(p.alternateName,12,2.8,2.6),title=lines(p.title,12,3.05,2.65),company=lines(p.company,16,2.55,2.3)
   const headline=lines(p.headline,20,4.50,3.9),tagline=lines(p.tagline,45,3.15,3.15)
   const areas=(p.expertise||[]).map(value=>lines(value,1000,3.15,3.15))
   for(const [count] of [name,alt,title,company,headline,tagline,...areas])assert.ok(count<=2,locale+' source copy exceeds two lines')
   assert.equal(areas.length,3)
   const frontBottom=6.24+name[0]*name[1]*1.18+.45+alt[0]*alt[1]*1.2+1.65+title[0]*title[1]*1.21+.7+company[0]*company[1]*1.27+1.76
   const actual=proof.locales[locale]
   assert.ok(actual.headlineWidths.every((n:number)=>n<=885)&&actual.taglineWidths.every((n:number)=>n<=885)&&actual.expertiseWidths.every((row:number[])=>row.every(n=>n<=858)),locale+' actual print text width')
   assert.ok(actual.backBottom<proof.backLimit,locale+' actual measured layout reaches lower scene')
   assert.ok(frontBottom<36,locale+' front inferred height reaches lower scene')

 }
})
