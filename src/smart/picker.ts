import './picker.css'
import atlas from '../assets/showcase/looks.webp'
import type {Locale,Profile} from '../config'
import {siteCopy} from '../site-copy'
import {editorCopy} from '../editor-copy'
import {contactLabels} from '../contact-card'
import {labels} from './labels'
import {withEdits,LONGEST,type Edits,type EditField} from '../card-edits'
import {languageNames,icons} from '../site/shell'
import {roomLight} from '../site/world'
import {seal} from '../site/seal'
import {workName} from '../work-names'
import {cardPageUrl,cardQrTarget} from '../export-route'
import {prepareCardFonts} from '../card-fonts'
import {captureArt,compose,type Look} from '../download'
import {TEXT_FINISHES,finishLabels} from '../text-finish'
import {isSample} from '../sample-person'
import {catalogue,change,fields,type Draft} from './match'
import {matchLink,previewLink,type Preview} from './route'
import {sampleFields} from './examples'
import {reviewEdits,localCard,localEdits,type LocalCard} from './local-card'

const rowsInAtlas=Math.ceil(catalogue.length/12)
export type MatchState={look:Look;locale:Locale;edits:Edits|null;base:Profile;href:string}
export function reviewTheme(preview:Preview,current:string){
 const id=preview.proposal.ideas[0]?.id
 return preview.spec.theme??(id?catalogue[id-1].theme:current)
}
export function openReview(now:MatchState,three:boolean,confirm:(next:MatchState)=>Promise<void>,preview:Preview,local:LocalCard|undefined=preview.card){
 const {spec,proposal:choice}=preview,lang=now.locale,t=labels(lang),ui=siteCopy[lang]
 const target=()=>spec.lang??lang
 const box=document.createElement('dialog')
 box.className='smart agent-review';box.setAttribute('aria-labelledby','review-heading')
 box.innerHTML=`<header><h2 id="review-heading">${seal('seal')}<span>ForkCard</span>${t.preview}</h2>
  <button data-close id="smart-cancel" aria-label="${t.cancel}">×</button></header>
  <section class="smart-preview">
   <div class="smart-stage">
   <div class="smart-figure"><div data-print></div><span data-paper>${t.approx}</span></div>
   <div class="smart-meta"><span>${languageNames[target()]}<small data-example hidden> · ${t.example}</small></span><button data-flip></button></div>
   </div>
   <div class="smart-options">
   <div class="smart-results"></div><div class="smart-description"><h3></h3><p data-spec></p></div><p data-why></p>
   <details class="smart-edits"><summary></summary><div data-fields></div></details>
   </div>
  </section>
  <footer><div role="status"></div>
   <input data-link readonly hidden aria-label="${ui.copyLink}">
   <button id="smart-share" class="btn">${icons.share}${local&&!preview.card?t.shareStyle:t.share}</button>
   <button data-apply id="smart-apply" class="btn solid">${icons.check}${t.apply}</button>
  </footer>`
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
 const share=get<HTMLButtonElement>('#smart-share'),link=get<HTMLInputElement>('[data-link]')
 const hint=preview.card?t.fullLink:local?t.replace:t.approve
 const showName=!local&&isSample(now.base)&&!!Object.keys(choice.draft).length
 const controls=new Map<EditField,{text:HTMLInputElement;tick?:HTMLInputElement}>()
 function approved(){
  const patch:Draft={}
  for(const key of fields){
   const row=controls.get(key)
   if(row?.tick?.checked)patch[key]=row.text.value.trim()
  }
  return patch
 }
 function privateDraft(){
  const card={...local!}
  for(const [key,{text}] of controls)card[key]=text.value.trim()
  return card
 }
 function edited(validate=false){
  const theme=now.look.selection.theme
  if(local)return localEdits(validate?localCard(privateDraft()):privateDraft(),choice.draft,chosen().selection.theme,target())
  const patch=approved()
  if(showName){
   const name=controls.get('name')!.text.value.trim()
   const typedName=(name||initial.name!==undefined)?name:undefined
   return reviewEdits(now.base,chosen().selection.theme,target(),patch,now.edits,typedName)
  }
  return Object.keys(patch).length||chosen().selection.theme!==theme?
   change(now.base,now.edits,theme,target(),patch):now.edits
 }
 const caption=(key:EditField)=>key==='telephone'||key==='email'||key==='address'?contactLabels(lang)[key]:editorCopy[lang].fields[key]
 const rows=get('[data-fields]')
 let frame=0
 function edit(key:EditField){
  back=['headline','tagline','area1','area2','area3','qrUrl'].includes(key)
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(update)
 }
 const initial:Partial<Record<EditField,string>>=local?{...choice.draft,...local}:{...choice.draft}
 if(showName&&now.edits)initial.name=now.edits.words[target()]?.name??now.edits.words[now.edits.main]?.name
 const keys:readonly EditField[]=local?Object.keys(initial) as EditField[]:showName?['name',...fields]:fields
 for(const key of keys){
  const row=document.createElement('div'),label=document.createElement('label'),text=document.createElement('input')
  const tick=local||key==='name'?undefined:document.createElement('input')
  const value=initial[key]??''
  if(tick){
   tick.type='checkbox';tick.id='accept-'+key;tick.checked=!!value
   tick.onchange=()=>edit(key)
   label.append(tick)
  }
  text.type='text';text.id='draft-'+key;text.value=value;text.maxLength=LONGEST
  if(key==='name'&&!local)text.placeholder=t.privateName
  text.autocomplete='off';text.setAttribute('aria-label',caption(key))
  text.onfocus=()=>edit(key)
  text.oninput=()=>{if(tick)tick.checked=true;edit(key)}
  if(!tick)label.htmlFor=text.id
  label.append(caption(key));row.append(label,text);rows.append(row)
  controls.set(key,{text,tick})
 }
 edits.open=true
 get('summary').textContent=local?t.preview:t.review
 status.textContent=hint
 results.hidden=choice.ideas.length<2
 choice.ideas.forEach(({id},i)=>{
   const item=catalogue[id-1],button=document.createElement('button')
   const art=document.createElement('span'),name=document.createElement('span')
   art.style.backgroundImage='url("'+atlas+'")'
   art.style.backgroundSize='1200% '+rowsInAtlas*100+'%'
   art.style.backgroundPosition=((id-1)%12)*100/11+'% '+Math.floor((id-1)/12)*100/(rowsInAtlas-1)+'%'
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
   const w=picture.naturalWidth/12,h=picture.naturalHeight/rowsInAtlas
   ctx.drawImage(picture,pos%12*w,Math.floor(pos/12)*h,w,h,0,0,1000,600)
  }
  const [r,g,b]=ctx.getImageData(160,290,1,1).data,dark=r*.3+g*.6+b*.1<135
  const plain=document.createElement('canvas');plain.width=1000;plain.height=600
  const bg='#'+[r,g,b].map(v=>v.toString(16).padStart(2,'0')).join('')
  const flat=plain.getContext('2d')!;flat.fillStyle=bg;flat.fillRect(0,0,1000,600)
  paint({sources:[c,plain],palette:{background:bg,ink:dark?'#fffaf1':'#201d19',accent:dark?'#ffdd98':'#79613b'},fallback:true},look,card)
 }
 function update(){
  if(!box.open||busy)return
  link.hidden=true;link.value='';status.textContent=hint
  const look=chosen(),key=JSON.stringify(look),token=++revision
  const card=withEdits(now.base,edited())
  get('[data-example]').hidden=!showName||!sampleFields(now.base,card,target()).length
  for(const [i,b] of [...results.children].entries())b.setAttribute('aria-pressed',String(i===index))
  const title=(axis:'themes'|'materials'|'effects',id:string)=>workName(axis,id,lang).plain
  const light=roomLight(look.selection.theme)
  for(const [name,color] of Object.entries(light))box.style.setProperty('--'+name,color)
  get('h3').textContent=title('themes',look.selection.theme)
  const effect=look.selection.effect==='none'?null:title('effects',look.selection.effect)+' '+look.strength+'%'
  get('[data-spec]').textContent=[title('materials',look.selection.material),effect,finishLabels(lang).options[TEXT_FINISHES.indexOf(look.finish)]].filter(Boolean).join(' · ')
  get('[data-why]').textContent=choice.ideas[index]?.reason??''
  get('[data-flip]').innerHTML=icons.turn+(back?ui.seeFront:ui.seeBack)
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
    if(!art.fallback&&box.open&&key===JSON.stringify(chosen())){
     last={key,art}
     if(token===revision)draw()
     else update()
    }
   }catch{ /* The labelled static proof remains available. */ }
   finally{running=false}
  }
  drawTimer=window.setTimeout(capture,650)
 }
 get('[data-flip]').onclick=()=>{back=!back;update()}
 get('[data-close]').onclick=()=>{if(!busy)box.close()}
 box.oncancel=e=>{if(busy)e.preventDefault()}
 box.onclose=()=>{cancelAnimationFrame(frame);clearTimeout(drawTimer);box.remove()}
 share.onclick=async()=>{
  if(busy)return
  let url:string
  try{
   const look=chosen(),id=choice.ideas[index]?.id
   url=preview.card?matchLink(now.href,{
    ...(id?{looks:[id]}:{}),lang:target(),...look.selection,finish:look.finish,strength:look.strength
   },privateDraft()):previewLink(now.href,look,target(),approved())
  }
  catch{status.textContent=t.bad;return}
  share.disabled=true
  try{
   if(navigator.share){
    try{await navigator.share({title:'ForkCard',url});return}
    catch(error){if(error instanceof DOMException&&error.name==='AbortError')return}
   }
   await navigator.clipboard.writeText(url)
   status.textContent=editorCopy[lang].copied
  }catch{
   if(!box.open)return
   link.hidden=false;link.value=url;link.focus();link.select()
   status.textContent=ui.copyLink
  }finally{share.disabled=false}
 }
 apply.onclick=async()=>{
  if(busy)return
  let changes:Edits|null
  try{changes=edited(true)}catch{status.textContent=t.bad;return}
  busy=true;apply.disabled=true;share.disabled=true;get('.smart-preview').inert=true;status.textContent=t.wait
  const look=chosen(),href=cardPageUrl(now.href,look.selection,target(),look.finish,look.strength)
  try{await confirm({...now,look,edits:changes,href,locale:target()});box.close()}
  catch{status.textContent=t.failed}
  finally{busy=false;apply.disabled=false;share.disabled=false;get('.smart-preview').inert=false}
 }
 document.body.append(box);box.showModal();update()
 const heading=get('h2')
 heading.tabIndex=-1;heading.focus({preventScroll:true})
 return box
}
