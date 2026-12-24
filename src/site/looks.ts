import atlas from '../assets/showcase/looks.webp'
import templates from '../../templates/templates.json' with {type:'json'}
import { FULL_STRENGTH } from '../effect-strength'
import { siteCopy } from '../site-copy'
import { loadWorkNames, workName } from '../work-names'
import { normalizeFinish } from '../text-finish'
import type { Locale } from '../config'
import type { Look } from '../download'
import { stand, wordsOf } from './title'
import { lay } from './words'
import { groups, inGroup, showroomLook, type Group } from './look-groups.ts'
type Entry={key:string;number:number;tech:boolean;look:Look}
/** The atlas holds the fronts of all ready-made looks without their words, twelve to a row. */
export const LOOK_COLUMNS=12
const keyOf=({selection:{material,theme,effect},finish,strength}:Look)=>[theme,material,effect,finish,effect==='none'?FULL_STRENGTH:strength].join('|')
const entries:Entry[]=templates.map(showroomLook).map((each,i)=>{
 const look:Look={selection:{theme:each.theme,material:each.material,effect:each.effect},finish:normalizeFinish(each.textFinish),strength:each.effectStrength??FULL_STRENGTH}
 return {key:keyOf(look),number:i+1,tech:each.series==='tech',look}
})
const ROWS=Math.ceil(entries.length/LOOK_COLUMNS)
/** Filter the strip without changing the photographed card. */
export function installLooks(host:HTMLElement,first:Look,language:Locale,wear:(look:Look)=>void){
 let locale=language,worn=keyOf(first),series:Group='all',at=0
 const known=entries.find(entry=>entry.key===worn),shown:Entry[]=[]
 // A look of one's own comes first, so that there is a way back to it.
 const own:Entry|undefined=known?undefined:{key:worn,number:0,tech:false,look:first}
 host.innerHTML=`<div class="look-tabs" role="tablist">${groups.map(each=>`<button type="button" role="tab" id="looks-${each}" data-series="${each}" aria-controls="look-strip"><span></span></button>`).join('')}</div>
 <div class="look-browser">
  <div class="look-strip" id="look-strip" role="listbox" aria-orientation="horizontal"></div>
  <input class="look-scroll" type="range" min="0" step="1" aria-controls="look-strip">
 </div>`
 host.hidden=false
 const strip=host.querySelector<HTMLElement>('.look-strip')!,tabs=[...host.querySelectorAll<HTMLElement>('[role=tab]')],print=document.createElement('canvas')
 print.width=240;print.height=144
 const scroll=host.querySelector<HTMLInputElement>('.look-scroll')!
 function syncScroll(){
  const width=strip.clientWidth,full=strip.scrollWidth
  scroll.hidden=full<=width
  scroll.max=String(full-width)
  scroll.style.setProperty('--thumb',100*width/full+'%')
  scroll.value=String(strip.scrollLeft)
 }
 new ResizeObserver(syncScroll).observe(strip)
 strip.addEventListener('scroll',()=>{scroll.value=String(strip.scrollLeft)})
 scroll.addEventListener('input',()=>{strip.scrollLeft=Number(scroll.value)})
 const options=()=>[...strip.children] as HTMLElement[]
 function mark(){
  for(const [i,option] of options().entries()){option.setAttribute('aria-selected',String(shown[i]!.key===worn));option.tabIndex=i===at?0:-1}
 }
 function names(){
  for(const [i,option] of options().entries()){
   const {number,look:{selection}}=shown[i]!,work=workName('themes',selection.theme,locale),stockName=workName('materials',selection.material,locale)
   option.setAttribute('aria-label',[number||'',work.plain,stockName.plain].filter(Boolean).join(', '));option.title=`${work.title} · ${work.plain}`
   stand(option.querySelector('.look-name')!,wordsOf(work.plain))
  }
 }
 function bring(option:HTMLElement|undefined,smooth=true){
  if(!option)return
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
  strip.scrollTo({left:option.offsetLeft-(strip.clientWidth-option.offsetWidth)/2,behavior:smooth&&!calm?'smooth':'auto'})
 }
 function spreadOut(next:Group){
  series=next
  const matches=entries.filter(entry=>inGroup(series,entry.look.selection.theme,entry.tech))
  if(series==='tech')matches.sort((a,b)=>Number(b.tech)-Number(a.tech))
  shown.length=0
  if(own&&series==='all')shown.push(own)
  shown.push(...matches)
  at=Math.max(0,shown.findIndex(entry=>entry.key===worn))
  for(const tab of tabs){const mine=tab.dataset.series===series;tab.setAttribute('aria-selected',String(mine));tab.tabIndex=mine?0:-1}
  strip.setAttribute('aria-labelledby','looks-'+series)
  scroll.setAttribute('aria-labelledby','looks-'+series)
  strip.replaceChildren(...shown.map(({number})=>{
   const option=document.createElement('button'),card=document.createElement('span'),name=document.createElement('span')
   option.type='button';option.className='look';option.setAttribute('role','option');card.className='look-card';name.className='look-name'
   if(number){card.style.backgroundImage=`url("${atlas}")`;card.style.backgroundSize=`${LOOK_COLUMNS*100}% ${ROWS*100}%`;card.style.backgroundPosition=`${(number-1)%LOOK_COLUMNS/(LOOK_COLUMNS-1)*100}% ${ROWS>1?Math.floor((number-1)/LOOK_COLUMNS)/(ROWS-1)*100:0}%`}
   else card.append(print)
   option.append(card,name);return option
  }))
  mark();names();bring(options()[at],false);syncScroll()
 }
 function choose(i:number){
  const entry=shown[i];if(!entry)return
  at=i;const same=entry.key===worn;worn=entry.key;mark();bring(options()[i])
  if(!same)wear(entry.look)
 }
 // Touchscreens keep native momentum scrolling. A mouse press remains a click until it travels.
 let drag:{id:number;x:number;left:number}|undefined,dragged=false
 strip.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0)return
  dragged=false
  if(event.pointerType==='touch'||strip.scrollWidth<=strip.clientWidth)return
  const owner=(event.target as Element).closest('.look')??strip
  owner.setPointerCapture(event.pointerId)
  strip.scrollTo({left:strip.scrollLeft,behavior:'instant'})
  drag={id:event.pointerId,x:event.clientX,left:strip.scrollLeft}
 })
 strip.addEventListener('pointermove',event=>{
  if(!drag||drag.id!==event.pointerId)return
  const dx=event.clientX-drag.x
  if(!dragged&&Math.abs(dx)<5)return
  dragged=true;strip.classList.add('dragging')
  strip.scrollLeft=drag.left-dx
 })
 function release(event:PointerEvent){
  if(drag?.id!==event.pointerId)return
  drag=undefined;strip.classList.remove('dragging')
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)strip.addEventListener(type,release)
 strip.addEventListener('click',event=>{
  if(dragged&&event.detail){event.preventDefault();return}
  const option=(event.target as Element).closest<HTMLElement>('.look')
  if(option)choose(options().indexOf(option))
 })
 strip.addEventListener('keydown',event=>{
  const last=shown.length-1,next=({ArrowRight:Math.min(at+1,last),ArrowLeft:Math.max(at-1,0),Home:0,End:last} as Record<string,number>)[event.key]
  if(next===undefined)return
  event.preventDefault();at=next;mark();const option=options()[at];option?.focus({preventScroll:true});bring(option)
 })
 // A wheel only knows up and down; over the strip it runs along it, and at its ends it is the page's again.
 strip.addEventListener('wheel',event=>{
  if(event.deltaX||event.ctrlKey||!event.deltaY)return
  const before=strip.scrollLeft;strip.scrollLeft+=event.deltaY
  if(strip.scrollLeft!==before)event.preventDefault()
 },{passive:false})
 for(const [i,tab] of tabs.entries()){
  tab.addEventListener('click',()=>{if(groups[i]!==series)spreadOut(groups[i]!)})
  tab.addEventListener('keydown',event=>{
   const n=tabs.length
   const next=({ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,ArrowUp:(i+n-2)%n,ArrowDown:(i+2)%n,Home:0,End:n-1} as Record<string,number>)[event.key]
   if(next===undefined)return
   event.preventDefault();spreadOut(groups[next]!);tabs[next]!.focus({preventScroll:true})
  })
 }
 function setLocale(next:Locale){
  locale=next
  for(const [i,tab] of tabs.entries())lay(tab.querySelector('span')!,lang=>siteCopy[lang][`${groups[i]!}Looks`],locale)
  names();void loadWorkNames(next).then(()=>{if(locale===next)names()}).catch(()=>{})
 }
 setLocale(locale);spreadOut(series)
 return {
  setLocale,
  /** The visitor's own look is drawn from the first picture that was taken of it. */
  own(bare:CanvasImageSource){if(own&&worn===own.key&&!print.dataset.drawn){const pen=print.getContext('2d')!;pen.imageSmoothingQuality='high';pen.drawImage(bare,0,0,print.width,print.height);print.dataset.drawn='true'}}
 }
}
