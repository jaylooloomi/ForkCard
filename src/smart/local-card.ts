import {wordsOn,SHARED,WORDS,LONGEST,type Edits,type EditField} from '../card-edits.ts'
import {locales,safeHttpsUrl,type Locale} from '../config.ts'
import {isSample} from '../sample-person.ts'
import type {Profile} from '../config.ts'
import {exampleMailbox} from './examples.ts'
import {labels} from './labels.ts'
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
 if(!card.name||locales.some(lang=>labels(lang).exampleName.toLowerCase()===card.name.toLowerCase())||card.name==='待填')
  throw Error('Ask for a display name or nickname before rendering. Do not pass placeholder text.')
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

// Named renders use only approved values. A public sample may still illustrate the layout.
export function designEdits(base:Profile,theme:string,locale:Locale,draft:Draft,saved:Edits|null=null,local?:LocalCard):Edits{
 if(local!==undefined)return localEdits(localCard(local),draft,theme,locale)
 return reviewEdits(base,theme,locale,draft,saved)
}

export function reviewEdits(base:Profile,theme:string,locale:Locale,draft:Draft,saved:Edits|null,typedName?:string):Edits{
 const next=change(base,saved,theme,locale,draft)
 if(!isSample(base))return next
 const words=next.words[locale]??={}
 const main=next.words[next.main]
 if(typedName!==undefined)words.name=typedName
 const name=words.name??main?.name
 const mailbox=exampleMailbox(wordsOn(base,locale).email)
 if(name!==undefined&&name!==labels(locale).exampleName&&name!==labels(next.main).exampleName){
  words.alternateName??=main?.alternateName??''
  words.company??=main?.company??''
  words.address??=main?.address??''
  next.shared.telephone??=''
  // Older anonymous reviews saved the generated mailbox as an explicit value.
  if(!next.shared.email||next.shared.email===mailbox)next.shared.email=''
  return next
 }
 if(name===undefined)words.name=labels(locale).exampleName
 if(words.name!==undefined)words.alternateName??=next.words[next.main]?.alternateName??''
 next.shared.email??=mailbox
 return next
}
