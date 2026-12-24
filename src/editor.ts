import {isBorrowed,isOwn,LONGEST,webAddress,wordsOn,type EditField,type Edits} from './card-edits'
import type {Locale,Profile} from './config'
import {contactLabels} from './contact-card'
import {editorCopy} from './editor-copy'
import {copy} from './locales/strings'
import {siteCopy} from './site-copy'
import {hearTongues,icons,languageMarks,languageNames,markTongue,tongues} from './site/shell'
import {lay,type Say} from './site/words'
type Side='front'|'back'
export const EDITOR_FIELDS:Record<Side,readonly EditField[]>={
 front:['name','alternateName','title','company','telephone','email','address'],
 back:['headline','tagline','area1','area2','area3','qrUrl','linkLabel','linkUrl']
}
/** What a phone should offer above the keys, and what the browser may fill in. */
const HINTS:Partial<Record<EditField,{type?:string;mode?:string;fill?:string}>>={
 name:{fill:'name'},title:{fill:'organization-title'},company:{fill:'organization'},telephone:{type:'tel',mode:'tel',fill:'tel'},email:{type:'email',mode:'email',fill:'email'},address:{fill:'street-address'},qrUrl:{type:'url',mode:'url',fill:'url'},linkUrl:{type:'url',mode:'url'}
}
const named=(field:EditField):Say=>locale=>field==='telephone'||field==='email'||field==='address'?contactLabels(locale)[field]:editorCopy[locale].fields[field]
/** Writing on the card: the inscription beside it gives its place to a sheet
 * with the lines of one side, and every letter stands on the card at once. */
