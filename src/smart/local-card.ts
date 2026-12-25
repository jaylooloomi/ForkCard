import {SHARED,WORDS,LONGEST,type Edits,type EditField} from '../card-edits.ts'
import {safeHttpsUrl,type Locale} from '../config.ts'
import type {Draft} from './match.ts'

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
