import { locales, type Locale } from '../config.ts'
import { siteCopy } from '../site-copy.ts'
import { seal } from './seal.ts'
/** Every language is written in its own name; no flags, a language is not a country. */
export const languageNames:Record<Locale,string>={'zh-TW':'繁體中文',en:'English',ja:'日本語',ko:'한국어',de:'Deutsch',fr:'Français',es:'Español',pt:'Português'}
/** For a narrow header, where the button still says the name in full. */
export const languageMarks:Record<Locale,string>={'zh-TW':'繁中',en:'EN',ja:'日',ko:'한',de:'DE',fr:'FR',es:'ES',pt:'PT'}
const icon=(name:string,path:string)=>`<svg class="icon icon-${name}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${path}"/></svg>`
export const icons={
 check:icon('check','M4.5 12.5l5 5 10-11'),
 match:icon('match','M10 3c1.3 6.7 2.3 7.7 9 9-6.7 1.3-7.7 2.3-9 9-1.3-6.7-2.3-7.7-8-9 5.7-1.3 6.7-2.3 8-9ZM19 2v5m-2.5-2.5h5'),
 customise:icon('customise','M3.5 7h3m5 0h9M3.5 17h9m5 0h3M11.5 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M17.5 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0'),
 turn:icon('turn','M4 12a8 8 0 0 1 13.7-5.6L20 8.6M20 4v4.6h-4.6M20 12a8 8 0 0 1-13.7 5.6L4 15.4M4 20v-4.6h4.6'),
 pause:icon('pause','M8.5 5v14M15.5 5v14'),
 play:icon('play','M8 5l11 7-11 7z'),
 save:icon('save','M12 4v11M7.5 10.8L12 15.3l4.5-4.5M5 19.5h14'),
 photo:icon('photo','M3.5 5.5h17v13h-17zM3.5 15.5l5-4.6 4 3.6 3-2.6 5 4.4'),
 share:icon('share','M12 15V4M7.8 8L12 3.8 16.2 8M6 12v8h12v-8'),
 link:icon('link','M10.5 13.5a4.5 4.5 0 0 0 6.4 0l2.6-2.6a4.5 4.5 0 0 0-6.4-6.4l-1.6 1.6M13.5 10.5a4.5 4.5 0 0 0-6.4 0l-2.6 2.6a4.5 4.5 0 0 0 6.4 6.4l1.6-1.6'),
 back:icon('back','M19 12H5.5M11 6l-6 6 6 6'),
 write:icon('write','M4.5 19.5l1-4.2L16.4 4.4a1.6 1.6 0 0 1 2.3 0l.9.9a1.6 1.6 0 0 1 0 2.3L8.7 18.5zM14.3 6.5l3.2 3.2'),
 reset:icon('reset','M5 5v5h5M5.4 10A7.5 7.5 0 1 1 4.6 14'),
 find:icon('find','M10.5 17a6.5 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.3 15.3L20.500 20.500'),
 language:icon('language','M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17zM3.500 12h17M12 3.500c-5 5.200-5 11.800 0 17M12 3.500c5 5.200 5 11.800 0 17')
}
/** Eight short names in a row change the language without leaving the place. */
export const tongues=()=>`<div class="tongues" role="group">${locales.map(each=>`<button type="button" data-locale="${each}" lang="${each}" title="${languageNames[each]}" aria-label="${languageNames[each]}">${languageMarks[each]}</button>`).join('')}</div>`
export function markTongue(row:HTMLElement,locale:Locale){
 row.setAttribute('aria-label',siteCopy[locale].language)
 for(const each of row.querySelectorAll<HTMLElement>('[data-locale]'))each.setAttribute('aria-pressed',String(each.dataset.locale===locale))
}
export const hearTongues=(row:HTMLElement,speak:(locale:Locale)=>void)=>row.addEventListener('click',event=>{const locale=(event.target as Element).closest<HTMLElement>('[data-locale]')?.dataset.locale;if(locale)speak(locale as Locale)})
/** The wordmark is signed the way a drawing is: the seal comes after the name. */
export function barBrand(href?:string){
 const mark=`<span class="wordmark">ForkCard</span>${seal('seal brand-seal')}`
 return href?`<a class="brand" href="${href.replaceAll('&','&amp;').replaceAll('"','&quot;')}" aria-label="ForkCard 方寸">${mark}</a>`:`<div class="brand" role="img" aria-label="ForkCard 方寸">${mark}</div>`
}
