import {SHARED,WORDS,LONGEST,type Edits,type EditField} from '../card-edits.ts'
import {safeHttpsUrl,type Locale} from '../config.ts'
import {isSample} from '../sample-person.ts'
import type {Profile} from '../config.ts'
import {change,type Draft} from './match.ts'

export type LocalCard={name:string}&Partial<Record<EditField,string>>

// Deliberately separate from the URL parser. Contact data never enters a preview link.
export function localCard(value:unknown):LocalCard{
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Expected a local card')
 const card:LocalCard={name:''}
 for(const [key,text] of Object.entries(value)){
  const field=[...WORDS,...SHARED].find(k=>k===key)
  if(!field||typeof text!=='string'||text.length>LONGEST||/[<>\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(text))throw Error('Invalid local card field')
  const line=text.trim()
  if((field==='qrUrl'||field==='linkUrl')&&line&&!safeHttpsUrl(line))throw Error('Use an HTTPS address')
  if(field==='email'&&line&&!/^[^@\s]+@[^@\s]+$/.test(line))throw Error('Invalid email')
  card[field]=line
 }
 if(!card.name)throw Error('A local card needs a name')
 if(!!card.linkLabel!==!!card.linkUrl)throw Error('Supply both linkLabel and linkUrl')
 return card
}

// A complete card starts from a blank identity, never a mix of example and personal details.
export function localEdits(card:LocalCard,draft:Draft,theme:string,locale:Locale):Edits{
 const data={...draft,...card}
 return {
  theme,main:locale,
  shared:Object.fromEntries(SHARED.map(key=>[key,data[key]??''])),
  words:{[locale]:Object.fromEntries(WORDS.map(key=>[key,data[key]??'']))}
 }
}

// A public design supplies copy, never an identity. Only the interactive viewer
// may pass saved edits. Stateless images get an explicitly supplied local card.
export function designEdits(base:Profile,theme:string,locale:Locale,draft:Draft,saved:Edits|null=null,local?:LocalCard):Edits{
 if(local!==undefined)return localEdits(localCard(local),draft,theme,locale)
 const next=change(base,saved,theme,locale,draft)
 if(!isSample(base))return next
 // Do not combine personal text with a fictional second name or contact details.
 // Keep explicitly entered details, including alternate language spellings.
 for(const lang of new Set([next.main,locale])){
  const words=next.words[lang]??={}
  for(const key of ['name','alternateName','company','address'] as const){
   words[key]??=next.words[next.main]?.[key]??''
  }
 }
 for(const key of SHARED)next.shared[key]??=''
 return next
}
