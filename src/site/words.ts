import { locales, type Locale } from '../config.ts'
/** What is to be said, in any language; more than one text where a button has more than one state. */
export type Say=(locale:Locale)=>string|readonly string[]
export const said=(say:Say,locale:Locale,state=0)=>[say(locale)].flat()[state]!
const laid=new WeakMap<HTMLElement,string>()
/** Changing the language may change words and nothing else. So all eight
 * translations, in every state, lie on one another in one place and only one of
 * them is seen: the place always has the size of the longest, each measured in
 * the face of its own language, and nobody has to know how long that is.
 * On a button marked `carry` the icon goes with the word that is seen, so that both stand side by side wherever the
 * word begins; the other words leave the same room for it. */
export function lay(el:HTMLElement,say:Say,locale:Locale,state=0){
 const button=el.parentElement,icon=button?.classList.contains('carry')?button.querySelector('.icon'):null
 const layers=locales.flatMap(lang=>[say(lang)].flat().map(text=>({lang,text}))),key=JSON.stringify(layers)
 if(laid.get(el)!==key||!el.childElementCount){
  laid.set(el,key);el.classList.add('words')
  el.replaceChildren(...layers.map(({lang,text})=>{const layer=document.createElement('span');layer.lang=lang;layer.textContent=text;return layer}))
 }
 const seen=locales.indexOf(locale)*layers.length/locales.length+state
 ;[...el.children].forEach((layer,i)=>{layer.classList.toggle('on',i===seen);if(i===seen)layer.removeAttribute('aria-hidden');else layer.setAttribute('aria-hidden','true')})
 if(icon)el.children[seen]!.prepend(icon)
}
/** A label of its own, for what is built once. */
export function label(say:Say,locale:Locale){const span=document.createElement('span');lay(span,say,locale);return span}
