import './picker.css'
import type {Locale} from '../config'
import {editorCopy} from '../editor-copy'
import {icons} from '../site/shell'
import {labels,names} from './labels'
import {promptFor} from './assistant'

export function openPrompt(lang:Locale,href:string,invalid=false){
 const t=labels(lang),box=document.createElement('dialog')
 box.className='smart agent-prompt'
 box.setAttribute('aria-labelledby','agent-heading')
 box.innerHTML=`<header><span>${icons.match}${names[lang]}</span>
  <button data-close id="smart-cancel" aria-label="${t.cancel}">×</button></header>
  <section><h2 id="agent-heading">${t.heading}</h2><p>${t.hint}</p>
  <div class="prompt-paper"><p id="agent-text" tabindex="0" dir="auto"></p></div>
  <button class="btn solid" id="copy-prompt">
   <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M5 16H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2h9a1 1 0 0 1 1 1v1"/></svg>
   <span aria-live="polite">${t.prompt}</span>
  </button><p role="status" hidden></p></section>`
 const body=box.querySelector<HTMLElement>('#agent-text')!,button=box.querySelector<HTMLButtonElement>('#copy-prompt')!
 const caption=button.querySelector('span')!,status=box.querySelector<HTMLElement>('[role=status]')!
 body.textContent=promptFor(lang,href)
 if(invalid){status.hidden=false;status.textContent=t.bad}
 let timer=0
 button.onclick=async()=>{
  clearTimeout(timer)
  try{
   await navigator.clipboard.writeText(body.textContent!)
   if(!box.open)return
   status.hidden=true
   caption.textContent=editorCopy[lang].copied
   timer=window.setTimeout(()=>caption.textContent=t.prompt,2200)
  }catch{
   if(!box.open)return
   caption.textContent=t.prompt
   body.focus();window.getSelection()?.selectAllChildren(body)
   status.hidden=false;status.textContent=t.manual
  }
 }
 box.querySelector<HTMLButtonElement>('[data-close]')!.onclick=()=>box.close()
 box.onclose=()=>{clearTimeout(timer);box.remove()}
 document.body.append(box);box.showModal()
 return box
}
