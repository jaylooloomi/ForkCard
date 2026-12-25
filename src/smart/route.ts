import {catalog,canonicalAssetId} from '../assets/catalog.ts'
import {isLocale,locales,type Locale} from '../config.ts'
import {isTextFinish,TEXT_FINISHES,type TextFinish} from '../text-finish.ts'
import {alternativesFor} from './directions.ts'
import {catalogue,fields,type Proposal,type Mode,type Draft} from './match.ts'
import type {Look} from '../download.ts'
import type {Selections} from '../settings-state.ts'

export type MatchSpec=Draft & Partial<Selections> & {
 looks?:number[];lang?:Locale;finish?:TextFinish;strength?:number
 why1?:string;why2?:string;why3?:string
}
export type Preview={spec:MatchSpec;mode:Mode;proposal:Proposal}
const axes={theme:'themes',material:'materials',effect:'effects'} as const
export function validLine(value:string){
 return !!value.trim()&&value.length<=120&&!/[<>\p{Cc}\p{Cf}\p{Zl}\p{Zp}\uFFFD]|:\/\/|www\.|@/iu.test(value)
}
// All inputs (links, pasted URLs and the in-page API) go through this parser.
// An invalid field invalidates the whole suggestion rather than silently applying part of it.
export function parseMatch(hash:string):Preview|null{
 if(!hash.startsWith('#match?')||hash.length>6000||/%(?![\da-f]{2})/i.test(hash))return null
 const params=new URLSearchParams(hash.slice(7)),spec:MatchSpec={},seen=new Set<string>()
 const draft:Draft={}
 for(const [key,value] of params){
  if(seen.has(key)||!validLine(value))return null
  seen.add(key)
  const field=fields.find(f=>f===key)
  if(field){draft[field]=spec[field]=value.trim();continue}
  switch(key){
   case 'looks':{
    if(!/^[1-9]\d?(,[1-9]\d?){0,2}$/.test(value))return null
    const ids=value.split(',').map(Number)
    if(ids.some(n=>!catalogue[n-1])||new Set(ids).size!==ids.length)return null
    spec.looks=ids;break
   }
   case 'theme':case 'material':case 'effect':{
    const id=canonicalAssetId(axes[key],value)
    if(!id)return null
    spec[key]=id;break
   }
   case 'finish':if(!isTextFinish(value))return null;spec.finish=value;break
   case 'strength':if(!/^(100|[1-9]?\d)$/.test(value))return null;spec.strength=Number(value);break
   case 'lang':if(!isLocale(value))return null;spec.lang=value;break
   case 'why1':case 'why2':case 'why3':spec[key]=value.trim();break
   default:return null
  }
 }
 const style=!!(spec.looks||spec.theme||spec.material||spec.effect||spec.finish||spec.strength!==undefined)
 const writing=!!Object.keys(draft).length
 if(!style&&!writing)return null
 const ids=spec.looks??[]
 const reasons=[spec.why1,spec.why2,spec.why3]
 if(reasons.slice(ids.length).some(Boolean))return null
 const ideas=ids.map((id,i)=>({id,reason:reasons[i]??''}))
 return {spec,mode:style?(writing?'both':'style'):'copy',proposal:{ideas,draft}}
}

export function parseLink(text:string,href:string){
 const raw=text.trim()
 if(raw.startsWith('#'))return parseMatch(raw)
 try{
  const base=new URL(href),url=new URL(raw)
  if(url.origin!==base.origin||url.pathname!==base.pathname||url.search||url.username||url.password)return null
  return parseMatch(url.hash)
 }catch{return null}
}
export function matchLink(href:string,spec:MatchSpec){
 const url=new URL(href),params=new URLSearchParams()
 for(const [key,value] of Object.entries(spec)){
  if(key==='looks'){
   if(!Array.isArray(value)||!value.every(Number.isInteger))throw Error('Invalid looks')
   params.set(key,value.join(','))
  }else if(key==='strength'?Number.isInteger(value):typeof value==='string')params.set(key,String(value))
  else throw Error('Invalid field')
 }
 url.search='';url.hash='match?'+params.toString().replaceAll('%2C',',')
 if(!parseMatch(url.hash))throw Error('Invalid ForkCard preview')
 return url.href
}

