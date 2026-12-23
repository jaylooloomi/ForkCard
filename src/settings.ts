import {finishLabels,TEXT_FINISHES,type TextFinish} from './text-finish'
import { assetChoices } from './assets/loader'
import type { Locale } from './config'
import {previewMessage,type PreviewPhase} from './preview-copy'
import materialsAtlas from './assets/swatches/materials.webp'
import themesAtlas from './assets/swatches/themes.webp'
import effectsAtlas from './assets/swatches/effects.webp'
const atlases = {materials:materialsAtlas,themes:themesAtlas,effects:effectsAtlas} as const
import { thumbnailPosition } from './assets/swatches/position'
import { initialSelection, createAppearanceDraft, type InputSelection, type Selections } from './settings-state'
import { siteCopy } from './site-copy'
import { workName, matchesWork } from './work-names'
import { createFilm, type FilmEntry } from './site/film'
import { icons } from './site/shell'
import { setTitle } from './site/title'
import { archedThemes } from './site/arched'
import { stock, windowImages } from './site/world'
export { initialSelection }
export type { Selections }
const axes = ['materials','themes','effects'] as const
const fields = {materials:'material',themes:'theme',effects:'effect'} as const
type Slot=typeof axes[number]|'finish'
const slots:readonly Slot[]=[...axes,'finish']
const words = {materials:'material',themes:'theme',effects:'effect',finish:'finish'} as const
/** Pages higher than wide, and small windows that are not a phone on its side. */
export const compactPage='(max-aspect-ratio:1/1),(max-width:760px) and (min-height:521px)'
/** Changing the look: the card keeps its place, its four parts stand beside it
 * as slots, and the choices for the open slot run along the page as a film. */
