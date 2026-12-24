import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {isBorrowed,isOwn,keepEdits,publishedProfile,readEdits,tidy,webAddress,withEdits,wordsOn,write,type Edits} from '../src/card-edits.ts'
import {locales,profileForLocale,type Profile} from '../src/config.ts'
import {isSample,withPerson,type SamplePerson} from '../src/sample-person.ts'
import {steadyCard} from './fixtures/steady-card.ts'
const json=(path:string)=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'))
const demo=json('./fixtures/demo-profile.json') as Profile,ocean=withPerson(demo,json('../src/assets/themes/ocean/person.json') as SamplePerson)
const type=(base:Profile,theme:string,steps:[Parameters<typeof write>[3],Parameters<typeof write>[4],string][],from:Edits|null=null)=>steps.reduce<Edits|null>((edits,[locale,field,text])=>write(base,edits,theme,locale,field,text),from)
const memory=()=>{const kept=new Map<string,string>();return {kept,getItem:(key:string)=>kept.get(key)??null,setItem:(key:string,value:string)=>{kept.set(key,value)},removeItem:(key:string)=>{kept.delete(key)}}}
test('what is written stands on the card, and the card is no sample any more',()=>{
 const edits=type(demo,'ai-robots',[['zh-TW','name','王小明'],['zh-TW','title','資深工程師'],['zh-TW','telephone','02 2345 6789']])!,card=withEdits(demo,edits)
 const zh=profileForLocale(card,'zh-TW');assert.deepEqual([zh.name,zh.title,zh.telephone,zh.company],['王小明','資深工程師','02 2345 6789',profileForLocale(demo,'zh-TW').company])
 assert.equal(isSample(card),false);assert.equal(isSample(demo),true);assert.equal(withEdits(demo,null),demo)
 for(const locale of locales)assert.equal(profileForLocale(card,locale).telephone,'02 2345 6789',locale)
 steadyCard(card)
})
test('a language without words of its own borrows them, with the two names in the right order',()=>{
 let edits=type(demo,'ai-robots',[['zh-TW','name','王小明'],['zh-TW','alternateName','Ming Wang'],['zh-TW','title','資深工程師']])!
 let en=profileForLocale(withEdits(demo,edits),'en'),ko=profileForLocale(withEdits(demo,edits),'ko')
 assert.deepEqual([en.name,en.alternateName,en.title],['Ming Wang','王小明','資深工程師']);assert.deepEqual([ko.name,ko.alternateName],['王小明','Ming Wang'])
 assert.ok(isBorrowed(edits,'en','title')&&isBorrowed(edits,'en','name')&&!isBorrowed(edits,'en','company')&&!isBorrowed(edits,'zh-TW','title'))
 edits=write(demo,edits,'coffee','en','title','Senior Engineer')!;en=profileForLocale(withEdits(demo,edits),'en')
 assert.equal(en.title,'Senior Engineer');assert.ok(isOwn(edits,'en','title')&&!isBorrowed(edits,'en','title'));assert.equal(profileForLocale(withEdits(demo,edits),'zh-TW').title,'資深工程師');assert.equal(edits.theme,'ai-robots','the card stays the one that was begun')
 // Nobody keeps the second name of the sample person by accident.
 const alone=type(demo,'ai-robots',[['en','name','Sam Example'],['en','alternateName','']])!
 for(const locale of locales){const info=profileForLocale(withEdits(demo,alone),locale);assert.deepEqual([info.name,info.alternateName],['Sam Example',''],locale)}
})
test('a line that is put back is no edit, and an emptied line stays empty',()=>{
 const name=wordsOn(demo,'en').name;let edits=type(demo,'ai-robots',[['en','name','X']]);assert.ok(edits)
 assert.equal(write(demo,edits,'ai-robots','en','name',name),null)
 edits=type(demo,'ai-robots',[['en','address',''],['en','area2','']])!
 for(const locale of locales)assert.equal(profileForLocale(withEdits(demo,edits),locale).address,'',locale)
 assert.equal(profileForLocale(withEdits(demo,edits),'en').expertise![1],'');steadyCard(withEdits(demo,edits))
 // To write in English what it would have borrowed anyway is no edit either.
 const both=type(demo,'ai-robots',[['zh-TW','company','遠山'],['en','company','遠山']])!;assert.equal(both.words.en,undefined)
})
test('editing begins with whoever stands on the card',()=>{
 const card=withEdits(ocean,type(ocean,'ocean',[['en','title','Diver']]));assert.equal(profileForLocale(card,'en').name,profileForLocale(ocean,'en').name);assert.equal(profileForLocale(card,'de').title,'Diver')
})
test('addresses on the net are completed or refused, never printed broken',()=>{
 assert.equal(webAddress('example.com/me'),'https://example.com/me');assert.equal(webAddress(' https://a.example '),'https://a.example/');assert.equal(webAddress(''),'')
 for(const bad of ['javascript:alert(1)','http://a.example','nonsense','https://user:pass@a.example'])assert.equal(webAddress(bad),null,bad)
 const card=withEdits(demo,type(demo,'ai-robots',[['en','qrUrl','javascript:alert(1)'],['en','linkLabel','Site'],['en','linkUrl','example.com']]))
 assert.equal(card.qrUrl,'');assert.deepEqual(card.links,[{label:'Site',url:'https://example.com/'}])
 assert.deepEqual(withEdits(demo,type(demo,'ai-robots',[['en','linkLabel','Only a label']])).links,[])
})
test('only texts of known fields come out of the storage, however it was filled',()=>{
 const store=memory(),edits=type(demo,'ai-robots',[['fr','tagline','Bonjour\n<b>\u0007'],['fr','email','a@b.example']])!
 assert.ok(keepEdits(edits,store,'k'));assert.deepEqual(readEdits(store,'k'),edits);assert.equal(edits.words.fr!.tagline,'Bonjour <b> ')
 keepEdits(null,store,'k');assert.equal(store.kept.size,0);assert.equal(readEdits(undefined,'k'),null)
 for(const raw of ['','{','[]','"x"','{"theme":"ocean","main":"xx","words":{"en":{"name":"a"}}}','{"theme":"ocean","main":"en"}','{"theme":1,"main":"en","words":{"en":{"name":"a"}}}']){store.kept.set('k',raw);assert.equal(readEdits(store,'k'),null,raw)}
 store.kept.set('k',JSON.stringify({theme:'ocean',main:'en',shared:{telephone:5,evil:'x'},words:{en:{name:'A',constructor:'x',title:{}},xx:{name:'B'}}}))
 assert.deepEqual(readEdits(store,'k'),{theme:'ocean',main:'en',shared:{},words:{en:{name:'A'}}});assert.equal([...tidy('字'.repeat(500))].length,120)
})
test('the exported profile.json says in every language exactly what the card says',()=>{
 const look={material:'graphite',theme:'data-center',effect:'soft-sheen',textFinish:'silver-foil',effectStrength:60} as const
 for(const start of ['zh-TW','en','ja'] as const)for(const steps of [[],[[start,'name','王小明'],[start,'alternateName','Ming Wang'],[start,'email','ming@example.org'],['de','title','Ingenieur'],[start,'area3','']]] as const){
  const card=withEdits(demo,type(demo,'ai-robots',steps as never)),file=JSON.parse(JSON.stringify(publishedProfile(card,look,start))) as Profile
  assert.deepEqual([file.material,file.theme,file.effect,file.effectStrength,file.textFinish,file.locale],['graphite','data-center','soft-sheen',60,'silver-foil',start]);assert.equal('demoContact' in file,false)
  for(const locale of locales){const a=profileForLocale(card,locale),b=profileForLocale(file,locale);for(const key of ['name','alternateName','title','company','headline','tagline','telephone','email','address'] as const)assert.equal((b[key]??'').trim(),(a[key]??'').trim(),`${start} ${locale} ${key}`);assert.deepEqual(b.expertise,a.expertise!.filter(Boolean),locale)}
  steadyCard(file)
 }
})
