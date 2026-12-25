import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {agentFiles} from '../scripts/agent-catalogue.mjs'
import {catalogueData,matchLink,parseLink} from '../src/smart/route.ts'
import {localCard,localEdits} from '../src/smart/local-card.ts'
import {withEdits,wordsOn,readEdits} from '../src/card-edits.ts'
import sample from './fixtures/demo-profile.json' with {type:'json'}
import {homeDesign} from '../src/sample-person.ts'
import {catalogue,fields,change} from '../src/smart/match.ts'
import {initialSelection} from '../src/settings-state.ts'
import {cardDownloadUrl,readExportOptions,readExportFinish,readExportStrength} from '../src/export-route.ts'

const dir=new URL('../public/api/v1/',import.meta.url)
const data=agentFiles(),root='https://example.org/a-fork/'
test('the welcome card matches look 68 and round-trips without changing legacy QR links or fork defaults',()=>{
 const home=homeDesign(sample),look=catalogue[67].look,empty=new URLSearchParams()
 assert.equal(home.theme,'quantum-computer')
 assert.deepEqual(home,{...look.selection,textFinish:look.finish,effectStrength:look.strength})
 const saved={material:'walnut',theme:'coffee',effect:'none'},storage={getItem:()=>JSON.stringify(saved)}
 assert.deepEqual(initialSelection(home,empty,storage),saved)
 const previous=catalogue[69].look.selection
 assert.deepEqual(initialSelection(home,new URLSearchParams({preview:'1',...previous}),storage),previous)
 const query=new URL(cardDownloadUrl(root,look.selection,sample,'en',look.finish,look.strength)).searchParams
 assert.deepEqual(readExportOptions(sample,query).selection,look.selection)
 assert.equal(readExportFinish(sample,query),look.finish)
 assert.equal(readExportStrength(sample,query),look.strength)
 assert.equal(readExportOptions(sample,empty).selection.theme,'ai-robots')
 for(const change of [{name:'Avery'},{demoContact:false},saved,{effectStrength:20},{textFinish:'ink'}]){
  const profile={...sample,...change}
  assert.equal(homeDesign(profile),profile)
 }
})
test('all seven static documents match the generated API and the guide has working relative links',()=>{
 assert.deepEqual(Object.keys(data).sort(),['catalog','effects','finishes','materials','schema','templates','themes'])
 for(const [key,doc] of Object.entries(data)){
  assert.deepEqual(JSON.parse(readFileSync(new URL(key+'.json',dir),'utf8')),doc)
 }
 const guide=new URL(data.catalog.guide,dir),text=readFileSync(guide,'utf8')
 for(const [,path] of text.matchAll(/\]\(([^)]+)\)/g)){
  const url=new URL(path,guide)
  if(url.hash)assert.ok(parseLink(url.hash,root))
  else assert.ok(readFileSync(url).length>0)
 }
 for(const [name,asset] of Object.entries(data.catalog.assets)){
  assert.equal(asset.url,name+'.json')
  assert.equal(asset.count,data[name].length)
 }
 for(const spec of data.schema.examples)assert.ok(parseLink(matchLink(root,spec),root))
})
test('every full design example opens with both faces populated and preserves the current identity',()=>{
 const guide=readFileSync(new URL(data.catalog.guide,dir),'utf8')
 const links=Array.from(guide.matchAll(/\]\(\.\/(#match\?[^)]+)\)/g),m=>m[1])
 assert.ok(links.length)
 const live=catalogueData()
 assert.equal(live.example,data.catalog.example)
 for(const fragment of [...links,live.example,...data.schema.examples.map(spec=>matchLink(root,spec))]){
  const preview=parseLink(fragment,root)
  assert.equal(preview?.mode,'both',fragment)
  const {spec,proposal:{draft}}=preview
  assert.equal(spec.looks.length,1)
  assert.ok(Number.isInteger(spec.strength))
  assert.ok(live.languages.includes(spec.lang))
  const before=wordsOn(sample,spec.lang)
  const next=change(sample,null,sample.theme,spec.lang,draft)
  const after=wordsOn(withEdits(sample,next),spec.lang)
  for(const key of fields){
   assert.ok(draft[key]?.trim(),key)
   assert.equal(after[key],draft[key])
  }
  for(const key of ['name','company','email','telephone'])assert.equal(after[key],before[key])
 }
})
test('each swatch and each live template has an addressable WebP and all recommendations resolve',()=>{
 const paths=new Set(),live=catalogueData()
 for(const key of ['themes','materials','effects','templates']){
  for(const row of data[key]){
   const path=new URL(row.preview,dir)
   assert.ok(path.href.startsWith(dir.href+'images/'+key+'/'))
   const bytes=readFileSync(path)
   assert.equal(bytes.toString('ascii',0,4),'RIFF')
   assert.equal(bytes.toString('ascii',8,12),'WEBP')
   paths.add(path.href)
  }
 }
 assert.equal(paths.size,252)
 for(const key of ['themes','materials','effects','finishes'])assert.deepEqual(data[key].map(x=>x.id),live[key])
 for(const row of data.themes){
  assert.ok(row.industries.length&&row.personality.length&&row.exampleRole&&row.looks.length,row.id)
  for(const id of row.looks)assert.equal(data.templates[id-1].theme,row.id)
  for(const id of row.recommendedMaterials)assert.ok(live.materials.includes(id),id)
  for(const id of row.recommendedEffects)assert.ok(live.effects.includes(id),id)
 }
 for(const row of data.materials)assert.ok(row.color&&row.texture&&row.use)
 for(const row of [...data.themes,...data.effects]){
  const [low,high]=row.recommendedStrength
  assert.ok(low>=0&&high>=low&&high<=100)
 }
 for(const row of data.finishes){
  assert.ok(row.use&&row.examples.length)
  for(const id of row.examples)assert.equal(live.looks[id-1].finish,row.id)
 }
 assert.deepEqual(data.templates.map(({group,preview,...row})=>row),live.looks)
 assert.equal(data.templates[12].effect,'none')
})
test('a separate local card fills both faces, clears omitted sample details and survives the editor store',()=>{
 const spec={looks:[70],title:'Designer',lang:'en'}
 const local=localCard({name:'Example',company:'One',email:'test@example.org',headline:'Design',area1:'Research',qrUrl:'https://example.org/',linkLabel:'Work',linkUrl:'https://example.org/work'})
 const href=matchLink(root,spec),draft=parseLink(href,root).proposal.draft
 assert.doesNotMatch(href,/test@|Example|Research|work/)
 const edits=localEdits(local,draft,'ai-robots','en')
 const stored=readEdits({getItem:()=>JSON.stringify(edits)},'key')
 for(const lang of data.catalog.languages){
  const words=wordsOn(withEdits(sample,stored),lang)
  assert.equal(words.title,'Designer')
  for(const [key,value] of Object.entries(local))assert.equal(words[key],value)
  for(const key of ['address','telephone','alternateName','area2','area3','tagline'])assert.equal(words[key],'')
 }
})
test('URL and local card APIs reject malformed or misplaced data before preview',()=>{
 for(const value of [null,{},[],{name:' '},{name:'X',email:'bad'},{name:'X',qrUrl:'javascript:alert(1)'},{name:'X',linkUrl:'https://user:pass@example.org',linkLabel:'Y'},{name:'X',linkLabel:'missing'},{name:'<img>'},{name:'x'.repeat(121)},{name:'Y',hidden:true}])assert.throws(()=>localCard(value))
 for(const spec of [{name:'Y'},{looks:[1],company:'A'},{looks:[1],email:'test@example.org'},{strength:'55'},{theme:'unknown'}])assert.throws(()=>matchLink(root,spec))
})
