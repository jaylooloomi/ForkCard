import type { Locale } from '../config.ts'
import type { Selections } from '../settings-state.ts'
import { siteCopy } from '../site-copy.ts'
import { barBrand, icons } from './shell.ts'
import { sealPress } from './seal.ts'
import { setTitle } from './title.ts'
import { label, lay, said, type Say } from './words.ts'
import { installWorld } from './world.ts'
/** The two pages that hand out a picture of the card share one layout: the
 * inscription on the left, the picture on the right, the world around both. */
export function openPage(mount:HTMLElement,options:{kind:'save'|'showcase';locale:Locale;selection:Selections;title:string;text:Say;back:string;links:{href:string;label:Say;icon:string}[]}){
 const {locale}=options,root=document.documentElement
 root.lang=locale;root.dataset.view=options.kind
 mount.innerHTML=`<header class="toolbar">${barBrand(options.back)}<nav class="bar-end"></nav></header>
  <main class="page"><section class="caption"><h1 class="title"></h1><div class="page-words"><p class="page-text"></p><div class="page-acts"></div></div></section>
  <div class="page-picture"><figure class="picture" aria-busy="true"><div class="picture-wait">${sealPress()}<p class="page-status" role="status"></p></div></figure><div class="scenes" hidden></div></div></main>`
 const el=<T extends HTMLElement=HTMLElement>(selector:string)=>mount.querySelector<T>(selector)!
 const nav=el('nav')
 el('.toolbar').prepend(backLink(options.back,locale))
 for(const each of options.links){const link=pageLink(each.href,label(each.label,locale),each.icon);link.classList.add('end');nav.append(link)}
 lay(el('.page-text'),options.text,locale)
 setTitle(el('.title'),options.title)
 installWorld(mount).show(options.selection.theme,options.selection.material)
 return {
  acts:el('.page-acts'),figure:el('.picture'),scenes:el('.scenes'),
  /** How far the picture is, from 0 to 1: the ink rises in the seal. */
  progress(done:number){root.style.setProperty('--made',String(done))},
  /** Something to say while waiting, or when it went wrong. */
  say(text:Say,wrong=false){lay(el('.page-status'),text,locale);el('.picture').classList.toggle('wrong',wrong)},
  show(img:HTMLImageElement){
   const figure=el('.picture');figure.setAttribute('aria-busy','false');figure.classList.remove('wrong');el('.page-status').replaceChildren()
   if(img.parentNode!==figure)figure.append(img)
   figure.classList.add('done')
  },
  /** Below the text: a remark that stays, such as the paper fallback. */
  note(text:Say){const p=document.createElement('p');p.className='page-note';p.setAttribute('role','status');lay(p,text,locale);el('.page-text').after(p)}
 }
}
/** Last in the bar on a wide page; an arrow at its start on a narrow one. */
function backLink(href:string,locale:Locale){
 const words:Say=lang=>siteCopy[lang].toCard,a=pageLink(href,label(words,locale),icons.back)
 a.classList.add('bar-back','end');a.title=said(words,locale);a.setAttribute('aria-label',a.title);return a
}
export function pageLink(href:string,words:HTMLElement|string,icon='',away=false){
 const a=document.createElement('a');a.className='btn';a.href=href;a.innerHTML=icon;a.append(words)
 if(away){a.target='_blank';a.rel='noopener noreferrer'}
 return a
}
export function solidLink(words:Say,locale:Locale,icon=''){
 const a=document.createElement('a');a.className='btn solid';a.innerHTML=icon;a.append(label(words,locale));return a
}
