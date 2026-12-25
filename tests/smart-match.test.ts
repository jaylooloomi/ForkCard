import assert from 'node:assert/strict'
import test from 'node:test'
import {catalogue,change,draftFor,fields,rank,sourceFor,strengthFor} from '../src/smart/match.ts'
import {labels,names} from '../src/smart/labels.ts'
import {briefCopy} from '../src/smart/brief-copy.ts'
import {promptFor,fullPromptFor,briefFields} from '../src/smart/assistant.ts'
import {catalogueData,matchLink,parseLink,parseMatch} from '../src/smart/route.ts'
import {readFileSync} from 'node:fs'
import {locales,type Profile} from '../src/config.ts'
import {withEdits,wordsOn,write,readEdits} from '../src/card-edits.ts'
import {cardPageUrl} from '../src/export-route.ts'
import {initialSelection} from '../src/settings-state.ts'
import sample from './fixtures/demo-profile.json' with {type:'json'}

const profile:Profile={...sample as Profile,telephone:'+88612345678',email:'private@example.test',qrUrl:'https://private.example.test/',links:[{label:'More',url:'https://secret.test/'}]}
test('smart match ranks the job above the sample persona and keeps related alternatives',()=>{
 const cases:Record<string,string>={'保險經紀人':'insurance','咖啡師':'coffee','咖啡烘焙師':'coffee','牙醫師':'dentistry','建築師':'architecture','平面設計師':'graphic-design','軟體工程師':'software','半導體產品經理':'flagship-chip',dentist:'dentistry',lawyer:'law','醫師':'medicine'}
 for(const [q,id] of Object.entries(cases)){
  const ranked=rank(q,{title:'咖啡師'},'coffee')
  assert.equal(ranked[0].theme,id,q)
  assert.equal(ranked.length,3)
  assert.ok(ranked.every(x=>x.theme===id&&catalogue[x.id-1].theme===id),q)
  assert.equal(new Set(ranked.map(x=>x.look.selection.material)).size,3)
 }
 assert.equal(rank('保險經紀人',{},'coffee')[0].look.selection.effect,'none')
 assert.equal(strengthFor('希望沉穩低調'),22)
 assert.equal(strengthFor('特效 12%'),12)
 assert.equal(strengthFor('999%'),100)
 assert.equal(strengthFor('無特效'),0)
 assert.equal(catalogue.length,74)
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
test('the prompt contains the public guide only, links carry only a valid look',()=>{
 const source=sourceFor(profile,'en')
 assert.ok(Object.keys(source).every(k=>fields.includes(k as typeof fields[number])))
 const prompt=promptFor('en','https://example.test/fork/?private=value#secret')
 assert.ok(prompt.includes('https://example.test/fork/api/v1/agent.json'))
 assert.ok(!prompt.includes('private=value')&&!prompt.includes('#secret'))
 for(const value of [profile.name,profile.email,profile.telephone,profile.qrUrl,'secret.test'])if(value)assert.ok(!prompt.includes(value))
 for(const {look} of catalogue){
  const url=new URL(cardPageUrl('https://example.test/?private=value#secret',look.selection,'ja',look.finish,37))
  assert.deepEqual(initialSelection(profile,url.searchParams),look.selection)
  assert.ok(!url.hash&&!url.search.includes('private')&&!url.search.includes('secret'))
 }
})
test('guided prompts fit 150 characters and advanced answers never enter resource URLs',()=>{
 const root='https://jaylooloomi.github.io/fork-card/'
 const starts=new Set()
 for(const lang of locales){
  const short=promptFor(lang,root)
  assert.ok([...short].length<=150,lang)
  for(const msg of [short,briefCopy(lang).direct])assert.match(msg,/油墨|ink|インク|잉크|Druckfarbe|encre|tinta/i)
  assert.deepEqual(short.split('\n').slice(1),[root+'api/v1/agent.json'])
  starts.add(short)
  const href='https://bob:pass@example.test/sub/fork/index.html?draft=foo#secret'
  const answers=['Taylor','CTO','Shop owners','Plan inventory','Example Co',...Array(6).fill(''),'t@example.org','','']
  for(const make of [promptFor,fullPromptFor]){
   const filled=make(lang,href,answers)
   assert.doesNotMatch(filled,/bob:pass|secret|draft=foo|#brief/)
   assert.ok(filled.includes('Taylor')&&filled.includes('t@example.org'))
   assert.ok(filled.includes('[ForkCard brief]'))
   for(const url of filled.matchAll(/https:\/\/example\.test\S+/g))assert.doesNotMatch(url[0],/Taylor|Example|t@example/)
  }
  const offline=fullPromptFor(lang,href)
  assert.ok(offline.startsWith(briefCopy(lang).offline))
  const only=promptFor(lang,href,answers).split('\n')
  assert.equal(only[1],'https://example.test/sub/fork/api/v1/agent.json')
  assert.equal(only[3],'[ForkCard brief]')
  assert.equal(only.slice(4).length,6)
 }
 assert.equal(starts.size,8)
})
test('Traditional Chinese intake collects the brief inside chat before the design step',()=>{
 const prompt=promptFor('zh-TW',home)
 assert.match(prompt,/對話內.*互動表單.*表格/)
 assert.match(prompt,/必填姓名、職稱、對象、工作/)
 assert.match(prompt,/選填公司、別名、標語、專長、風格、禁忌、電話、信箱、地址、QR/)
 assert.match(prompt,/油墨優先.*首輪用.*等我回覆.*交付原圖和連結/)
 assert.doesNotMatch(prompt,/#brief|只回表單連結/)
})
test('the full fallback is localized and never includes a draft or URL credentials',()=>{
 const prompts=new Set()
 for(const lang of locales){
  const prompt=fullPromptFor(lang,'https://bob:pass@example.test/project/index.html?draft=foo#secret')
  assert.ok(prompt.includes('https://example.test/project/agent.md'))
  assert.doesNotMatch(prompt,/bob:pass|secret|draft=foo|\{guide\}|\{fields\}/)
  assert.ok(prompt.includes('ForkCard.render(spec, {name})'),lang)
  assert.match(prompt,/ForkCard\.render[\s\S]*?\n!\[[^\]]+\]\(front\)\n!\[[^\]]+\]\(back\)\n/,lang)
  assert.ok(prompt.includes('alternatives')&&prompt.includes('looks'),lang)
  assert.ok(prompt.endsWith(`https://example.test/project/#match?lang=${lang}&looks=`)&&prompt.includes(fields.join(', ')),lang)
  assert.ok(prompt.includes('MEMORY.md')&&prompt.includes('memory.md'),lang)
  assert.ok(prompt.indexOf('ForkCard.render(spec, {name})')<prompt.indexOf('#proof?'),lang)
  const b=briefCopy(lang)
  for(const text of Object.values(b))assert.ok(text?.length,lang)
  const form=briefFields(lang)
  assert.equal(form.length,14)
  assert.ok(prompt.includes(b.start)&&!prompt.includes('#brief'))
  form.forEach((q,i)=>assert.ok(prompt.includes(q+' ('+(i<4?b.required:b.optional)+')'),lang))
  const answers=['Taylor','CTO','Customers',b.delegate,...Array(10).fill('')]
  assert.throws(()=>promptFor(lang,home,answers.slice(0,3)))
  const filled=promptFor(lang,home,answers)
  assert.ok(filled.includes('\n[ForkCard brief]\n')&&filled.startsWith(b.direct))
  assert.ok(filled.includes('Taylor')&&filled.includes(b.delegate))
  assert.ok(!filled.includes(b.start)&&!filled.includes('#brief'))
  assert.ok(!filled.includes(form[10]+' —'))
  assert.ok(!filled.split('\n').at(-1)?.includes('Taylor'))
  prompts.add(prompt)
 }
 assert.equal(prompts.size,8)
})
test('every UI label has eight translations',()=>{
 for(const l of locales){assert.ok(names[l]);for(const label of Object.values(labels(l)))assert.ok(label?.trim(),l)}
})
const home='https://example.test/fork-card/'
test('Claude links round trip one to three looks and optional copy without leaking page parameters',()=>{
 const spec={looks:[61,62,64],lang:'zh-TW',title:'晶片 & AI + UX',area1:'R&D',strength:0,why1:'低調'} as const
 const url=matchLink(home+'?private=value#secret',{...spec,looks:[...spec.looks]})
 assert.equal(new URL(url).search,'')
 const data=parseLink(url,home)
 assert.deepEqual(data?.spec,spec)
 assert.equal(data?.mode,'both')
 assert.deepEqual(data?.proposal.draft,{title:spec.title,area1:'R&D'})
 assert.equal(data?.proposal.ideas[0].reason,spec.why1)
 assert.equal(parseLink('#match?looks=1',home)?.mode,'style')
 assert.equal(parseMatch('#match?title=Writer')?.mode,'copy')
 assert.equal(parseMatch('#match?theme=coffee&material=graphite&effect=none&finish=gold-foil&strength=100')?.mode,'style')
})
test('invalid and cross-site links cannot partially change the design or personal data',()=>{
 for(const value of ['looks=1,1','looks=0','looks=75','looks=1,2,3,4','looks=2&looks=3','why1=test','looks=1&why2=bad','theme=bad','effect=bad','material=bad','finish=bad','strength=101','strength=3.5','strength=-1','lang=xx','lang=en','title=%ZZ','title=%00','title=%EF%BF%BD','title=<html>','title=foo%40example.test','title=https://example.org','title='+'a'.repeat(121),'looks=1&email=x','looks=1&name=A','looks=1&__proto__=x','looks=1&constructor=x','looks=1&qrUrl=x']){
  assert.equal(parseMatch('#match?'+value),null,value)
 }
 for(const prefix of ['https://bad.example/','https://example.test/','https://a@example.test/fork-card/',home+'?redirect=1','javascript:'])assert.equal(parseLink(prefix+'#match?looks=1',home),null)
 assert.throws(()=>matchLink(home,{looks:[99]}))
})
test('the published catalogue and frontend stay in sync and all 74 combinations are usable',()=>{
 const data=catalogueData()
 assert.deepEqual(JSON.parse(readFileSync(new URL('../public/claude.json',import.meta.url),'utf8')),data)
 assert.equal(data.looks.length,74)
 for(const {id,...look} of data.looks)assert.ok(parseLink(matchLink(home,{looks:[id],...look}),home))
})
test('the two new robot roles lead to their own cards without displacing the original',()=>{
 for(const [role,id] of [['AI robotics',1],['機甲概念設計師',73],['環境機器人工程師',74],['Mech Concept Artist',73],['Field Robotics Engineer',74]] as const){
  assert.equal(rank(role,{},'forest')[0].id,id)
 }
})
