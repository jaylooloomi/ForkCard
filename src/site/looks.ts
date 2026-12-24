import atlas from '../assets/showcase/looks.webp'
import templates from '../../templates/templates.json'
import { FULL_STRENGTH } from '../effect-strength'
import { siteCopy } from '../site-copy'
import { loadWorkNames, workName } from '../work-names'
import { normalizeFinish } from '../text-finish'
import type { Locale } from '../config'
import type { Look } from '../download'
import { stand, wordsOf } from './title'
import { lay } from './words'
type Series='tech'|'all'
type Entry={key:string;number:number;tech:boolean;look:Look}
/** The atlas holds the fronts of all ready-made looks without their words, twelve to a row. */
export const LOOK_COLUMNS=12
const keyOf=({selection:{material,theme,effect},finish,strength}:Look)=>[theme,material,effect,finish,effect==='none'?FULL_STRENGTH:strength].join('|')
const entries:Entry[]=(templates as {theme:string;material:string;effect:string;textFinish:string;effectStrength?:number;series?:string}[]).map((each,i)=>{
 const look:Look={selection:{theme:each.theme,material:each.material,effect:each.effect},finish:normalizeFinish(each.textFinish),strength:each.effectStrength??FULL_STRENGTH}
 return {key:keyOf(look),number:i+1,tech:each.series==='tech',look}
})
const ROWS=Math.ceil(entries.length/LOOK_COLUMNS)
/** Ready-made looks on a strip below the picture: those for technology companies, or all of them. */
export function installLooks(host:HTMLElement,first:Look,language:Locale,wear:(look:Look)=>void){
 let locale=language,worn=keyOf(first),series:Series='tech',at=0
 const known=entries.find(entry=>entry.key===worn),shown:Entry[]=[]
 // A look of one's own comes first, so that there is a way back to it.
 const own:Entry|undefined=known?undefined:{key:worn,number:0,tech:true,look:first}
 if(known&&!known.tech)series='all'
 host.innerHTML=`<div class="look-tabs" role="tablist">${(['tech','all'] as const).map(each=>`<button type="button" role="tab" id="looks-${each}" data-series="${each}" aria-controls="look-strip"><span></span></button>`).join('')}</div><div class="look-strip" id="look-strip" role="listbox" aria-orientation="horizontal"></div>`
 host.hidden=false
 const strip=host.querySelector<HTMLElement>('.look-strip')!,tabs=[...host.querySelectorAll<HTMLElement>('[role=tab]')],print=document.createElement('canvas')
 print.width=240;print.height=144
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
 function spreadOut(next:Series){
  series=next;shown.length=0;shown.push(...own?[own]:[],...entries.filter(entry=>series==='all'||entry.tech))
  at=Math.max(0,shown.findIndex(entry=>entry.key===worn))
  for(const tab of tabs){const mine=tab.dataset.series===series;tab.setAttribute('aria-selected',String(mine));tab.tabIndex=mine?0:-1}
  strip.setAttribute('aria-labelledby','looks-'+series)
  strip.replaceChildren(...shown.map(({number})=>{
   const option=document.createElement('button'),card=document.createElement('span'),name=document.createElement('span')
   option.type='button';option.className='look';option.setAttribute('role','option');card.className='look-card';name.className='look-name'
   if(number){card.style.backgroundImage=`url("${atlas}")`;card.style.backgroundSize=`${LOOK_COLUMNS*100}% ${ROWS*100}%`;card.style.backgroundPosition=`${(number-1)%LOOK_COLUMNS/(LOOK_COLUMNS-1)*100}% ${ROWS>1?Math.floor((number-1)/LOOK_COLUMNS)/(ROWS-1)*100:0}%`}
   else card.append(print)
   option.append(card,name);return option
  }))
  mark();names();bring(options()[at],false)
 }
 function choose(i:number){
  const entry=shown[i];if(!entry)return
  at=i;const same=entry.key===worn;worn=entry.key;mark();bring(options()[i])
  if(!same)wear(entry.look)
 }
 strip.addEventListener('click',event=>{const option=(event.target as Element).closest<HTMLElement>('.look');if(option)choose(options().indexOf(option))})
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
 for(const tab of tabs){
  tab.addEventListener('click',()=>{if(tab.dataset.series!==series)spreadOut(tab.dataset.series as Series)})
  tab.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;event.preventDefault();spreadOut(series==='tech'?'all':'tech');tabs.find(each=>each.dataset.series===series)?.focus({preventScroll:true})})
 }
 function setLocale(next:Locale){
  locale=next
  for(const tab of tabs)lay(tab.querySelector('span')!,lang=>siteCopy[lang][tab.dataset.series==='tech'?'techLooks':'allLooks'],locale)
  names();void loadWorkNames(next).then(()=>{if(locale===next)names()}).catch(()=>{})
 }
 setLocale(locale);spreadOut(series)
 return {
  setLocale,
  /** The visitor's own look is drawn from the first picture that was taken of it. */
  own(bare:CanvasImageSource){if(own&&worn===own.key&&!print.dataset.drawn){const pen=print.getContext('2d')!;pen.imageSmoothingQuality='high';pen.drawImage(bare,0,0,print.width,print.height);print.dataset.drawn='true'}}
 }
}
