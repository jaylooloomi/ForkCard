import {finishLabels,TEXT_FINISHES,type TextFinish} from './text-finish'
import { assetChoices } from './assets/loader'
import type { Locale } from './config'
import {STRENGTH_STEP} from './effect-strength'
import {previewMessage,type PreviewPhase} from './preview-copy'
import materialsAtlas from './assets/swatches/materials.webp'
import themesAtlas from './assets/swatches/themes.webp'
import effectsAtlas from './assets/swatches/effects.webp'
const atlases = {materials:materialsAtlas,themes:themesAtlas,effects:effectsAtlas} as const
import { thumbnailPosition } from './assets/swatches/position'
import { initialSelection, createAppearanceDraft, type InputSelection, type Selections } from './settings-state'
import { siteCopy } from './site-copy'
import { workName, matchesWork } from './work-names'
import { createFilm } from './site/film'
import { icons } from './site/shell'
import { stand, wordsOf } from './site/title'
import { label, lay } from './site/words'
import { stock, printImages } from './site/world'
export { initialSelection }
export type { Selections }
const axes = ['materials','themes','effects'] as const
const fields = {materials:'material',themes:'theme',effects:'effect'} as const
type Slot=typeof axes[number]|'finish'
const slots:readonly Slot[]=[...axes,'finish']
const words = {materials:'material',themes:'theme',effects:'effect',finish:'finish'} as const
/** Pages higher than wide, and small windows that are not a phone on its side.
 * A keyboard may leave an upright phone wider than high; it is upright still. */
export const compactPage='(max-aspect-ratio:1/1),(max-width:500px),(max-width:760px) and (min-height:521px)'
/** A phone on its side. */
export const lyingPage='(min-width:501px) and (max-height:520px) and (min-aspect-ratio:1001/1000)'
/** Changing the look: the card keeps its place, its four parts stand beside it
 * as slots, and the choices for the open slot run along the page as a film. */
