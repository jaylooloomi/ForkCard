import {locales,profileForLocale,safeHttpsUrl,isLocale,type LocalizedFields,type Locale,type Profile} from './config.ts'
import type {Selections} from './settings-state.ts'
import type {TextFinish} from './text-finish.ts'
/** What a visitor wrote over the card. It stays in this browser until the
 * owner puts the exported profile.json into the fork. */
export const WORDS=['name','alternateName','title','company','address','headline','tagline','area1','area2','area3'] as const
/** The same in every language. */
export const SHARED=['telephone','email','qrUrl','linkLabel','linkUrl'] as const
export type Word=typeof WORDS[number]
export type Shared=typeof SHARED[number]
export type EditField=Word|Shared
export type Edits={
 /** Whose card it was when the writing began: the sample person of this theme stays, whatever the picture is later. */
 theme:string
 /** The language of the first words. The others borrow from it until they are written themselves. */
 main:Locale
 shared:Partial<Record<Shared,string>>
 words:Partial<Record<Locale,Partial<Record<Word,string>>>>
}
export const LONGEST=120
const isShared=(field:EditField):field is Shared=>(SHARED as readonly string[]).includes(field)
/** One line of printable text; what somebody is still typing keeps its last space. */
export const tidy=(text:string)=>[...text.replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu,' ')].slice(0,LONGEST).join('')
/** `example.com` is meant as an address on the net, too. Null when it is none. */
export function webAddress(text:string){
 const value=text.trim();if(!value)return ''
 return safeHttpsUrl(/^[a-z][a-z\d+.-]*:/i.test(value)?value:/^[^\s/]+\.[^\s/]{2,}/.test(value)?'https://'+value:value)
}
const east=(text:string)=>/[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff]/.test(text)
const eastern=(locale:Locale)=>locale==='zh-TW'||locale==='ja'||locale==='ko'
/** The words of one language on a card, by the names the editor uses. */
export function wordsOn(profile:Profile,locale:Locale):Record<EditField,string>{
 const info=profileForLocale(profile,locale),[area1='',area2='',area3='']=info.expertise??[],[link]=profile.links??[]
 return {name:info.name??'',alternateName:info.alternateName??'',title:info.title??'',company:info.company??'',address:info.address??'',headline:info.headline??'',tagline:info.tagline??'',area1,area2,area3,
  telephone:info.telephone??'',email:info.email??'',qrUrl:profile.qrUrl??'',linkLabel:link?.label??'',linkUrl:link?.url??''}
}
/** What a language shows as long as nothing was written in it. */
function borrowed(base:Profile,edits:Edits,locale:Locale,field:Word):string{
 const lent=edits.words[edits.main]??{}
 if((field==='name'||field==='alternateName')&&(lent.name!==undefined||lent.alternateName!==undefined)){
  // Both names belong to one person, so they are borrowed together. Between a
  // script of the East and Latin letters they change places.
  const own=wordsOn(base,edits.main),name=lent.name??own.name,other=lent.alternateName??own.alternateName
  const turned=eastern(locale)!==eastern(edits.main)&&!!other.trim()&&east(name)!==east(other)
  return (field==='name')===turned?other:name
 }
 return lent[field]??wordsOn(base,locale)[field]
}
export const isOwn=(edits:Edits|null,locale:Locale,field:EditField)=>!!edits&&(isShared(field)?edits.shared[field]!==undefined:edits.words[locale]?.[field]!==undefined)
/** Is this language still waiting for its own words here? */
export const isBorrowed=(edits:Edits|null,locale:Locale,field:EditField)=>!!edits&&!isShared(field)&&locale!==edits.main&&edits.words[locale]?.[field]===undefined&&(edits.words[edits.main]?.[field]!==undefined||(field==='name'||field==='alternateName')&&(edits.words[edits.main]?.name??edits.words[edits.main]?.alternateName)!==undefined)
/** The card with everything that was written on it. */
export function withEdits(base:Profile,edits:Edits|null):Profile{
 if(!edits)return base
 const localized:Profile['localized']={}
 for(const locale of locales){
  const info=profileForLocale(base,locale),own=edits.words[locale],say=(field:Word)=>own?.[field]??borrowed(base,edits,locale,field)
  const next:LocalizedFields={name:say('name'),alternateName:say('alternateName'),title:say('title'),company:say('company'),address:say('address'),headline:say('headline'),tagline:say('tagline'),expertise:[say('area1'),say('area2'),say('area3')],telephone:edits.shared.telephone??info.telephone??'',email:edits.shared.email??info.email??'',demoContact:false}
  localized[locale]=next
 }
 const {linkLabel,linkUrl}=edits.shared,[first,...more]=base.links??[]
 const link={label:(linkLabel??first?.label??'').trim(),url:webAddress(linkUrl??first?.url??'')??''}
 const qr=edits.shared.qrUrl===undefined?base.qrUrl:webAddress(edits.shared.qrUrl)||''
 const {name,alternateName,title,company,headline,tagline,expertise,address,telephone,email}=localized.en as LocalizedFields
 return {...base,name,alternateName,title,company,headline,tagline,expertise,address,telephone,email,demoContact:false,qrUrl:qr,links:link.label&&link.url?[link,...more]:more,localized}
}
/** Writes one line. A line that says again what stood there anyway is no edit, and a card without edits is null. */
export function write(base:Profile,edits:Edits|null,theme:string,locale:Locale,field:EditField,text:string):Edits|null{
 const next:Edits=edits?{...edits,shared:{...edits.shared},words:Object.fromEntries(Object.entries(edits.words).map(([key,words])=>[key,{...words}]))}:{theme,main:locale,shared:{},words:{}}
 const value=tidy(text)
 if(isShared(field)){
  delete next.shared[field]
  if(value!==wordsOn(base,locale)[field])next.shared[field]=value
 }else{
  if(!Object.keys(next.words).length)next.main=locale
  const words=next.words[locale]??={};delete words[field]
  if(value!==(locale===next.main?wordsOn(base,locale)[field]:borrowed(base,next,locale,field)))words[field]=value
  if(!Object.keys(words).length)delete next.words[locale]
 }
 return Object.keys(next.shared).length||Object.keys(next.words).length?next:null
}
type StorageLike=Pick<Storage,'getItem'|'setItem'|'removeItem'>
/** Whatever lies in the storage, only texts of known fields get out of it. */
export function readEdits(storage:StorageLike|undefined,key:string):Edits|null{
 try{
  const data=JSON.parse(storage?.getItem(key)??'null') as Partial<Edits>|null
  if(!data||typeof data!=='object'||typeof data.theme!=='string'||!isLocale(String(data.main)))return null
  const pick=<F extends string>(from:unknown,fields:readonly F[])=>Object.fromEntries(fields.flatMap(field=>{const text=(from as Record<string,unknown>|null|undefined)?.[field];return typeof text==='string'?[[field,tidy(text)]]:[]})) as Partial<Record<F,string>>
  const shared=pick(data.shared,SHARED),words:Edits['words']={}
  for(const locale of locales){const own=pick(data.words?.[locale],WORDS);if(Object.keys(own).length)words[locale]=own}
  return Object.keys(shared).length||Object.keys(words).length?{theme:data.theme,main:data.main as Locale,shared,words}:null
 }catch{return null}
}
export function keepEdits(edits:Edits|null,storage:StorageLike|undefined,key:string){
 try{if(edits)storage?.setItem(key,JSON.stringify(edits));else storage?.removeItem(key);return true}catch{return false}
}
/** The profile.json that publishes the card as it is now. A language is only written out where it says something of its own. */
export function publishedProfile(card:Profile,look:Selections&{textFinish:TextFinish;effectStrength:number},locale:Locale):Profile{
 const trim=(info:LocalizedFields):LocalizedFields=>({name:info.name.trim(),alternateName:(info.alternateName??'').trim(),title:(info.title??'').trim(),company:(info.company??'').trim(),headline:(info.headline??'').trim(),tagline:(info.tagline??'').trim(),expertise:(info.expertise??[]).map(area=>area.trim()).filter(Boolean),address:(info.address??'').trim(),telephone:(info.telephone??'').trim(),email:(info.email??'').trim()})
 const main=trim(profileForLocale(card,locale)),swap=locale==='zh-TW'&&!!main.alternateName
 const {name,alternateName,telephone,email,...rest}=main
 // At the top of the file stands the Latin name first: in Chinese the two are read the other way round.
 const out:Profile={name:swap?alternateName:name,alternateName:swap?name:alternateName,title:rest.title,company:rest.company,githubOwner:card.githubOwner??'',qrUrl:card.qrUrl??'',links:card.links??[],material:look.material,theme:look.theme,effect:look.effect,effectStrength:look.effectStrength,textFinish:look.textFinish,locale,headline:rest.headline,tagline:rest.tagline,expertise:rest.expertise,telephone,email,address:rest.address}
 const localized:Profile['localized']={}
 for(const each of locales){
  const own=trim(profileForLocale(card,each)) as unknown as Record<string,unknown>,plain=trim(profileForLocale(out,each)) as unknown as Record<string,unknown>
  const different=Object.fromEntries(Object.entries(own).filter(([key,value])=>JSON.stringify(value)!==JSON.stringify(plain[key])))
  if(Object.keys(different).length)localized[each]=different as Partial<LocalizedFields>
 }
 return Object.keys(localized).length?{...out,localized}:out
}
