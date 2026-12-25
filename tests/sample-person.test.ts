import assert from 'node:assert/strict'
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import test from 'node:test'
import {cardLayout,type Field} from '../src/card-layout.ts'
import {locales,profileForLocale,type Profile} from '../src/config.ts'
import {isSample,withPerson,type SamplePerson} from '../src/sample-person.ts'

const json=(path:string)=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'))
const demo=json('tests/fixtures/demo-profile.json') as Profile,folder='src/assets/themes/'
const themes=readdirSync(new URL('../'+folder,import.meta.url)).filter(id=>id!=='ai-robots')
const people=themes.map(id=>[id,json(`${folder}${id}/person.json`) as SamplePerson] as const)
const fields=['name','alternateName','title','company','headline','tagline','expertise','address'] as const

test('every picture has its own person, complete in every language',()=>{
 assert.equal(people.length,61);assert.ok(!existsSync(new URL(`../${folder}ai-robots/person.json`,import.meta.url)),'ai-robots is the card of profile.json')
 for(const [id,person] of people){
  assert.deepEqual(Object.keys(person).sort(),['email','localized','telephone'],id);assert.deepEqual(Object.keys(person.localized!),[...locales],id)
  for(const locale of locales){
   const own=person.localized![locale]!;assert.deepEqual(Object.keys(own).sort(),[...fields].sort(),id+' '+locale)
   for(const field of fields)for(const text of [own[field]].flat())assert.ok(text?.trim(),`${id} ${locale} ${field}`)
   assert.equal(own.expertise!.length,3,id+' '+locale)
  }
 }
})
test('nobody can be reached by mistake, and nobody appears twice',()=>{
 for(const [id,{telephone,email}] of people){assert.match(telephone!,/^\+1 \d{3}-555-01\d\d$/,id);assert.match(email!,/^[a-z\d.-]+@[a-z\d-]+\.example$/,id)}
 const once=(values:(string|undefined)[],what:string)=>assert.equal(new Set(values).size,values.length,what)
 once([demo.telephone,...people.map(([,p])=>p.telephone)],'telephone');once([demo.email,...people.map(([,p])=>p.email)],'email')
 for(const locale of locales)for(const field of ['name','company','title'] as const)once([demo.localized![locale]![field],...people.map(([,p])=>p.localized![locale]![field])],locale+' '+field)
})
test('another person changes the words of the card and not its layout',()=>{
 const places=(profile:Profile)=>{const {rules,lines}=cardLayout(profile);return JSON.stringify([rules,locales.map(locale=>Object.entries(lines[locale]).map(([field,line])=>[field,line.left,line.top,line.pitch,line.text.split('\n').length]))])}
 const cards=people.map(([id,person])=>[id,withPerson(demo,person)] as const),still=places(cards[0]![1])
 const full=(field:Field)=>Math.max(...cards.map(([,card])=>cardLayout(card).lines.en[field]!.size))
 for(const [id,card] of cards){
  assert.equal(places(card),still,id)
  for(const locale of locales)for(const [field,line] of Object.entries(cardLayout(card).lines[locale]))assert.ok(!line.text.includes('\n')&&line.size>=full(field as Field)*.85,`${id} ${locale} ${field} does not fit: ${line.text}`)
 }
})
test('a card with an owner keeps the words of its owner',()=>{
 const [,person]=people.find(([id])=>id==='ocean')!
 assert.ok(isSample(demo));assert.equal(profileForLocale(withPerson(demo,person),'zh-TW').title,'海洋工程師');assert.equal(profileForLocale(withPerson(demo,person),'en').title,'Ocean Engineer')
 for(const own of [{...demo,name:'Noor Example'},{...demo,demoContact:undefined},{...demo,demoContact:false}] as Profile[])assert.equal(withPerson(own,person),own)
 assert.equal(withPerson(demo,undefined),demo)
})
test('every East Asian letter of the cards comes with the page, in one file only',()=>{
 const rules=['card-fonts.css','person-fonts.css'].flatMap(file=>[...readFileSync(new URL('../src/'+file,import.meta.url),'utf8').matchAll(/font-family:'([^']+)';src:url\('([^']+)'\).*?font-weight:(\d+).*?unicode-range:([^}]+)\}/g)])
 const holds=new Map<string,Map<number,number>>()
 for(const [,family,url,weight,range] of rules){
  assert.ok(existsSync(new URL('../src/'+url,import.meta.url)),url);const of=holds.get(family+weight)??new Map<number,number>();holds.set(family+weight,of)
  for(const part of range!.split(',')){const [from,to]=part.slice(2).split('-').map(n=>parseInt(n,16));for(let q=from!;q<=(to??from!);q++)of.set(q,(of.get(q)??0)+1)}
 }
 for(const [locale,region] of [['zh-TW','TC'],['ja','JP'],['ko','KR'],['en','TC'],['de','TC'],['fr','TC'],['es','TC'],['pt','TC']] as const)for(const [id,person] of people){
  const own=person.localized![locale]!,look=(family:string,texts:(string|undefined)[])=>{for(const letter of texts.join(''))if(letter>='\u2e80')assert.equal(holds.get(family)!.get(letter.codePointAt(0)!),1,`${id} ${locale} ${letter} in ${family}`)}
  look(`ForkCard Ming ${region}700`,[own.name,own.headline]);look(`ForkCard Sans ${region}700`,[own.title]);look(`ForkCard Sans ${region}400`,[own.alternateName,own.company,own.tagline,own.address,...own.expertise!])
 }
})
