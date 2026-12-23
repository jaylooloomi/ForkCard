import type { Locale, Profile } from './config.ts'
import { profileForLocale } from './config.ts'

const primaryLetter='"ForkCard Letter"'
const primaryBody='"ForkCard Grotesk"'
export const isCjkCard=(locale:Locale)=>locale==='zh-TW'||locale==='ja'||locale==='ko'
export function cardTypography(locale:Locale){
 const region=locale==='ja'?'JP':locale==='ko'?'KR':'TC'
 const regional=region==='JP'?{serif:'"Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP"',sans:'"Hiragino Sans","Yu Gothic","Noto Sans CJK JP"'}:region==='KR'?{serif:'"Batang","Noto Serif CJK KR"',sans:'"Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR"'}:{serif:'"Songti TC","PMingLiU","Noto Serif CJK TC"',sans:'"PingFang TC","Microsoft JhengHei","Noto Sans CJK TC"'}
 const east=isCjkCard(locale)
 return {
   serif:primaryLetter+',"ForkCard Ming '+region+'",Georgia,'+regional.serif+',serif',
   sans:primaryBody+',"ForkCard Sans '+region+'",'+regional.sans+',system-ui,sans-serif',
   serifFamily:'ForkCard Ming '+region,
   sansFamily:'ForkCard Sans '+region,
   headingWeight:east?700:400,headlineWeight:700,
   headingTracking:east?.035:-.02
 }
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