export function installEditor(host:HTMLElement,bar:HTMLElement,button:HTMLElement,options:{
 card:()=>{shown:Profile;edits:Edits|null}
 write:(field:EditField,text:string)=>void
 /** Takes everything back, or with `undo` brings it back again. */
 reset:(undo:boolean)=>void
 speak:(locale:Locale)=>void
 turn:(side:Side)=>void
 mark:(field:EditField|null)=>void
 file:()=>string
 opened:()=>void
 closed:()=>void
}){
 let locale:Locale='en',side:Side='front',undo=false,copied=0
 const reset=document.createElement('button');reset.type='button';reset.id='write-reset';reset.className='btn end';reset.innerHTML=icons.reset+'<span></span>'
 const done=document.createElement('button');done.type='button';done.id='write-close';done.className='btn solid';done.innerHTML='<span></span>'
 bar.append(reset,done)
 const panel=document.createElement('section');panel.className='write';panel.id='write-panel';panel.hidden=true;panel.setAttribute('aria-labelledby','write-heading')
 panel.innerHTML=`<h2 class="sr-only" id="write-heading"></h2><div class="write-sheet">
  ${tongues()}
  <div class="write-sides" role="tablist" aria-labelledby="write-heading">${(['front','back'] as const).map(each=>`<button type="button" role="tab" id="write-${each}" data-side="${each}" aria-controls="write-lines"><span></span></button>`).join('')}</div>
  <form class="write-lines" id="write-lines" role="tabpanel" autocomplete="on" novalidate>${(['front','back'] as const).flatMap(each=>EDITOR_FIELDS[each].map(field=>{
   const {type='text',mode,fill}=HINTS[field]??{}
   return `<div class="line" data-line="${field}" data-of="${each}"><label for="write-${field}"><span class="line-name"></span></label><span class="line-from" aria-hidden="true"></span><input id="write-${field}" name="${field}" type="${type}" maxlength="${LONGEST}" ${mode?`inputmode="${mode}"`:''} autocomplete="${fill??'off'}" spellcheck="false" aria-describedby="write-${field}-says"><span class="sr-only" id="write-${field}-says"></span></div>`
  })).join('')}</form></div>
  <div class="write-foot"><p class="write-note"></p><div class="write-acts"><button type="button" class="btn end" id="write-copy"><span></span></button><button type="button" class="btn end carry" id="write-file">${icons.save}<span></span></button></div></div>`
 host.append(panel)
 const el=<T extends HTMLElement=HTMLElement>(selector:string)=>panel.querySelector<T>(selector)!
 const lines=el('.write-lines'),input=(field:EditField)=>el<HTMLInputElement>('#write-'+field)
 const offerUndo=()=>{const {edits}=options.card();lay(reset.querySelector('span')!,lang=>[siteCopy[lang].reset,editorCopy[lang].undo],locale,undo?1:0);reset.title=undo?editorCopy[locale].undo:siteCopy[locale].reset;reset.setAttribute('aria-label',reset.title);(reset as HTMLButtonElement).disabled=!undo&&!edits}
 /** Fills in what stands on the card. The line under the hand is left alone: its cursor would jump. */
 function show(){
  const {shown,edits}=options.card(),words=wordsOn(shown,locale)
  for(const field of [...EDITOR_FIELDS.front,...EDITOR_FIELDS.back]){
   const box=input(field),line=box.parentElement!,web=field==='qrUrl'||field==='linkUrl'
   // An address that is no address yet stands in the line, but not on the card.
   const text=web&&edits?.shared[field]!==undefined?edits.shared[field]!:words[field]
   if(document.activeElement!==box&&box.value!==text)box.value=text
   const wrong=web&&webAddress(box.value)===null&&document.activeElement!==box,borrowed=isBorrowed(edits,locale,field)
   line.classList.toggle('own',isOwn(edits,locale,field));line.classList.toggle('wrong',wrong)
   if(wrong)box.setAttribute('aria-invalid','true');else box.removeAttribute('aria-invalid')
   box.placeholder=field==='qrUrl'?editorCopy[locale].scan:field==='linkUrl'?'https://':''
   el(`#write-${field}-says`).textContent=wrong?editorCopy[locale].wrong:borrowed?editorCopy[locale].from(languageNames[edits!.main]):''
   const from=line.querySelector<HTMLElement>('.line-from')!
   if(wrong)lay(from,lang=>editorCopy[lang].wrong,locale)
   else{from.className='line-from';from.replaceChildren(borrowed?languageMarks[edits!.main]:'')}
  }
  offerUndo()
 }
 function face(next:Side,focus=false){
  side=next;panel.dataset.side=next
  for(const tab of panel.querySelectorAll<HTMLElement>('[role=tab]')){const mine=tab.dataset.side===next;tab.setAttribute('aria-selected',String(mine));tab.tabIndex=mine?0:-1;if(mine&&focus)tab.focus({preventScroll:true})}
  lines.setAttribute('aria-labelledby','write-'+next);lines.scrollTop=0
 }
 const turnTo=(next:Side,focus=false)=>{if(next!==side||focus)face(next,focus);options.turn(next)}
 lines.addEventListener('input',event=>{
  const box=event.target as HTMLInputElement
  undo=false;options.write(box.name as EditField,box.value);show()
 })
 lines.addEventListener('focusin',event=>{options.mark((event.target as HTMLInputElement).name as EditField);(event.target as HTMLElement).parentElement!.classList.remove('wrong')})
 lines.addEventListener('focusout',()=>{options.mark(null);queueMicrotask(show)})
 // Enter goes on to the next line, and from the last one over to the back.
 lines.addEventListener('submit',event=>event.preventDefault())
 lines.addEventListener('keydown',event=>{
  if(event.key!=='Enter'||event.isComposing)return
  event.preventDefault()
  const own=EDITOR_FIELDS[side],at=own.indexOf((event.target as HTMLInputElement).name as EditField),next=own[at+1]
  if(next)focus(next);else if(side==='front')focus(EDITOR_FIELDS.back[0]!);else done.focus()
 })
 for(const tab of panel.querySelectorAll<HTMLElement>('[role=tab]')){
  tab.addEventListener('click',()=>turnTo(tab.dataset.side as Side,true))
  tab.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(event.key)){event.preventDefault();turnTo(event.key==='Home'?'front':event.key==='End'?'back':side==='front'?'back':'front',true)}})
 }
 hearTongues(el('.tongues'),options.speak)
 function focus(field:EditField){
  const of=(EDITOR_FIELDS.front as readonly string[]).includes(field)?'front':'back'
  if(of!==side)turnTo(of)
  const box=input(field);box.focus({preventScroll:true});box.select();reveal()
 }
 /** Keeps the line that is being written in sight. */
 function reveal(){
  const box=document.activeElement;if(!(box instanceof HTMLInputElement)||!lines.contains(box))return
  box.parentElement!.scrollIntoView({block:'nearest'})
 }
 reset.addEventListener('click',()=>{options.reset(undo);undo=!undo;show()})
 el('#write-file').addEventListener('click',()=>{
  const url=URL.createObjectURL(new Blob([options.file()],{type:'application/json'})),a=document.createElement('a')
  a.href=url;a.download='profile.json';a.click();window.setTimeout(()=>URL.revokeObjectURL(url),4000)
 })
 const offerCopy=(state:0|1)=>lay(el('#write-copy span'),lang=>[editorCopy[lang].copy,editorCopy[lang].copied],locale,state)
 el('#write-copy').addEventListener('click',()=>{
  navigator.clipboard?.writeText(options.file()).then(()=>{window.clearTimeout(copied);offerCopy(1);copied=window.setTimeout(()=>offerCopy(0),1800)}).catch(error=>console.info('The clipboard is not available.',error))
 })
 function open(){if(!panel.hidden)return;options.opened();undo=false;panel.hidden=false;button.setAttribute('aria-expanded','true');show();el('[role=tab][aria-selected=true]').focus({preventScroll:true})}
 function close(restoreFocus=true){if(panel.hidden)return;panel.hidden=true;options.mark(null);button.setAttribute('aria-expanded','false');options.closed();if(restoreFocus)button.focus()}
 button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','write-panel');button.addEventListener('click',open)
 done.addEventListener('click',()=>close())
 panel.addEventListener('keydown',event=>{event.stopPropagation();if(event.key==='Escape'&&!event.isComposing){event.preventDefault();close()}})
 face('front')
 return {
  close,show,focus,reveal,isOpen:()=>!panel.hidden,
  back(){if(panel.hidden)return false;close();return true},
  /** The card was turned over by hand. */
  turned(next:Side){if(next!==side)face(next)},
  setLocale(next:Locale){
   locale=next
   el('#write-heading').textContent=siteCopy[locale].write;markTongue(el('.tongues'),locale)
   for(const each of ['front','back'] as const)lay(el(`#write-${each} span`),lang=>copy[lang][each],locale)
   for(const field of [...EDITOR_FIELDS.front,...EDITOR_FIELDS.back])lay(el(`[data-line=${field}] .line-name`),named(field),locale)
   lay(el('.write-note'),lang=>editorCopy[lang].note,locale);lay(el('#write-file span'),lang=>editorCopy[lang].file,locale);offerCopy(0)
   lay(done.querySelector('span')!,lang=>siteCopy[lang].done,locale);show()
  }
 }
}