export function installSettings(bar:HTMLElement,host:HTMLElement,initial:Selections,profile:InputSelection,key:string,onChange:(s:Selections)=>void,initialTextFinish:TextFinish,onFinish:(finish:TextFinish,reset:boolean)=>void,resetTextFinish:TextFinish,view:{opened:()=>void;closed:()=>void;peek:(theme?:string)=>void;spread:(on:boolean)=>void},strength:{value:number;otherwise:number;slide:(value:number)=>void;settle:(reset:boolean)=>void}){
 const draft=createAppearanceDraft(initial,profile)
 let selection=draft.requested(),locale:Locale='en',state:PreviewPhase='loading',hasPrevious=false,activeFinish=initialTextFinish,open:Slot='themes',spread=false,seek=false,browsed='',roll='',peeking=0,leaving=0
 const button=document.createElement('button')
 button.type='button';button.id='appearance-toggle';button.className='btn end';button.innerHTML=icons.customise+'<span></span>';button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','appearance-panel')
 bar.prepend(button)
 const reset=document.createElement('button');reset.type='button';reset.id='appearance-reset';reset.className='btn end';reset.innerHTML=icons.reset+'<span></span>'
 const done=document.createElement('button');done.type='button';done.id='appearance-close';done.className='btn solid';done.innerHTML='<span></span>'
 bar.append(reset,done)
 const panel=document.createElement('section');panel.className='customise';panel.id='appearance-panel';panel.hidden=true
 panel.innerHTML='<h2 class="sr-only" id="appearance-title"></h2><div class="slots"><div class="slot-tabs" role="tablist" aria-labelledby="appearance-title">'+slots.map(slot=>`<button type="button" role="tab" class="slot" id="slot-${slot}" data-slot="${slot}" aria-controls="film"><span class="slot-thumb" aria-hidden="true"></span><span class="slot-title" aria-hidden="true"></span><span class="slot-plain" aria-hidden="true"></span><span class="slot-word" aria-hidden="true"></span></button>`).join('')+`</div><div class="fade"><label for="effect-strength"></label><output for="effect-strength" aria-hidden="true"></output><span class="wedge"><input type="range" id="effect-strength" min="0" max="100" step="${STRENGTH_STEP}"></span></div></div><div class="slot-now" aria-hidden="true"><p class="title slot-now-title"></p><p class="slot-now-plain"><span class="slot-now-count"></span><span class="slot-now-word"></span></p></div><p id="appearance-status" role="status" hidden></p><div class="tools"><label class="find">${icons.find}<input type="search" id="film-search" autocomplete="off" spellcheck="false"></label><button type="button" class="btn end" id="film-spread"><span></span></button></div><div class="film" id="film"></div><p class="film-none" role="status" hidden></p><p class="sr-only" id="film-found" role="status"></p>`
 panel.setAttribute('aria-labelledby','appearance-title');host.append(panel)
 const el=<T extends HTMLElement=HTMLElement>(selector:string)=>panel.querySelector<T>(selector)!
 const fade=el('.fade'),slider=el<HTMLInputElement>('#effect-strength')
 const search=el<HTMLInputElement>('#film-search'),spreadButton=el('#film-spread'),none=el('.film-none')
 const compact=matchMedia(compactPage),lying=matchMedia(lyingPage)
 const calm=()=>document.documentElement.dataset.motion==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches
 const choices=Object.fromEntries(axes.map(axis=>[axis,assetChoices(axis).filter(entry=>entry.available)])) as Record<typeof axes[number],ReturnType<typeof assetChoices>>
 const current=(slot:Slot)=>slot==='finish'?activeFinish:selection[fields[slot]]
 function entries(slot:Slot){
  if(slot==='finish'){const {options}=finishLabels(locale);return TEXT_FINISHES.map((id,i)=>({id:id as string,number:i+1,title:options[i]!,plain:options[i]!,marked:options[i]!}))}
  return choices[slot].map(entry=>({id:entry.id,number:entry.number,...workName(slot,entry.id,locale)}))
 }
 function swatch(target:HTMLElement,slot:Exclude<Slot,'finish'>,id:string){
  const number=choices[slot].find(entry=>entry.id===id)?.number??1,rows=Math.ceil(choices[slot].length/10),{x,y}=thumbnailPosition(number,rows)
  target.style.setProperty('--swatch-height',rows*100+'%')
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
  compact:()=>compact.matches,rolls:()=>compact.matches||lying.matches,calm,
  paint:(tile,entry)=>{
   if(open==='finish')print(tile,entry.id,sample());else{swatch(tile,open,entry.id);tile.replaceChildren()}
   // The eight finishes are words of the page; of the works only this language is at hand.
   const name=open==='finish'?label(lang=>finishLabels(lang).options[entry.number-1]!,locale):document.createElement('span')
   name.classList.add('tile-name');if(open!=='finish')stand(name,wordsOf(entry.plain))
   tile.append(name)
  },
  look:(entry,passing)=>{
   browsed=entry?.id??'';say(open);window.clearTimeout(peeking)
   if(open!=='themes'||passing)return
   // The room follows when the hand rests, not for every frame it crosses.
   if(entry)peeking=window.setTimeout(()=>view.peek(entry.id),120);else view.peek()
  },
  wear:entry=>choose(open,entry.id)
 })
 /** Writes one slot: what is chosen, or for a moment what the hand rests on. */
 function say(slot:Slot,id=slot===open&&browsed||current(slot)){
  const box=el(`[data-slot=${slot}]`),entry=entries(slot).find(entry=>entry.id===id),thumb=box.querySelector<HTMLElement>('.slot-thumb')!
  if(!entry)return
  const chosen=id===current(slot),waiting=state==='loading'&&hasPrevious&&slot===open&&slot!=='finish'&&chosen
  const plain=waiting?siteCopy[locale].changing:slot==='finish'||entry.title===entry.plain?siteCopy[locale][words[slot]]:entry.plain
  // On a small screen the slots keep what is chosen; the name of a frame the
  // reel passes stands on its own line above the reel.
  if(chosen||!(compact.matches||lying.matches)){
   if(slot==='finish')print(thumb,id,locale==='zh-TW'||locale==='ja'?'方':locale==='ko'?'명':'A')
   else{
    swatch(thumb,slot,id);thumb.classList.toggle('none',slot==='effects'&&id==='none')
    // The sharp picture is only fetched for a theme that was chosen.
    if(slot==='themes'){thumb.classList.toggle('print',chosen);if(chosen)thumb.style.backgroundImage=`url("${printImages(id).sharp}")`}
   }
   stand(box.querySelector('.slot-title')!,entry.marked);stand(box.querySelector('.slot-plain')!,plain)
   lay(box.querySelector('.slot-word')!,lang=>siteCopy[lang][words[slot]],locale)
   box.setAttribute('aria-label',`${siteCopy[locale][words[slot]]}: ${entry.title}${entry.title===entry.plain?'':', '+entry.plain}`)
   box.classList.toggle('busy',waiting)
  }
  if(slot!==open)return
  stand(el('.slot-now-title'),entry.marked);stand(el('.slot-now-word'),wordsOf(plain))
  const count=slot==='finish'?TEXT_FINISHES.length:choices[slot].length
  el('.slot-now-count').textContent=`${entry.number} / ${count}`
 }
 /** How strong the effect is. Without an effect there is nothing to fade. */
 function sayStrength(){
  const text=new Intl.NumberFormat(locale,{style:'percent'}).format(Number(slider.value)/100)
  fade.style.setProperty('--fade',String(Number(slider.value)/100));fade.querySelector('output')!.textContent=text;slider.setAttribute('aria-valuetext',text)
  slider.disabled=selection.effect==='none'
 }
 const written=(slot:Slot)=>JSON.stringify(entries(slot))
 function thread(){
  roll=written(open);browsed='';film.load(entries(open),current(open),open);for(const each of slots)say(each)
  el('#film').setAttribute('aria-label',siteCopy[locale][words[open]])
 }
 function pull(slot:Slot,focus=false){
  if(seek)setSeek(false)
  open=slot;panel.dataset.open=slot;search.value='';none.hidden=true;window.clearTimeout(peeking);view.peek()
  for(const tab of panel.querySelectorAll<HTMLElement>('[role=tab]')){const mine=tab.dataset.slot===slot;tab.setAttribute('aria-selected',String(mine));tab.tabIndex=mine?0:-1;if(mine&&focus)tab.focus({preventScroll:true})}
  thread()
 }
 function choose(slot:Slot,id:string){
  browsed=''
  if(slot==='finish'){activeFinish=id as TextFinish;film.setWorn(id);say(slot);onFinish(activeFinish,false);return}
  if(id===current(slot)){if(seek)setSeek(false);say(slot);if(state==='failed'||state==='fallback')onChange({...selection});return}
  const next=draft.choose(fields[slot],id);if(!next)return
  fly(slot,id)
  selection=next;film.setWorn(id);if(seek)setSeek(false);onChange({...selection});say(slot);if(slot==='materials')say('finish');if(slot==='effects')sayStrength()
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
     // The language came with the link too. It is kept like the look, not left behind in the address.
     if(u.searchParams.has('l'))try{localStorage.setItem('vibe-locale',locale)}catch{}
     for(const k of ['preview','material','theme','effect','finish','strength','l'])u.searchParams.delete(k)
     history.replaceState(history.state,'',u)
   }
 }
 function commit(applied:Selections){
   const write=draft.commit(applied)
   if(!write||write==='none')return
   try{if(write==='reset')localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(applied))}catch{}
   if(write==='save'){onFinish(activeFinish,false);strength.settle(false)}
   cleanPreviewUrl()
 }
 function close(restoreFocus=true){if(panel.hidden)return;if(seek)setSeek(false);if(spread)setSpread(false);window.clearTimeout(peeking);browsed='';panel.hidden=true;button.setAttribute('aria-expanded','false');view.peek();view.closed();if(restoreFocus)button.focus()}
 function show(){view.opened();panel.hidden=false;button.setAttribute('aria-expanded','true');pull(open);el('[aria-selected=true]').focus({preventScroll:true})}
 button.addEventListener('click',()=>panel.hidden?show():close())
 done.addEventListener('click',()=>{film.take();close()})
 for(const tab of panel.querySelectorAll<HTMLElement>('[role=tab]'))tab.addEventListener('click',()=>{if(tab.dataset.slot===open)el('#film').focus({preventScroll:true});else pull(tab.dataset.slot as Slot,true)})
 slider.value=String(strength.value)
 slider.addEventListener('input',()=>{strength.slide(Number(slider.value));sayStrength()})
 slider.addEventListener('change',()=>strength.settle(false))
 el('.slot-tabs').addEventListener('keydown',event=>{
  const by=({ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1} as Record<string,number>)[event.key],at=slots.indexOf(open)
  const next=by!==undefined?(at+by+slots.length)%slots.length:event.key==='Home'?0:event.key==='End'?slots.length-1:-1
  if(next<0)return
  event.preventDefault();pull(slots[next]!,true)
 })
 /** One step back: the search, the wall of all frames, the tools. The page asks for
  * it too, because focus may be on the card or in the toolbar. */
 function back(){
  if(panel.hidden)return false
  if(search.value){search.value='';sift()}else if(seek)setSeek(false);else if(spread)setSpread(false);else close()
  return true
 }
 panel.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();back()}})
 function sift(){
  const q=search.value,byId=new Map((open==='finish'?[]:choices[open]).map(entry=>[entry.id,entry]))
  const left=film.sift(entry=>{const work=byId.get(entry.id);return work?matchesWork(entry,work,q):true})
  none.hidden=left>0;el('#film-found').textContent=q&&left?`${left} / ${film.count}${left===1?': '+film.open!.plain:''}`:''
 }
 search.addEventListener('input',sift)
 // What was found can be taken from the field: Enter takes the open frame, the arrow goes to the film.
 search.addEventListener('keydown',event=>{
  if(event.isComposing)return
  if(event.key==='Enter'&&search.value&&film.open){event.preventDefault();film.wear()}
  else if(event.key==='ArrowDown'){event.preventDefault();el('#film').focus({preventScroll:true})}
 })
 // Under a keyboard an upright page has room for the field and what it finds,
 // and a phone on its side for the wall.
 search.addEventListener('focus',()=>{window.clearTimeout(leaving);if(compact.matches){if(!seek)setSeek(true)}else if(lying.matches&&!spread)setSpread(true)})
 // Later than a tap on the button beside the field, or that would move away under the finger.
 search.addEventListener('blur',()=>{window.clearTimeout(leaving);leaving=window.setTimeout(()=>{if(seek&&!search.value&&document.activeElement!==search)setSeek(false)},250)})
 const offer=()=>lay(spreadButton.querySelector('span')!,lang=>[siteCopy[lang].spread,siteCopy[lang].gather],locale,seek||spread?1:0)
 function setSeek(value:boolean){
  seek=value;window.clearTimeout(leaving);document.documentElement.toggleAttribute('data-seek',seek);offer()
  if(!seek)search.blur()
  film.setSeek(seek)
 }
 function setSpread(value:boolean){
  spread=value;view.spread(spread);offer();film.setSpread(spread)
 }
 spreadButton.addEventListener('click',()=>{if(seek){setSeek(false);if(spread)setSpread(false)}else setSpread(!spread)})
 compact.addEventListener('change',()=>{if(seek)setSeek(false);film.refresh();for(const slot of slots)say(slot)})
 reset.addEventListener('click',()=>{activeFinish=resetTextFinish;onFinish(resetTextFinish,true);selection=draft.reset();browsed='';film.setWorn(current(open));if(open==='finish')film.repaint();for(const slot of slots)say(slot);slider.value=String(strength.otherwise);strength.slide(strength.otherwise);strength.settle(true);sayStrength();onChange({...selection})})
 function renderText(){
   const t=siteCopy[locale]
   for(const [each,key] of [[button,'customise'],[done,'done'],[reset,'reset']] as const)lay(each.querySelector('span')!,lang=>siteCopy[lang][key],locale)
   reset.title=t.reset;reset.setAttribute('aria-label',t.reset);offer()
   el('#appearance-title').textContent=t.customise;search.placeholder=t.find;search.setAttribute('aria-label',t.search);lay(none,lang=>siteCopy[lang].none,locale);lay(fade.querySelector('label')!,lang=>siteCopy[lang].strength,locale);sayStrength()
   const failed=state==='failed'||state==='fallback',status=el('#appearance-status');status.hidden=!failed
   if(failed)lay(status,lang=>previewMessage(lang,state,hasPrevious),locale)
 }
 return {commit,close,back,
  // The smart picker has already prepared both faces. Keep the manual picker in sync.
  adopt(next:Selections,finish:TextFinish,amount:number){
   for(const field of ['theme','material','effect'] as const)draft.choose(field,next[field])
   selection=draft.requested();draft.commit(selection)
   browsed='';activeFinish=finish;slider.value=String(amount);sayStrength()
   film.setWorn(current(open))
   for(const slot of slots)say(slot)
  },
  /** Asked for after every change of the page. A new film is only threaded when
   * what stands on it is really new, or a search and the place on it would be lost. */
  setLocale(v:Locale){
   locale=v;renderText()
   if(panel.hidden||written(open)===roll)for(const slot of slots)say(slot)
   else{thread();if(search.value)sift()}
  },
  setRenderer(v:PreviewPhase,previous=false){state=v;hasPrevious=previous;renderText();for(const slot of slots)say(slot)},
  isOpen(){return !panel.hidden}}
}
