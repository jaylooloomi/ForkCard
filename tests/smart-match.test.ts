import assert from 'node:assert/strict'
import test from 'node:test'
import {catalogue,change,draftFor,fields,rank,sourceFor,strengthFor} from '../src/smart/match.ts'
import {labels,names} from '../src/smart/labels.ts'
import {promptFor,readReply} from '../src/smart/assistant.ts'
import {decode,instruction,localNames} from '../src/smart/ollama.ts'
import {locales,type Profile} from '../src/config.ts'
import {withEdits,wordsOn,write,readEdits} from '../src/card-edits.ts'
import {cardPageUrl} from '../src/export-route.ts'
import {initialSelection} from '../src/settings-state.ts'
import sample from './fixtures/demo-profile.json' with {type:'json'}

const profile:Profile={...sample as Profile,telephone:'+88612345678',email:'private@example.test',qrUrl:'https://private.example.test/',links:[{label:'More',url:'https://secret.test/'}]}
test('smart match ranks the job above the sample persona and keeps related alternatives',()=>{
 const cases:Record<string,string>={'保險經紀人':'insurance','咖啡師':'coffee','平面設計師':'graphic-design','軟體工程師':'software','半導體產品經理':'flagship-chip',dentist:'dentistry',lawyer:'law','醫師':'medicine'}
 for(const [q,id] of Object.entries(cases)){
  const ranked=rank(q,{title:'咖啡師'},'coffee')
  assert.equal(ranked[0].theme,id,q)
  assert.equal(new Set(ranked.map(x=>x.id)).size,3)
  assert.equal(new Set(ranked.map(x=>x.look.selection.material)).size,3)
 }
 assert.equal(rank('保險經紀人',{},'coffee')[0].look.selection.effect,'none')
 assert.equal(strengthFor('希望沉穩低調'),22)
 assert.equal(strengthFor('特效 12%'),12)
 assert.equal(strengthFor('999%'),100)
 assert.equal(strengthFor('無特效'),0)
 assert.equal(catalogue.length,72)
})
test('local copy can use an explicit role and skills, including when source fields are off',()=>{
 const suggestion=draftFor({},'zh-TW','職稱：產品經理，專長：使用者研究、訪談')
 assert.equal(suggestion.title,'產品經理')
 assert.equal(suggestion.area2,'訪談')
 assert.match(suggestion.tagline!,/使用者研究/)
})
test('an accepted change is language-specific, keeps contact fields, and survives reload without mutating the prior draft',()=>{
 const before=write(profile,null,'coffee','en','headline','Independent design')
 const original=JSON.stringify(before)
 const after=change(profile,before,'coffee','en',{headline:'Editorial design'})
 assert.equal(JSON.stringify(before),original)
 const reloaded=readEdits({getItem:()=>JSON.stringify(after),setItem(){},removeItem(){}},'test')
 const expected=withEdits(profile,before),actual=withEdits(profile,reloaded)
 for(const lang of locales){
  const words=wordsOn(expected,lang)
  if(lang==='en')words.headline='Editorial design'
  assert.deepEqual(wordsOn(actual,lang),words)
 }
 assert.equal(reloaded?.theme,'coffee')
})
test('the model gets only selected professional copy, links carry only a valid look',()=>{
 const source=sourceFor(profile,'en')
 assert.ok(Object.keys(source).every(k=>fields.includes(k as typeof fields[number])))
 const prompt=promptFor('both','Minimal',source,'en',35,[61,62,63])
 const content=JSON.stringify(instruction({mode:'both',brief:'Minimal',source,language:'en',limit:35,ids:[61,62,63]}))
 for(const value of [profile.name,profile.email,profile.telephone,profile.qrUrl,'secret.test'])if(value)assert.ok(!prompt.includes(value)&&!content.includes(value))
 for(const {look} of catalogue){
  const url=new URL(cardPageUrl('https://example.test/?private=value#secret',look.selection,'ja',look.finish,37))
  assert.deepEqual(initialSelection(profile,url.searchParams),look.selection)
  assert.ok(!url.hash&&!url.search.includes('private')&&!url.search.includes('secret'))
 }
})
test('pasted suggestions and Ollama responses cannot navigate or alter unapproved fields',()=>{
 const valid='LOOK=61|一\nLOOK=62|二\nLOOK=63|三'
 assert.equal(readReply(valid+'\nheadline=新標題','both')?.ideas[2].id,63)
 assert.equal(readReply('title=工程師','copy')?.draft.title,'工程師')
 for(const line of ['email=me@example.com','name=other','qrUrl=https://example.test','title=<img>','headline='+'字'.repeat(121),'constructor=x','title=a\ntitle=b'])assert.equal(readReply(line,'copy'),null)
 assert.equal(readReply(valid.replace('61','62'),'style'),null)
 assert.equal(readReply(valid.replace('61','73'),'style'),null)
 const task={mode:'style',brief:'',language:'zh-TW',limit:40,source:{},ids:[61,62,63]} as const
 const ideas=[61,62,63].map(id=>({id,reason:'fit'}))
 assert.equal(decode(JSON.stringify({ideas}),{...task,ids:[...task.ids]})?.ideas.length,3)
 ideas[0].id=50
 assert.equal(decode(JSON.stringify({ideas}),{...task,ids:[...task.ids]}),null)
})
test('the local model chooser skips remote and embedding entries, and every UI label has eight translations',()=>{
 const tags=['qwen3:4b','sample:cloud','embed-text','remote'].map(name=>({name,size:500000000,remote_host:name==='remote'?'https://remote.example':undefined}))
 assert.deepEqual(localNames(tags),['qwen3:4b'])
 for(const l of locales){assert.ok(names[l]);for(const label of Object.values(labels(l)))assert.ok(label?.trim(),l)}
})