// Only explicit public edits belong in a link. Do not forward an incoming
// query, other candidates, the local card, or its stored identity.
export function previewLink(href:string,look:Look,lang:Locale,draft:Draft){
 const {theme,material,effect}=look.selection
 const spec:MatchSpec={lang,theme,material,effect,finish:look.finish,strength:look.strength}
 for(const key of fields)if(draft[key]?.trim())spec[key]=draft[key]!.trim()
 return matchLink(href,spec)
}

// Chat images and the full-page viewer share a single public design. Neither
// route encodes personal identity. The live viewer can add local edits.
export function presentation(hash:string){
 if(!/^#(proof|live)\?/.test(hash))return null
 const preview=parseMatch(hash.replace(/^#\w+\?/,'#match?'))
 if(!preview)return null
 const {spec,proposal:{draft}}=preview
 if(!spec.lang||spec.looks?.length!==1)return null
 const base=catalogue[spec.looks[0]-1].look
 const look:Look={
  selection:{theme:spec.theme??base.selection.theme,material:spec.material??base.selection.material,effect:spec.effect??base.selection.effect},
  finish:spec.finish??base.finish,strength:spec.strength??base.strength
 }
 return {look,locale:spec.lang,draft}
}

// Full design examples should populate both faces. Style-only links remain valid.
export const designExample:MatchSpec={
 looks:[2],lang:'en',strength:0,title:'Coffee Roaster',
 headline:'From green beans to your daily cup',tagline:'Roast profiles tailored to your brew',
 area1:'Sourcing',area2:'Roasting',area3:'Cupping'
}
export const exampleFragment=()=>new URL(matchLink('https://example.org/',designExample)).hash

export function catalogueData(){
 return {
  workflow:'api/v1/agent.json',guide:'agent.md',catalog:'api/v1/catalog.json',schema:'api/v1/schema.json',
  route:'#match?',proof:'#proof?',live:'#live?',example:exampleFragment(),
  instructions:[
   'For [ForkCard brief] use submitted answers immediately. Otherwise offer an editable form or link to ./?preview=1&l=en#brief with the requested locale. Mark name, title, audience and work example (AI drafting allowed) required. All ten other fields are optional. Avoid numbered replies. Respect explicit samples and anonymity. Keep missing optional details blank.',
   'Use the card page URL followed by #match? and URL-encoded key=value pairs joined by &. No POST, account or API key.',
   'With one look and lang, replace #match? with #proof? for two canvases or #live? for the animated home. Attach both images after intake, using proof images only for labeled samples, show editable text, invite corrections, and end with the primary #live? link. See agent.md.',
   'For full designs give one link per option. Check each link contains its look, lang, strength and all public copy from both faces. Use ForkCard.render(spec, {name}) for an approved name in local PNGs. Verify needsName is false for named cards. Use #proof? only as a sample. Label sampleFields. Never put identity data into links.',
   'Keep the profession visible in all three choices. For each alternativesByLook entry reuse the same look ID with the listed overrides in a separate link.',
   'looks accepts 1 to 3 distinct comma-separated IDs. Overrides theme, material, effect, finish and strength apply to all choices. Without looks, edit the current design.',
   'Optional why1, why2 and why3 are short reasons for the corresponding choices. Text fields can also be used alone. Each value must fit 120 UTF-16 code units. Omit contact details, links and private data.',
   'Read agent.md and api/v1/catalog.json relative to the card directory. Open #agent to copy the brief. Open a #match link or call await window.ForkCard.preview(spec) to review.',
   'Opening a preview never commits it. Anyone who receives a link can read the included text.'
  ],
  languageKey:'lang',languages:locales,fields,strength:[0,100],finishes:TEXT_FINISHES,
  themes:catalog.themes.map(x=>x.id),materials:catalog.materials.map(x=>x.id),effects:catalog.effects.map(x=>x.id),
  alternativesByLook:Object.fromEntries(catalogue.map(({id,look})=>[id,alternativesFor(look.selection)])),
  looks:catalogue.map(({id,look})=>({id,...look.selection,finish:look.finish,strength:look.strength}))
 }
}
