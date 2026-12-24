import type { Locale } from '../config.ts'
import { githubRepoLabels, repositoryLink } from '../github-repository.ts'
import type { Selections } from '../settings-state.ts'
import { siteCopy } from '../site-copy.ts'
import { barBrand, hearTongues, icons, markTongue, tongues } from './shell.ts'
import { sealPress } from './seal.ts'
import { setTitle } from './title.ts'
import { lay, said, type Say } from './words.ts'
import { installWorld } from './world.ts'
/** The two pages that hand out a picture of the card share one layout: the
 * inscription on the left, the picture on the right, the world around both. */
export function openPage(mount:HTMLElement,options:{kind:'save'|'showcase';locale:Locale;selection:Selections;title:Say;text:Say;back:string;links:{href:string;label:Say;icon:string}[];speak?:(locale:Locale)=>void}){
 let {locale}=options
 const root=document.documentElement
 root.lang=locale;root.dataset.view=options.kind
 mount.innerHTML=`<header class="toolbar">${barBrand(options.back)}<nav class="bar-end card-actions"></nav></header>
  <main class="page"><section class="caption"><h1 class="title"></h1><div class="page-words"><p class="page-text"></p>${options.speak?tongues():''}<div class="page-acts"></div></div></section>
  <div class="page-picture"><div class="picture-fit"><figure class="picture" aria-busy="true"><div class="picture-wait">${sealPress()}<p class="page-status" role="status"></p></div></figure></div><div class="scenes" hidden></div></div><section class="looks" hidden></section></main>`
 const el=<T extends HTMLElement=HTMLElement>(selector:string)=>mount.querySelector<T>(selector)!
 /** Everything the page says is kept, so that it can be said again in another language. */
 const spoken=new Map<HTMLElement,Say>(),named=new Map<HTMLElement,Say>()
 const put=<T extends HTMLElement>(at:T,say:Say)=>{spoken.set(at,say);lay(at,say,locale);return at}
 const name=(at:HTMLElement,say:Say)=>{named.set(at,say);at.setAttribute('aria-label',said(say,locale));at.title=said(say,locale)}
 const words=(say:Say)=>put(document.createElement('span'),say)
 const act=(tag:'a'|'button',say:Say,icon='',solid=false)=>{const at=document.createElement(tag);if(at instanceof HTMLButtonElement)at.type='button';at.className=solid?'btn solid':'btn';at.innerHTML=icon;at.append(words(say));return at}
 /** The same for the actions below the text, where the icon keeps beside its word. */
 const deed=(tag:'a'|'button',say:Say,icon:string,solid=false)=>{const at=act(tag,say,icon,solid);at.classList.add('carry');put(at.querySelector<HTMLElement>('.words')!,say);return at}
 // Keep the repository at the same edge as on the card.
 const back=act('a',lang=>siteCopy[lang].toCard,icons.back) as HTMLAnchorElement
 back.classList.add('bar-back','end');name(back,lang=>siteCopy[lang].toCard)
 const links=options.links.map(each=>{const link=act('a',each.label,each.icon) as HTMLAnchorElement;link.classList.add('end');link.href=each.href;el('nav').append(link);return link})
 const repo=repositoryLink()
 name(repo,lang=>githubRepoLabels[lang])
 el('nav').append(back,repo)
 const lead=(href:string)=>{back.href=href;el<HTMLAnchorElement>('.brand').href=href}
 lead(options.back)
 put(el('.page-text'),options.text)
 setTitle(el('.title'),said(options.title,locale))
 const world=installWorld(mount);void world.show(options.selection.theme,options.selection.material)
 const row=mount.querySelector<HTMLElement>('.tongues')
 if(row&&options.speak){markTongue(row,locale);hearTongues(row,options.speak)}
 return {
  acts:el('.page-acts'),figure:el('.picture'),scenes:el('.scenes'),looks:el('.looks'),put,words,name,
  /** A link among the actions, or a button without an address. */
  link(say:Say,href:string,icon='',solid=false){const a=deed('a',say,icon,solid) as HTMLAnchorElement;a.href=href;return a},
  button(say:Say,icon=''){return deed('button',say,icon) as HTMLButtonElement},
  /** The way back and the links in the bar follow the look and the language. */
  lead(href:string,others:string[]=[]){lead(href);others.forEach((other,i)=>{if(links[i])links[i].href=other})},
  /** Another look brings its own room. */
  dress(selection:Selections){return world.show(selection.theme,selection.material)},
  setLocale(next:Locale){
   locale=next;root.lang=next
   for(const [at,say] of spoken)lay(at,say,next)
   for(const [at,say] of named){at.setAttribute('aria-label',said(say,next));at.title=said(say,next)}
   setTitle(el('.title'),said(options.title,next));if(row)markTongue(row,next)
  },
  /** How far the picture is, from 0 to 1: the ink rises in the seal. */
  progress(done:number){root.style.setProperty('--made',String(done))},
  /** The picture on the page is an old one from here on. */
  wait(anew=false){const figure=el('.picture');figure.setAttribute('aria-busy','true');figure.classList.toggle('anew',anew)},
  /** Something to say while waiting, or when it went wrong. */
  say(text:Say,wrong=false){put(el('.page-status'),text);el('.picture').classList.toggle('wrong',wrong)},
  show(img:HTMLImageElement){
   const figure=el('.picture');figure.setAttribute('aria-busy','false');figure.classList.remove('wrong','anew');spoken.delete(el('.page-status'));el('.page-status').replaceChildren()
   if(img.parentNode!==figure)figure.append(img)
   figure.classList.add('done')
  },
  /** Below the text: a remark that stays, such as the paper fallback. */
  note(text?:Say){
   const old=mount.querySelector<HTMLElement>('.page-note');if(old){spoken.delete(old);old.remove()}
   if(!text)return
   const p=document.createElement('p');p.className='page-note';p.setAttribute('role','status');put(p,text);el('.page-text').after(p)
  }
 }
}
export type Page=ReturnType<typeof openPage>
