import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {agentFiles,guideIntake} from '../scripts/agent-catalogue.mjs'
import {fullPromptFor} from '../src/smart/assistant.ts'
import {catalogueData,matchLink,parseLink,presentation,previewLink,renderLinks} from '../src/smart/route.ts'
import {designEdits,reviewEdits,localCard,localEdits} from '../src/smart/local-card.ts'
import {sampleFields} from '../src/smart/examples.ts'
import {withEdits,wordsOn,readEdits} from '../src/card-edits.ts'
import sample from './fixtures/demo-profile.json' with {type:'json'}
import {homeDesign} from '../src/sample-person.ts'
import {catalogue,fields,change} from '../src/smart/match.ts'
import {initialSelection} from '../src/settings-state.ts'
import {cardDownloadUrl,readExportOptions,readExportFinish,readExportStrength} from '../src/export-route.ts'

const dir=new URL('../public/api/v1/',import.meta.url)
const data=agentFiles(),root='https://example.org/a-fork/'
test('the welcome card matches forest look 8 and round-trips without changing legacy QR links or fork defaults',()=>{
 const home=homeDesign(sample),look=catalogue[7].look,empty=new URLSearchParams()
 assert.equal(home.theme,'forest')
 assert.deepEqual(home,{...look.selection,textFinish:look.finish,effectStrength:look.strength})
 const saved={material:'walnut',theme:'coffee',effect:'none'},storage={getItem:()=>JSON.stringify(saved)}
 assert.deepEqual(initialSelection(home,empty,storage),saved)
 const previous=catalogue[67].look.selection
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
test('all eight static documents match the generated API and the guide has working relative links',()=>{
 assert.deepEqual(Object.keys(data).sort(),['agent','catalog','effects','finishes','materials','schema','templates','themes'])
 for(const [key,doc] of Object.entries(data)){
  assert.deepEqual(JSON.parse(readFileSync(new URL(key+'.json',dir),'utf8')),doc)
 }
 const guide=new URL(data.catalog.guide,dir),text=readFileSync(guide,'utf8')
 assert.ok(text.replaceAll('\r\n','\n').includes(guideIntake()))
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
test('workflow, guide, catalog and form resolve inside the deployed fork',()=>{
 const base='https://example.test/team/another-fork/'
 const url=new URL(catalogueData().workflow,base)
 assert.equal(new URL(data.catalog.workflow,url).href,url.href)
 const {agent}=data
 assert.equal(new URL(agent.home,url).href,base)
 for(const key of ['guide','catalog','templates','schema']){
  assert.ok(readFileSync(new URL(agent[key],dir)).length>0)
 }
 const {forms,fieldLabels,required,optional,guided}=agent.intake
 assert.match(guided,/native editable fields/)
 assert.match(guided,/table/)
 assert.match(guided,/Wait for the user/)
 assert.ok(catalogueData().instructions.includes(guided))
 assert.ok(data.catalog.delivery.includes(guided))
 assert.doesNotMatch(data.catalog.delivery,/#brief/)
 assert.deepEqual(required,['name','title','audience','work'])
 assert.equal(optional.length,10)
 for(const lang of agent.languages){
  assert.equal(new URL(forms[lang],url).href,base+'?preview=1&l='+lang+'#brief')
  assert.equal(fieldLabels[lang].length,required.length+optional.length)
 }
})
test('every full design example opens with both faces populated and preserves the current identity',()=>{
 const guide=readFileSync(new URL(data.catalog.guide,dir),'utf8')
 const prefix=fullPromptFor('zh-TW',root).split('\n').at(-1)
 const links=Array.from(guide.matchAll(/`(\d+&[^`]+)`/g),m=>prefix+m[1])
 assert.equal(links.length,2)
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
 assert.equal(paths.size,256)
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
 assert.deepEqual(data.templates.map(({group,preview,alternatives,sample,styles,...row})=>row),live.looks)
 assert.equal(data.templates[12].effect,'none')
})
test('each template has two distinct, shareable alternatives for the same profession',()=>{
 const live=catalogueData()
 for(const row of data.templates){
  assert.deepEqual(row.alternatives,live.alternativesByLook[row.id])
  assert.equal(row.alternatives.length,2)
  const palette=data.themes.find(t=>t.id===row.theme)
  const materials=new Set([row.material])
  for(const override of row.alternatives){
   const link=matchLink(root,{...data.schema.examples[0],looks:[row.id],...override})
   const {spec,mode}=parseLink(link,root)
   assert.equal(mode,'both')
   assert.equal(spec.theme,undefined)
   assert.deepEqual(spec.looks,[row.id])
   assert.ok(palette.recommendedMaterials.includes(spec.material))
   assert.ok(!spec.strength||palette.recommendedEffects.includes(spec.effect))
   assert.ok(spec.strength<=palette.recommendedStrength[1])
   materials.add(spec.material)
  }
  assert.equal(materials.size,3,row.theme)
 }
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
test('all four rendered links restore approved data, even over another saved card',()=>{
 const card={name:'林小雨',alternateName:'Alex Lin',company:'A & B + Co.',telephone:'+886 2 1234 5678',
  email:'test+ink@example.org',address:'新竹市 #12',qrUrl:'https://example.org/a?b=1&c=2#test',
  linkLabel:'Portfolio',linkUrl:'https://example.org/work?a=%2F'}
 const spec={looks:[28],lang:'zh-TW',title:'CTO',headline:'系統整合',tagline:'加速派工',area1:'流程',area2:'設計',area3:'開發'}
 const {review,live,alternatives}=renderLinks(root+'?private=skip#stale',spec,card)
 assert.equal(alternatives.length,2)
 const materials=new Set()
 for(const url of [review,...alternatives.map(a=>a.review),live]){
  const {hash,search}=new URL(url)
  assert.equal(search,'')
  assert.doesNotMatch(url,/private=skip|stale/)
  const view=presentation(hash.replace('#match?','#live?'))
  assert.deepEqual(view.card,card)
  assert.equal(view.look.finish,'ink')
  materials.add(view.look.selection.material)
  if(url!==live)assert.deepEqual(parseLink(url,root).card,card)
  const old=localEdits({name:'Old',company:'Saved'}, {},'coffee','en')
  const edits=designEdits(sample,view.look.selection.theme,view.locale,view.draft,old,view.card)
  const words=wordsOn(withEdits(sample,edits),view.locale)
  for(const [key,value] of Object.entries(card))assert.equal(words[key],value,key)
  for(const key of fields)assert.equal(words[key],spec[key])
 }
 assert.equal(materials.size,3)
 assert.equal(renderLinks(root,{...spec,finish:'silver-foil'},card).design.look.finish,'silver-foil')
 assert.equal(presentation(new URL(matchLink(root,spec)).hash.replace('#match?','#live?')).card,undefined)
 assert.throws(()=>matchLink(root,{...spec,'card.name':'Injected'}))
 for(const suffix of ['&card.name=Other','&card.unknown=x','&card.%5F%5Fproto%5F%5F=x','&card.name=%FF']){
  assert.equal(parseLink(review+suffix,root),null)
 }
 for(const suffix of ['&card.email=no','&card.name=Test&card.qrUrl=javascript:alert(1)','&card.company=Corp']){
  assert.equal(parseLink(matchLink(root,spec)+suffix,root),null)
 }
})
test('all chat samples and 216 style strings work for review, two-sided proof and live display',()=>{
 const prefix=fullPromptFor('zh-TW',root).split('\n').at(-1)
 for(const row of data.templates){
  const path=new URL(row.sample,new URL('../api/v1/',import.meta.url))
  assert.equal(readFileSync(path).toString('ascii',8,12),'WEBP')
  assert.equal(row.styles.length,3)
  for(const [i,params] of row.styles.entries()){
   const ref=i===0?row:row.alternatives[i-1]
   const url=new URL(prefix+params+'&title=工程師&headline=城市&tagline=設計&area1=A&area2=B&area3=C')
   const review=parseLink(url.href,root)
   const live=presentation(url.hash.replace('#match?','#live?'))
   assert.deepEqual(live,presentation(url.hash.replace('#match?','#proof?')))
   assert.equal(live.locale,'zh-TW')
   assert.deepEqual(live.draft,review.proposal.draft)
   assert.deepEqual(live.look.selection,{theme:row.theme,material:ref.material,effect:ref.effect})
   assert.equal(live.look.finish,ref.finish)
   assert.equal(live.look.strength,ref.effect==='none'?0:Math.min(ref.strength,10))
  }
 }
 for(const hash of ['#live?lang=ja&looks=1,2','#proof?lang=en&looks=0','#proof?looks=2','#live?lang=en&looks=2&name=Mary','#live?lang=en&title=A'])assert.equal(presentation(hash),null)
})
test('one-click sharing rebuilds the chosen style and includes only approved public text',()=>{
 const look=catalogue[7].look
 const href=root+'?private=1#match?looks=2,3&area1=private'
 const url=previewLink(href,look,'en',{title:'A & B',name:'private',email:'secret',headline:' revised '})
 assert.doesNotMatch(url,/private|secret|looks|email|name/)
 const {spec,proposal}=parseLink(url,root)
 assert.deepEqual(proposal.draft,{title:'A & B',headline:'revised'})
 assert.equal(spec.theme,'forest')
 assert.equal(spec.strength,look.strength)
 assert.equal(parseLink(previewLink(href,look,'ja',{}),root).mode,'style')
 assert.throws(()=>previewLink(href,look,'en',{title:'a@example.org'}))
})
test('only unnamed proofs include samples, named renders keep omissions blank and details out of links',()=>{
 const spec={looks:[1],lang:'zh-TW',title:'CTO',headline:'Design'}
 const link=matchLink(root,spec)
 const {draft,locale,look}=presentation(new URL(link).hash.replace('#match?','#live?'))
 const words=edits=>wordsOn(withEdits(sample,edits),locale)
 const draw=(saved,local)=>designEdits(sample,look.selection.theme,locale,draft,saved,local)
 const blank=words(draw(null))
 const personal=draw(null,{name:'Test Person'})
 const actual=words(personal)
 assert.equal(actual.name,'Test Person')
 assert.equal(actual.title,'CTO')
 assert.equal(actual.headline,'Design')
 assert.equal(blank.name,'您的姓名')
 assert.equal(actual.alternateName,'')
 for(const key of ['company','telephone','email','address']){
  assert.ok(blank[key])
  assert.equal(actual[key],'')
 }
 const samples=edits=>sampleFields(sample,withEdits(sample,edits),locale)
 assert.deepEqual(samples(draw(null)),['name','company','telephone','email','address'])
 assert.deepEqual(samples(personal),[])
 const typed=reviewEdits(sample,look.selection.theme,locale,draft,null,'Local name')
 assert.equal(words(typed).name,'Local name')
 assert.deepEqual(samples(typed),[])
 assert.deepEqual(samples(draw(typed)),[])
 const previouslyAnonymous=reviewEdits(sample,look.selection.theme,locale,draft,draw(null),'Local name')
 assert.deepEqual(samples(previouslyAnonymous),[])
 const custom=draw(null,{name:'Test Person',company:'Test Studio',telephone:'',email:'',address:''})
 assert.deepEqual(samples(custom),[])
 assert.equal(words(draw(custom)).company,'Test Studio')
 for(const key of ['telephone','email','address'])assert.equal(words(draw(custom))[key],'')
 assert.equal(words(draw(null,{name:'Test Person',email:'office@test.example'})).email,'office@test.example')
 assert.equal(words(draw(personal)).name,'Test Person')
 assert.equal(words(draw(null)).name,blank.name)
 assert.equal(words(draw(null)).alternateName,'')
 for(const name of ['<img>','您的姓名','待填','Your Name','お名前'])assert.throws(()=>draw(null,{name}))
 assert.doesNotMatch(link,/Test|name|Person/)
 const owner={...sample,demoContact:false}
 assert.equal(wordsOn(withEdits(owner,designEdits(owner,'forest',locale,draft,null,{name:'Local'})),locale).company,'')
 assert.equal(wordsOn(withEdits(owner,designEdits(owner,'forest',locale,draft)),locale).name,wordsOn(owner,locale).name)
})