export function installSettings(bar:HTMLElement,host:HTMLElement,initial:Selections,profile:InputSelection,key:string,onChange:(s:Selections)=>void,initialTextFinish:TextFinish,onFinish:(finish:TextFinish,reset:boolean)=>void,resetTextFinish:TextFinish,view:{opened:()=>void;closed:()=>void;peek:(theme?:string)=>void;spread:(on:boolean)=>void}){
 const draft=createAppearanceDraft(initial,profile)
 let selection=draft.requested(),locale:Locale='en',state:PreviewPhase='loading',hasPrevious=false,activeFinish=initialTextFinish,open:Slot='themes',spread=false
 const button=document.createElement('button')
 button.type='button';button.id='appearance-toggle';button.className='btn';button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','appearance-panel')
 bar.prepend(button)
 const reset=document.createElement('button');reset.type='button';reset.id='appearance-reset';reset.className='btn';reset.innerHTML=icons.reset+'<span></span>'
 const done=document.createElement('button');done.type='button';done.id='appearance-close';done.className='btn solid'
 bar.append(reset,done)
 const panel=document.createElement('section');panel.className='customise';panel.id='appearance-panel';panel.hidden=true
 panel.innerHTML='<h2 class="sr-only" id="appearance-title"></h2><div class="slots" role="tablist" aria-labelledby="appearance-title">'+slots.map(slot=>`<button type="button" role="tab" class="slot" id="slot-${slot}" data-slot="${slot}" aria-controls="film"><span class="slot-thumb" aria-hidden="true"></span><span class="slot-title" aria-hidden="true"></span><span class="slot-plain" aria-hidden="true"></span></button>`).join('')+`</div><div class="slot-now" aria-hidden="true"><p class="title slot-now-title"></p><p class="slot-now-plain"></p></div><p id="appearance-status" role="status" hidden></p><div class="tools"><label class="find">${icons.find}<input type="search" id="film-search" autocomplete="off" spellcheck="false"></label><button type="button" class="btn" id="film-spread" aria-pressed="false"></button></div><div class="film" id="film"></div><p class="film-none" role="status" hidden></p>`
 panel.setAttribute('aria-labelledby','appearance-title');host.append(panel)
 const el=<T extends HTMLElement=HTMLElement>(selector:string)=>panel.querySelector<T>(selector)!
 const search=el<HTMLInputElement>('#film-search'),spreadButton=el('#film-spread'),none=el('.film-none')
 const compact=matchMedia(compactPage)
 const calm=()=>document.documentElement.dataset.motion==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches
 const choices=Object.fromEntries(axes.map(axis=>[axis,assetChoices(axis).filter(entry=>entry.available)])) as Record<typeof axes[number],ReturnType<typeof assetChoices>>
 const current=(slot:Slot)=>slot==='finish'?activeFinish:selection[fields[slot]]
 function entries(slot:Slot):FilmEntry[]{
  if(slot==='finish'){const {options}=finishLabels(locale);return TEXT_FINISHES.map((id,i)=>({id,number:i+1,title:options[i]!,plain:options[i]!}))}
  return choices[slot].map(entry=>({id:entry.id,number:entry.number,...workName(slot,entry.id,locale)}))
 }
 function swatch(target:HTMLElement,slot:Exclude<Slot,'finish'>,id:string){
  const number=choices[slot].find(entry=>entry.id===id)?.number??1,{x,y}=thumbnailPosition(number)
  target.style.backgroundImage=`url("${atlases[slot]}")`;target.style.setProperty('--x',x+'%');target.style.setProperty('--y',y+'%');target.style.setProperty('--column',String((number-1)%10))
 }
 /** Print finishes are shown on the stock the card is made of. */
 function print(target:HTMLElement,finish:string,sample:string){
  swatch(target,'materials',selection.material)
  const word=document.createElement('span');word.className='print';word.dataset.finish=finish;word.textContent=sample
  target.style.setProperty('--on-stock',stock(selection.material).light>.24?'#1d1712':'#fdf6ee');target.replaceChildren(word)
 }
 const sample=()=>locale==='zh-TW'||locale==='ja'?'方寸':locale==='ko'?'명함':'Aa'
 const film=createFilm(el('#film'),{
  compact:()=>compact.matches,calm,
  paint:(tile,entry)=>{if(open==='finish'){print(tile,entry.id,sample());const name=document.createElement('span');name.className='tile-name';name.textContent=entry.title;tile.append(name)}else swatch(tile,open,entry.id)},
  look:entry=>{say(open,entry?.id);if(open==='themes')view.peek(entry?.id)},
  wear:entry=>choose(open,entry.id)
 })
 /** Writes one slot: what is chosen, or for a moment what the hand rests on. */
 function say(slot:Slot,id=current(slot)){
  const box=el(`[data-slot=${slot}]`),entry=entries(slot).find(entry=>entry.id===id),thumb=box.querySelector<HTMLElement>('.slot-thumb')!
  if(!entry)return
  if(slot==='finish')print(thumb,id,locale==='zh-TW'||locale==='ja'?'方':locale==='ko'?'명':'A')
  else{swatch(thumb,slot,id);if(slot==='themes'){thumb.style.backgroundImage=`url("${windowImages(id).sharp}"),${thumb.style.backgroundImage}`;thumb.classList.toggle('arch',archedThemes.has(id))}}
  const waiting=state==='loading'&&hasPrevious&&slot===open&&slot!=='finish'&&id===current(slot)
  const plain=waiting?`${siteCopy[locale].changing} ${entry.plain}`:slot==='finish'||entry.title===entry.plain?siteCopy[locale][words[slot]]:entry.plain
  box.querySelector('.slot-title')!.textContent=entry.title;box.querySelector('.slot-plain')!.textContent=plain
  box.setAttribute('aria-label',`${siteCopy[locale][words[slot]]}: ${entry.title}${entry.title===entry.plain?'':', '+entry.plain}`)
  box.classList.toggle('busy',waiting)
  if(slot!==open)return
  setTitle(el('.slot-now-title'),entry.title,locale,false)
  const count=slot==='finish'?TEXT_FINISHES.length:choices[slot].length
  el('.slot-now-plain').textContent=`${plain}  ${entry.number} / ${count}`
 }
 function pull(slot:Slot,focus=false){
  open=slot;panel.dataset.open=slot;search.value='';none.hidden=true;view.peek()
  for(const tab of panel.querySelectorAll<HTMLElement>('[role=tab]')){const mine=tab.dataset.slot===slot;tab.setAttribute('aria-selected',String(mine));tab.tabIndex=mine?0:-1;if(mine&&focus)tab.focus({preventScroll:true})}
  film.load(entries(slot),current(slot),slot);for(const each of slots)say(each)
  el('#film').setAttribute('aria-label',siteCopy[locale][words[slot]])
 }
 function choose(slot:Slot,id:string){
  if(slot==='finish'){activeFinish=id as TextFinish;film.setWorn(id);say(slot);onFinish(activeFinish,false);return}
  if(id===current(slot)){if(state==='failed'||state==='fallback')onChange({...selection});return}
  const next=draft.choose(fields[slot],id);if(!next)return
  fly(slot,id)
  selection=next;film.setWorn(id);onChange({...selection});say(slot);if(slot==='materials')say('finish')
 }
 /** The chosen frame leaves the film and lands in its slot. */
 function fly(slot:Slot,id:string){
  const from=document.getElementById(`frame-${slot}-${id}`),to=el(`[data-slot=${slot}] .slot-thumb`)
  if(!from||calm())return
  const a=from.getBoundingClientRect(),b=to.getBoundingClientRect(),copy=from.cloneNode(true) as HTMLElement
  if(!a.width||!b.width)return
  copy.removeAttribute('id');copy.className='tile flying';copy.setAttribute('aria-hidden','true')
  copy.style.width=a.width+'px';copy.style.transform='';copy.style.zIndex='';document.body.append(copy)
  const end=b.width/a.width
  copy.animate([{transform:`translate(${a.left}px,${a.top}px)`,opacity:1},{transform:`translate(${(a.left+b.left)/2}px,${Math.min(a.top,b.top)-24}px) scale(${(1+end)/2})`,opacity:1,offset:.55},{transform:`translate(${b.left}px,${b.top}px) scale(${end})`,opacity:0}],{duration:460,easing:'cubic-bezier(.4,.1,.2,1)'}).finished.catch(()=>{}).then(()=>copy.remove())
 }
 function cleanPreviewUrl(){
   const u=new URL(location.href)
   if(u.searchParams.get('preview')==='1'){
     for(const k of ['preview','material','theme','effect','finish'])u.searchParams.delete(k)
     history.replaceState(history.state,'',u)
   }
 }
 function commit(applied:Selections){
   const write=draft.commit(applied)
   if(!write||write==='none')return
   try{if(write==='reset')localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(applied))}catch{}
   if(write==='save'&&new URL(location.href).searchParams.get('preview')==='1')onFinish(activeFinish,false)
   cleanPreviewUrl()
 }
 function close(restoreFocus=true){if(panel.hidden)return;if(spread)setSpread(false);panel.hidden=true;button.setAttribute('aria-expanded','false');view.peek();view.closed();if(restoreFocus)button.focus()}
 function show(){view.opened();panel.hidden=false;button.setAttribute('aria-expanded','true');pull(open);el('[aria-selected=true]').focus({preventScroll:true})}
 button.addEventListener('click',()=>panel.hidden?show():close())
 done.addEventListener('click',()=>close())
 for(const tab of panel.querySelectorAll<HTMLElement>('[role=tab]'))tab.addEventListener('click',()=>{if(tab.dataset.slot===open)el('#film').focus({preventScroll:true});else pull(tab.dataset.slot as Slot,true)})
 el('.slots').addEventListener('keydown',event=>{
  const by=({ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1} as Record<string,number>)[event.key],at=slots.indexOf(open)
  const next=by!==undefined?(at+by+slots.length)%slots.length:event.key==='Home'?0:event.key==='End'?slots.length-1:-1
  if(next<0)return
  event.preventDefault();pull(slots[next]!,true)
 })
 panel.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();if(e.target===search&&search.value){search.value='';sift()}else if(spread)setSpread(false);else close()}})
 function sift(){
  const q=search.value,byId=new Map((open==='finish'?[]:choices[open]).map(entry=>[entry.id,entry]))
  const left=film.sift(entry=>{const work=byId.get(entry.id);return work?matchesWork(entry,work,q):true})
  none.hidden=left>0
 }
 search.addEventListener('input',sift)
 function setSpread(value:boolean){
  spread=value;view.spread(spread);spreadButton.setAttribute('aria-pressed',String(spread));spreadButton.textContent=spread?siteCopy[locale].gather:siteCopy[locale].spread;film.setSpread(spread)
 }
 spreadButton.addEventListener('click',()=>setSpread(!spread))
 compact.addEventListener('change',()=>film.refresh())
 reset.addEventListener('click',()=>{activeFinish=resetTextFinish;onFinish(resetTextFinish,true);selection=draft.reset();pull(open);onChange({...selection})})
 function renderText(){
   const t=siteCopy[locale]
   button.textContent=t.customise;done.textContent=t.done;reset.querySelector('span')!.textContent=t.reset;reset.title=t.reset;reset.setAttribute('aria-label',t.reset)
   el('#appearance-title').textContent=t.customise;search.placeholder=t.search;search.setAttribute('aria-label',t.search);none.textContent=t.none
   spreadButton.textContent=spread?t.gather:t.spread
   const failed=state==='failed'||state==='fallback';el('#appearance-status').hidden=!failed;el('#appearance-status').textContent=failed?previewMessage(locale,state,hasPrevious):''
 }
 return {commit,close,
  setLocale(v:Locale){locale=v;renderText();if(panel.hidden)for(const slot of slots)say(slot);else pull(open)},
  setRenderer(v:PreviewPhase,previous=false){state=v;hasPrevious=previous;renderText();for(const slot of slots)say(slot)},
  isOpen(){return !panel.hidden}}
}
