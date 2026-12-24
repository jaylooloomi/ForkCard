import type { Locale, Profile } from './config.ts'
import { profileForLocale } from './config.ts'

const primaryLetter='"ForkCard Letter"'
const primaryBody='"ForkCard Grotesk"'
/** Characters of the East, which the hosted Latin faces do not have. */
const eastern=/[\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\u{20000}-\u{3ffff}]/u
/** The faces for whatever a visitor writes: asked for only where something is written. */
export const loadWritingFonts=()=>Promise.all([import('./person-fonts.css'),import('./name-fonts.css')])
const isCjkCard=(locale:Locale)=>locale==='zh-TW'||locale==='ja'||locale==='ko'
export function cardTypography(locale:Locale){
 const region=locale==='ja'?'JP':locale==='ko'?'KR':'TC'
 const regional=region==='JP'?{serif:'"Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP"',sans:'"Hiragino Sans","Yu Gothic","Noto Sans CJK JP"'}:region==='KR'?{serif:'"Batang","Noto Serif CJK KR"',sans:'"Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR"'}:{serif:'"Songti TC","PMingLiU","Noto Serif CJK TC"',sans:'"PingFang TC","Microsoft JhengHei","Noto Sans CJK TC"'}
 const east=isCjkCard(locale)
 return {
   serif:primaryLetter+',"ForkCard Ming '+region+'",Georgia,'+regional.serif+',serif',
   sans:primaryBody+',"ForkCard Sans '+region+'",'+regional.sans+',system-ui,sans-serif',
   system:{serif:primaryLetter+','+regional.serif+',serif',sans:primaryBody+','+regional.sans+',system-ui,sans-serif'},
   serifFamily:'ForkCard Ming '+region,
   sansFamily:'ForkCard Sans '+region,
   headingWeight:east?700:400,headlineWeight:700,
   headingTracking:east?.035:-.02
 }
}
const held=new Map<string,{of:number;spans:[number,number][]}>()
function spansOf(family:string,weight:number){
 const fonts=document.fonts,key=family+weight,known=held.get(key)
 if(known?.of===fonts.size)return known.spans
 const spans:[number,number][]=[]
 for(const face of fonts)if(face.family.replace(/["']/g,'')===family&&String(face.weight)===String(weight))
  for(const [,a,b] of face.unicodeRange.matchAll(/U\+([\da-f]+)(?:-([\da-f]+))?/gi))spans.push([parseInt(a!,16),parseInt(b||a!,16)])
 held.set(key,{of:fonts.size,spans});return spans
}
/** The face of one line. A visitor may write a character the hosted face does not
 * have. One strange letter in a word looks like a mistake, so such a line is set
 * in the system's face as a whole, on the page and in the saved picture alike. */
export function lineFamily(face:'serif'|'sans',weight:number,text:string,locale:Locale){
 const type=cardTypography(locale)
 if(typeof document==='undefined'||!document.fonts?.size||!eastern.test(text))return type[face]
 const spans=spansOf(face==='serif'?type.serifFamily:type.sansFamily,weight)
 const whole=[...text].every(char=>!eastern.test(char)||spans.some(([a,b])=>char.codePointAt(0)!>=a&&char.codePointAt(0)!<=b))
 return whole?type[face]:type.system[face]
}
/** Canvas text does not trigger CSS face downloads soon enough on every
 * browser. Explicitly load the exact same locally hosted families and glyph
 * strings first (uncovered fork-specific glyphs still use system fallbacks). */
export async function prepareCardFonts(profile:Profile,locale:Locale,fonts:Pick<FontFaceSet,'load'|'ready'>=document.fonts){
 if(!fonts||typeof fonts.load!=='function')return
 const info=profileForLocale(profile,locale),font=cardTypography(locale)
 const heading=[info.name,info.headline||'Profile'].join(' ')
 const body=[...Object.values(info).filter(value=>typeof value==='string'),...(info.expertise||[]),'QR Code'].filter(Boolean).join(' ')
 const tasks=[
  fonts.load('400 18px "ForkCard Letter"',heading),
  fonts.load('700 18px "ForkCard Letter"',heading),
  fonts.load('400 18px "ForkCard Grotesk"',body),
  fonts.load('700 18px "ForkCard Grotesk"',body),
  fonts.load('700 18px "'+font.serifFamily+'"',heading),
  fonts.load('400 18px "'+font.sansFamily+'"',body),
  fonts.load('700 18px "'+font.sansFamily+'"',body)
 ]
 await Promise.allSettled(tasks);await fonts.ready
}
