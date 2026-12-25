import './picker.css'
import atlas from '../assets/showcase/looks.webp'
import type {Locale,Profile} from '../config'
import {siteCopy} from '../site-copy'
import {editorCopy} from '../editor-copy'
import {contactLabels} from '../contact-card'
import {labels} from './labels'
import {withEdits,wordsOn,type Edits,type EditField} from '../card-edits'
import {languageNames,icons} from '../site/shell'
import {workName} from '../work-names'
import {cardPageUrl,cardQrTarget} from '../export-route'
import {prepareCardFonts} from '../card-fonts'
import {captureArt,compose,type Look} from '../download'
import {TEXT_FINISHES,finishLabels} from '../text-finish'
import {catalogue,change,fields,type Draft} from './match'
import type {Preview} from './route'
import {localEdits,type LocalCard} from './local-card'

export type MatchState={look:Look;locale:Locale;edits:Edits|null;base:Profile;href:string}
export function openReview(now:MatchState,three:boolean,confirm:(next:MatchState)=>Promise<void>,preview:Preview,local?:LocalCard){
 const {spec,proposal:choice}=preview,lang=now.locale,t=labels(lang),ui=siteCopy[lang]
 const target=()=>spec.lang??lang
 const box=document.createElement('dialog')
 box.className='smart agent-review';box.setAttribute('aria-labelledby','review-heading')
 box.innerHTML=`<header><h2 id="review-heading">${icons.match}${t.preview}</h2>
  <button data-close id="smart-cancel" aria-label="${t.cancel}">×</button></header>
  <section class="smart-preview">
   <div class="smart-figure"><div data-print></div><span data-paper>${t.approx}</span></div>
   <div class="smart-meta"><span>${languageNames[target()]}</span><button data-flip></button></div>
   <div class="smart-results"></div><h3></h3><p data-spec></p><p data-why></p>
   <details class="smart-edits"><summary></summary><div data-fields></div></details>
  </section>
  <footer><div role="status"></div><button data-apply id="smart-apply" class="btn solid">${t.apply}</button></footer>`
 const get=<T extends HTMLElement=HTMLElement>(s:string)=>box.querySelector<T>(s)!
 const results=get('.smart-results'),edits=get<HTMLDetailsElement>('.smart-edits')
 const apply=get<HTMLButtonElement>('[data-apply]'),status=get('[role=status]')
 let index=0,back=false,busy=false,revision=0,drawTimer=0
 const picture=new Image();picture.src=atlas
 const design=()=>catalogue[choice.ideas[index].id-1]
 const chosen=():Look=>{
  const look=choice.ideas.length?design().look:now.look
  return {
   selection:{theme:spec.theme??look.selection.theme,material:spec.material??look.selection.material,effect:spec.effect??look.selection.effect},
   finish:spec.finish??look.finish,strength:spec.strength??look.strength
  }
 }
 const checked=new Map<keyof Draft,HTMLInputElement>()
 function edited(){
  const theme=now.look.selection.theme
  if(local)return localEdits(local,choice.draft,theme,target())
  const patch:Draft={}
  for(const [key,input] of checked)if(input.checked)patch[key]=choice.draft[key]
  return Object.keys(patch).length||chosen().selection.theme!==theme?
   change(now.base,now.edits,theme,target(),patch):now.edits
 }
 const caption=(key:EditField)=>key==='telephone'||key==='email'||key==='address'?contactLabels(lang)[key]:editorCopy[lang].fields[key]
 const rows=get('[data-fields]')
 if(local){
  const actual=wordsOn(withEdits(now.base,edited()),target())
  for(const key of Object.keys(actual) as EditField[]){
   if(!actual[key])continue
   const row=document.createElement('div'),field=document.createElement('small')
   field.textContent=caption(key);row.append(field,actual[key]);rows.append(row)
  }
 }else for(const key of fields){
  if(!choice.draft[key])continue
  const row=document.createElement('div'),label=document.createElement('label'),input=document.createElement('input')
  input.type='checkbox';input.id='accept-'+key;input.checked=true;checked.set(key,input)
  label.append(input,caption(key));row.append(label,choice.draft[key]!);rows.append(row)
 }
 edits.hidden=!rows.childElementCount;edits.open=!edits.hidden
 get('summary').textContent=local?t.preview:t.review
 edits.onchange=()=>update()
 status.textContent=local?t.replace:checked.size?t.approve:t.privacy
 results.hidden=choice.ideas.length<2
 choice.ideas.forEach(({id},i)=>{
   const item=catalogue[id-1],button=document.createElement('button')
   const art=document.createElement('span'),name=document.createElement('span')
   art.style.backgroundImage='url("'+atlas+'")'
   art.style.backgroundPosition=((id-1)%12)*100/11+'% '+Math.floor((id-1)/12)*100/5+'%'
   name.textContent=workName('themes',item.theme,lang).plain
   if(choice.ideas.some(other=>other.id!==id&&catalogue[other.id-1].theme===item.theme)){
    name.textContent+=' · '+workName('materials',item.look.selection.material,lang).plain
   }
   button.dataset.look=String(id);button.append(art,name);button.title=name.textContent
   button.onclick=()=>{index=i;update()}
   results.append(button)
 })
 // A fast proof uses the same catalogue image as the showroom. Replace it
 // with the selected material, ink and two actual faces when WebGL is ready.
 type Art=Awaited<ReturnType<typeof captureArt>>
 let last:{key:string;art:Art}|undefined,running=false
 function paint(art:Art,look:Look,card:Profile){
  const qr=cardQrTarget(now.href,look.selection,card,target(),look.finish,look.strength)
  const canvas=compose(back?'back':'front',art.sources[back?1:0],art.palette,card,target(),look.finish,qr)
  canvas.setAttribute('aria-label',back?ui.seeFront:ui.seeBack)
  get('[data-print]').replaceChildren(canvas)
  get('[data-paper]').hidden=!art.fallback
 }
 function proof(look:Look,card:Profile){
  const c=document.createElement('canvas');c.width=1000;c.height=600
  const ctx=c.getContext('2d')!
  ctx.fillStyle='#efeae0';ctx.fillRect(0,0,1000,600)
  const pos=choice.ideas.length&&design().theme===look.selection.theme?design().id-1:catalogue.findIndex(x=>x.theme===look.selection.theme)
  if(pos>=0&&picture.naturalWidth){
   const w=picture.naturalWidth/12,h=picture.naturalHeight/6
   ctx.drawImage(picture,pos%12*w,Math.floor(pos/12)*h,w,h,0,0,1000,600)
  }
  const [r,g,b]=ctx.getImageData(160,290,1,1).data,dark=r*.3+g*.6+b*.1<135
  const plain=document.createElement('canvas');plain.width=1000;plain.height=600
  const bg='#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('')
  const flat=plain.getContext('2d')!;flat.fillStyle=bg;flat.fillRect(0,0,1000,600)
  paint({sources:[c,plain],palette:{background:bg,ink:dark?'#fffaf1':'#201d19',accent:dark?'#ffdd98':'#79613b'},fallback:true},look,card)
 }
 function update(){
  const look=chosen(),key=JSON.stringify(look),token=++revision
  const card=withEdits(now.base,edited())
  for(const [i,b] of [...results.children].entries())b.setAttribute('aria-pressed',String(i===index))
  const title=(axis:'themes'|'materials'|'effects',id:string)=>workName(axis,id,lang).plain
  get('h3').textContent=title('themes',look.selection.theme)
  const effect=look.selection.effect==='none'?null:title('effects',look.selection.effect)+' '+look.strength+'%'
  get('[data-spec]').textContent=[title('materials',look.selection.material),effect,finishLabels(lang).options[TEXT_FINISHES.indexOf(look.finish)]].filter(Boolean).join(' · ')
  get('[data-why]').textContent=choice.ideas[index]?.reason??''
  get('[data-flip]').textContent=back?ui.seeFront:ui.seeBack
  const draw=()=>{if(box.open&&token===revision){
   if(last?.key===key)paint(last.art,look,card)
   else proof(look,card)
  }}
  draw()
  void Promise.all([prepareCardFonts(card,target()),picture.decode()]).then(draw).catch(()=>{})
  clearTimeout(drawTimer)
  if(!three||last?.key===key)return
  async function capture(){
   if(!box.open||busy||token!==revision)return
   if(running){drawTimer=window.setTimeout(capture,180);return}
   running=true
   try{
    const art=await captureArt(look,()=>{})
    if(!art.fallback){last={key,art};draw()}
   }catch{ /* The labelled static proof remains available. */ }
   finally{running=false}
  }
  drawTimer=window.setTimeout(capture,650)
 }
 get('[data-flip]').onclick=()=>{back=!back;update()}
 get('[data-close]').onclick=()=>{if(!busy)box.close()}
 box.oncancel=e=>{if(busy)e.preventDefault()}
 box.onclose=()=>{clearTimeout(drawTimer);box.remove()}
 apply.onclick=async()=>{
  if(busy)return
  busy=true;apply.disabled=true;get('.smart-preview').inert=true;status.textContent=t.wait
  const look=chosen(),href=cardPageUrl(now.href,look.selection,target(),look.finish,look.strength)
  try{await confirm({...now,look,edits:edited(),href,locale:target()});box.close()}
  catch{status.textContent=t.failed}
  finally{busy=false;apply.disabled=false;get('.smart-preview').inert=false}
 }
 document.body.append(box);box.showModal();update()
 return box
}
