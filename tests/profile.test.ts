import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {canonicalAssetId} from '../src/assets/catalog.ts'
import {contactRows,contactIcons,drawContactBlock,CONTACT_LAYOUT} from '../src/contact-card.ts'
import {githubUsername,isLocale,locales,profileForLocale,safeHttpsUrl,type Profile} from '../src/config.ts'
import {cardDownloadUrl,cardQrTarget,readExportOptions} from '../src/export-route.ts'
import {normalizeSelection} from '../src/settings-state.ts'
import {isTextFinish} from '../src/text-finish.ts'
const read=(name:string)=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8')) as Profile
const text=['name','alternateName','title','company','headline','tagline','telephone','email','address'] as const
/** What has to hold for the card of any owner. Nothing here knows who that is:
 * a fork runs these tests before every deploy, with its own profile.json. */
function holds(profile:Profile){
 assert.ok(typeof profile.name==='string'&&profile.name.trim(),'name: the card needs one')
 assert.ok(isLocale(profile.locale),`locale: "${profile.locale}" is not one of ${locales.join(', ')}`)
 for(const [axis,id] of [['materials',profile.material],['themes',profile.theme],['effects',profile.effect??'none']] as const)assert.ok(canonicalAssetId(axis,id),`${axis}: "${id}" is not in the catalogue (npm run assets:list)`)
 if(profile.textFinish!==undefined)assert.ok(isTextFinish(profile.textFinish),`textFinish: "${profile.textFinish}" is not a print finish`)
 if(profile.githubOwner)assert.ok(githubUsername(profile.githubOwner),'githubOwner: not a GitHub name')
 if(profile.qrUrl?.trim())assert.ok(safeHttpsUrl(profile.qrUrl),'qrUrl: only an https address is printed')
 for(const link of profile.links??[])assert.ok(link.label&&safeHttpsUrl(link.url),`links: "${link.label}" needs a label and an https address`)
 for(const key of Object.keys(profile.localized??{}))assert.ok(isLocale(key),`localized: "${key}" is not a language of the card`)
 const selection=normalizeSelection(profile),page='https://fork-owner.github.io/card/'
 for(const locale of locales){
  const info=profileForLocale(profile,locale)
  for(const key of text)assert.ok(info[key]===undefined||typeof info[key]==='string',`${locale} ${key}: must be text`)
  assert.ok(info.expertise===undefined||Array.isArray(info.expertise)&&info.expertise.every(area=>typeof area==='string'),locale+' expertise: must be a list of texts')
  assert.ok(info.name,locale+' name')
  // Every contact detail that is filled in is printed whole, and none that is not.
  const rows=contactRows(info,locale),given=(['telephone','email','address'] as const).filter(key=>info[key]?.trim())
  assert.deepEqual(rows.map(row=>row.id),given,locale);assert.ok(rows.every(row=>row.label&&row.value&&contactIcons[row.id]))
  assert.equal(printed(info,locale),rows.map(row=>row.value).join('').replace(/\s/g,''),locale)
  // The QR code leads to this fork, or to the address its owner chose, and back to the same card.
  assert.equal(cardQrTarget(page,selection,profile,locale),profile.qrUrl?.trim()?safeHttpsUrl(profile.qrUrl):cardDownloadUrl(page,selection,profile,locale))
  assert.deepEqual(readExportOptions(profile,new URL(cardDownloadUrl(page,selection,profile,locale)!).searchParams),{selection,locale})
 }
}
function printed(info:ReturnType<typeof profileForLocale>,locale:typeof locales[number]){
 const global=globalThis as any,old=global.Path2D;let out=''
 global.Path2D=class{}
 try{
  const ctx:any={save(){},restore(){},translate(){},scale(){},stroke(){},measureText:(s:string)=>({width:Array.from(s).length*30}),fillText(s:string){out+=s}}
  drawContactBlock(ctx,info,locale,128,455,CONTACT_LAYOUT.maxWidth,'#33291d','#a77a49','sans-serif')
 }finally{global.Path2D=old}
 return out.replace(/\s/g,'')
}
test('profile.json is a card that can be printed, whoever it belongs to',()=>holds(read('../profile.json')))
test('so are the bundled demo and the profiles a fork may start from',()=>{
 const demo=read('./fixtures/demo-profile.json');holds(demo)
 holds({name:'Sam Example',alternateName:'',title:'Baker',company:'',material:'walnut',theme:'coffee',locale:'de'})
 holds({...demo,name:'Noor Example',alternateName:'',telephone:undefined,email:'noor@example.org',address:'',demoContact:undefined,localized:{fr:{title:'Architecte'}},effect:'fire',textFinish:'gold-foil',githubOwner:'noor-example',qrUrl:'https://example.org/noor',links:[{label:'Work',url:'https://example.org/work'}]})
 holds({name:'Kim Example',material:'paper-studio',theme:'ai-robots',locale:'ko'} as Profile)
})
test('a slip in profile.json is named before it is deployed',()=>{
 const good:Profile={name:'Sam Example',alternateName:'',title:'Baker',company:'',material:'walnut',theme:'coffee',locale:'de'}
 for(const [slip,message] of [[{name:''},/^name/],[{locale:'zh'},/^locale/],[{theme:'no-such-theme'},/^themes/],[{textFinish:'gold'},/^textFinish/],[{qrUrl:'http://example.org'},/^qrUrl/],[{links:[{label:'Site',url:'example.org'}]},/^links/],[{localized:{'zh-tw':{}}},/^localized/],[{telephone:123},/telephone/]] as const)assert.throws(()=>holds({...good,...slip} as unknown as Profile),{message})
})
test('no other test asks who the owner is, so a fork can deploy with its own profile.json',()=>{
 const here=new URL('./',import.meta.url)
 for(const file of readdirSync(here))if(/\.test\.(ts|mjs)$/.test(file)&&file!=='profile.test.ts')assert.ok(!readFileSync(new URL(file,here),'utf8').includes("'../profile.json'"),file+': use tests/fixtures/demo-profile.json')
})
