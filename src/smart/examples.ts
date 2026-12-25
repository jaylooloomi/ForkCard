import {wordsOn} from '../card-edits.ts'
import {isSample} from '../sample-person.ts'
import type {Locale,Profile} from '../config.ts'
import {labels} from './labels.ts'

// A template's personal mailbox must not imply someone else's name.
export const exampleMailbox=(email:string)=>email.replace(/^[^@]+@/,'hello@')

export function sampleFields(base:Profile,card:Profile,locale:Locale){
 if(!isSample(base))return []
 const demo=wordsOn(base,locale),actual=wordsOn(card,locale)
 return (['name','company','telephone','email','address'] as const).filter(key=>
  actual[key]&&(actual[key]===demo[key]||
   (key==='name'&&actual.name===labels(locale).exampleName)||
   (key==='email'&&actual.email===exampleMailbox(demo.email))))
}
