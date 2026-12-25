import './picker.css'
import './brief.css'
import {safeHttpsUrl,type Locale} from '../config'
import {editorCopy} from '../editor-copy'
import {icons} from '../site/shell'
import {labels,names} from './labels'
import {briefCopy} from './brief-copy'
import {briefFields,essentials,fullPromptFor,guideFor,promptFor} from './assistant'
import {fieldOrder} from './workflow'

export function openPrompt(lang:Locale,href:string,invalid=false,advanced=false){
 const t=labels(lang),b=briefCopy(lang),box=document.createElement('dialog')
 box.className='smart agent-prompt brief'
 box.lang=lang
 box.setAttribute('aria-labelledby','agent-heading')
 box.innerHTML=`<header><h2 id="agent-heading">${icons.match}${names[lang]}</h2>
  <button data-close id="smart-cancel" aria-label="${t.cancel}">×</button></header>
  <div class="brief-modes">
   <button type="button" aria-controls="agent-text">${b.guided}</button>
   <button type="button" aria-controls="brief-fields">${b.advanced}</button>
  </div>
  <form id="brief-form" novalidate autocomplete="off">
   <div class="brief-scroll">
    <div id="brief-fields"></div>
    <div id="brief-guide" hidden>
     <h2>${t.heading}</h2>
     <p id="agent-text" tabindex="0" dir="auto"></p>
    </div>
    <div class="brief-tools">
     <a target="_blank" rel="noopener noreferrer">${b.rules} ↗</a>
     <button type="button" id="copy-full">${b.backup}</button>
    </div>
   </div>
   <footer>
    <div><p data-note>${b.privacy}</p><p role="status" hidden></p></div>
    <button class="btn solid" id="copy-prompt" type="submit">
     <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M5 16H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2h9a1 1 0 0 1 1 1v1"/></svg>
     <span>${t.prompt}</span>
    </button>
   </footer>
  </form>`
 const get=<T extends HTMLElement=HTMLElement>(selector:string)=>box.querySelector<T>(selector)!
 const paper=get('#agent-text'),fields=get('#brief-fields'),scroll=get('.brief-scroll')
 const status=get('[role=status]'),note=get('[data-note]')
 const modes=Array.from(box.querySelectorAll<HTMLButtonElement>('.brief-modes button'))
 const prompt=promptFor(lang,href)
 get<HTMLAnchorElement>('.brief-tools a').href=guideFor(href).href
 function message(text=''){
  status.hidden=!text
  status.textContent=text
  note.hidden=!!text
 }
 function showMode(guided:boolean){
  fields.hidden=guided;get('#brief-guide').hidden=!guided
  modes[0].setAttribute('aria-pressed',String(guided))
  modes[1].setAttribute('aria-pressed',String(!guided))
  note.textContent=guided?b.guideHint:b.privacy
  paper.textContent=prompt
  message()
  scroll.scrollTop=0
 }
 modes[0].onclick=()=>showMode(true)
 modes[1].onclick=()=>showMode(false)
 showMode(!advanced)
 if(invalid)message(t.bad)

 const groups=[b.basics,b.details,b.contact].map((title,i)=>{
  const group=document.createElement('fieldset')
  group.innerHTML=`<legend><span>0${i+1}</span>${title}</legend>`
  fields.append(group)
  return group
 })
 const inputs=briefFields(lang).map((question,i)=>{
  const key=fieldOrder[i]
  const group=groups[i<essentials?0:i<fieldOrder.indexOf('telephone')?1:2]
  const row=document.createElement('div')
  row.className='brief-field'+(i===2||i===3?' wide':'')
  const input=document.createElement('input')
  input.id='brief-'+i
  input.type=key==='telephone'?'tel':key==='email'?'email':key==='qrUrl'?'url':'text'
  input.required=i<essentials
  input.maxLength=120
  const label=document.createElement('label')
  label.htmlFor=input.id
  label.innerHTML=`<span>${question}</span><small>${input.required?b.required:b.optional}</small>`
  input.oninput=()=>{input.removeAttribute('aria-invalid');message()}
  row.append(label,input)
  if(key==='work'){
   const delegate=document.createElement('label')
   delegate.className='brief-draft'
   delegate.innerHTML=`<input type="checkbox">${b.delegate}`
   const tick=delegate.querySelector('input')!
   tick.onchange=()=>{
    input.disabled=tick.checked;input.required=!tick.checked
    label.querySelector('small')!.textContent=tick.checked?b.delegate:b.required
    input.removeAttribute('aria-invalid');message()
    if(!tick.checked)input.focus()
   }
   row.append(delegate)
  }
  group.append(row)
  return input
 })
 let copying=false
 async function copy(full:boolean){
  if(copying)return
  let answers:string[]|undefined
  if(!fields.hidden){
   for(const input of inputs){
    if(input.disabled)continue
    const value=input.value.trim()
    const error=input.required&&!value?b.missing:
     value&&input.type==='url'&&!safeHttpsUrl(value)?editorCopy[lang].wrong:
     value&&input.type==='email'&&(!input.validity.valid||!/^\S+@\S+\.\S+$/.test(value))?b.badMail:
     /[<>\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(value)?b.invalid:''
    if(error){
     input.setAttribute('aria-invalid','true')
     input.focus();input.scrollIntoView({block:'center'})
     message(error)
     return
    }
   }
   answers=inputs.map(input=>input.disabled?b.delegate:input.value)
  }
  const text=(full?fullPromptFor:promptFor)(lang,href,answers)
  copying=true
  try{
   await navigator.clipboard.writeText(text)
   if(box.open)message(b.ready)
  }catch{
   if(!box.open)return
   const manual=get<HTMLTextAreaElement>('#manual-copy')
   manual.hidden=false;manual.value=text
   manual.focus();manual.select()
   message(t.manual)
  }finally{copying=false}
 }
 const manual=document.createElement('textarea')
 manual.id='manual-copy';manual.readOnly=true;manual.hidden=true
 manual.setAttribute('aria-label',t.manual)
 scroll.append(manual)
 box.addEventListener('input',resetManual)
 box.querySelector('.brief-modes')!.addEventListener('click',resetManual)
 function resetManual(){manual.hidden=true;manual.value=''}
 get<HTMLFormElement>('#brief-form').onsubmit=event=>{event.preventDefault();void copy(false)}
 get('#copy-full').onclick=()=>void copy(true)
 get<HTMLButtonElement>('[data-close]').onclick=()=>box.close()
 box.onclose=()=>box.remove()
 document.body.append(box)
 box.showModal()
 return box
}
