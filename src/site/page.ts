import type { Locale } from '../config.ts'
import type { Selections } from '../settings-state.ts'
import { siteCopy } from '../site-copy.ts'
import { barBrand, icons } from './shell.ts'
import { sealPress } from './seal.ts'
import { runsDown, setTitle, watchTitleFonts } from './title.ts'
import { installWorld } from './world.ts'
/** The two pages that hand out a picture of the card share one layout: the
 * inscription on the left, the picture on the right, the world around both. */
export function openPage(mount:HTMLElement,options:{kind:'save'|'showcase';locale:Locale;selection:Selections;title:string;text:string;back:string;links:{href:string;label:string;icon?:string}[]}){
 const {locale}=options,words=siteCopy[locale],root=document.documentElement
 root.lang=locale;root.dataset.view=options.kind;root.dataset.title=runsDown(locale)?'down':'across'
 mount.innerHTML=`<header class="toolbar">${backLink(options.back,words.toCard)}${barBrand(options.back)}<nav class="bar-end"></nav></header>
  <main class="page"><section class="caption"><h1 class="title"></h1><div class="page-words"><p class="page-text"></p><div class="page-acts"></div></div></section>
  <div class="page-picture"><figure class="picture" aria-busy="true"><div class="picture-wait">${sealPress()}<p class="page-status" role="status"></p></div></figure><div class="scenes" hidden></div></div></main>`
 const el=<T extends HTMLElement=HTMLElement>(selector:string)=>mount.querySelector<T>(selector)!
 const nav=el('nav')
 for(const each of options.links)nav.append(pageLink(each.href,each.label,each.icon))
 el('.page-text').textContent=options.text
 setTitle(el('.title'),options.title,locale,false);watchTitleFonts(()=>[el('.title')])
 installWorld(mount).show(options.selection.theme,options.selection.material)
 return {
  acts:el('.page-acts'),figure:el('.picture'),scenes:el('.scenes'),
  /** How far the picture is, from 0 to 1: the ink rises in the seal. */
  progress(done:number){root.style.setProperty('--made',String(done))},
  /** Something to say while waiting, or when it went wrong; nothing when all is well. */
  say(text:string,wrong=false){el('.page-status').textContent=text;el('.picture').classList.toggle('wrong',wrong)},
  show(img:HTMLImageElement){
   const figure=el('.picture');figure.setAttribute('aria-busy','false')
   if(img.parentNode!==figure)figure.append(img)
   figure.classList.add('done')
  },
  /** Below the text: a remark that stays, such as the paper fallback. */
  note(text:string){const p=document.createElement('p');p.className='page-note';p.setAttribute('role','status');p.textContent=text;el('.page-text').after(p)}
 }
}
/** Last in the bar on a wide page; an arrow at its start on a narrow one. */
function backLink(href:string,label:string){const a=pageLink(href,label,icons.back);a.classList.add('bar-back');a.setAttribute('aria-label',label);a.title=label;return a.outerHTML}
export function pageLink(href:string,label:string,icon='',away=false){
 const a=document.createElement('a');a.className='btn';a.href=href;a.innerHTML=icon+'<span></span>';a.querySelector('span')!.textContent=label
 if(away){a.target='_blank';a.rel='noopener noreferrer'}
 return a
}
export function solidLink(label:string,icon:string){
 const a=document.createElement('a');a.className='btn solid';a.innerHTML=icon+'<span></span>';a.querySelector('span')!.textContent=label;return a
}
