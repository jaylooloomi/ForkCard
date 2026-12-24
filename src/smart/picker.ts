import './picker.css'
import atlas from '../assets/showcase/looks.webp'
import {locales,type Locale,type Profile} from '../config'
import {siteCopy} from '../site-copy'
import {editorCopy} from '../editor-copy'
import {names,labels} from './labels'
import {withEdits,wordsOn,type Edits} from '../card-edits'
import {languageNames,icons} from '../site/shell'
import {workName} from '../work-names'
import {cardPageUrl,cardQrTarget} from '../export-route'
import {prepareCardFonts} from '../card-fonts'
import {captureArt,compose,type Look} from '../download'
import {TEXT_FINISHES,finishLabels} from '../text-finish'
import {catalogue,change,draftFor,fields,rank,related,sourceFor,strengthFor,type Mode,type Proposal,type Draft} from './match'
import {available,generate,promptFor,readReply} from './assistant'
import {connect,ask} from './ollama'

export type MatchState={look:Look;locale:Locale;edits:Edits|null;base:Profile;href:string}
type Confirm=(next:MatchState,undo?:boolean)=>Promise<void>
const blank=()=>({ideas:[],draft:{}} as Proposal)
export function openPicker(now:MatchState,three:boolean,confirm:Confirm,previous?:MatchState){
 const lang=now.locale,t=labels(lang),ui=siteCopy[lang],editor=editorCopy[lang]
 const profile=withEdits(now.base,now.edits)
 const box=document.createElement('dialog')
 box.className='smart';box.setAttribute('aria-labelledby','smart-name')
 box.innerHTML='<header><h2 id="smart-name">'+icons.match+names[lang]+'</h2><button data-close aria-label="'+t.cancel+'">×</button></header>'+
  '<div class="smart-body"><section class="smart-input">'+
  '<div class="smart-tabs"><button data-form aria-pressed="true">'+t.local+'</button><button data-ai aria-pressed="false">'+t.ai+'</button></div>'+
  '<label><span class="sr-only">'+names[lang]+'</span><select id="smart-mode"><option value="both">'+t.both+'</option><option value="style">'+t.style+'</option><option value="copy">'+t.copy+'</option></select></label>'+
  '<label class="smart-brief">'+t.brief+'<textarea id="smart-brief" maxlength="480" rows="3" placeholder="'+t.hint+'"></textarea></label>'+
  '<label class="smart-check"><input type="checkbox" id="smart-source" checked>'+t.source+'</label>'+
  '<div class="smart-options"><label>'+t.target+'<select id="smart-lang"></select></label>'+
  '<label data-art>'+t.max+' <output></output><input type="range" min="0" max="100" id="smart-limit" value="50"></label></div>'+
  '<div data-art class="smart-locks">'+(['theme','material'] as const).map(k=>'<label class="smart-check"><input type="checkbox" id="keep-'+k+'">'+
  '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>'+ui[k]+'</label>').join('')+'</div>'+
  '<div class="smart-assistant" hidden><button data-run hidden>'+t.run+'</button>'+
  '<button data-connect>'+t.connect+'</button><div class="smart-buttons" data-models hidden><select aria-label="Ollama"></select><button data-ask>'+t.ask+'</button></div>'+
  '<details><summary>'+t.other+'</summary><p>'+t.help+'</p><textarea readonly rows="3" data-prompt aria-label="'+t.prompt+'"></textarea>'+
  '<button data-copy>'+t.prompt+'</button>'+
  '<textarea rows="4" maxlength="4000" data-response aria-label="'+t.paste+'" placeholder="'+t.paste+'"></textarea><button data-read>'+t.read+'</button></details></div>'+
  '<details class="smart-edits"><summary>'+t.review+'</summary><div data-fields></div></details>'+
  '</section><section class="smart-preview">'+
  '<div class="smart-figure"><div data-print></div><span data-paper>'+t.approx+'</span></div>'+
  '<div class="smart-meta"><button data-flip>'+ui.seeBack+'</button><button data-link>'+t.link+'</button></div>'+
  '<div data-art class="smart-results"></div><h3></h3><p data-spec></p><p data-why></p>'+
  '</section></div><footer><div role="status" aria-live="polite"></div><button data-undo>'+t.undo+'</button><button data-review>'+t.read+'</button><button data-apply class="btn solid">'+t.apply+'</button></footer>'
 document.body.append(box)
 const get=<T extends HTMLElement=HTMLElement>(s:string)=>box.querySelector<T>(s)!
 const input=(s:string)=>get<HTMLInputElement>(s)
 const brief=get<HTMLTextAreaElement>('#smart-brief'),limit=input('#smart-limit'),source=input('#smart-source')
 const language=get<HTMLSelectElement>('#smart-lang'),modes=get<HTMLSelectElement>('#smart-mode')
 const reply=get<HTMLTextAreaElement>('[data-response]'),prompt=get<HTMLTextAreaElement>('[data-prompt]')
 const results=get('.smart-results'),edits=get<HTMLDetailsElement>('.smart-edits')
 const status=get('[role=status]'),undo=get<HTMLButtonElement>('[data-undo]'),apply=get<HTMLButtonElement>('[data-apply]')
 const model=get<HTMLSelectElement>('[data-models] select')
 const mobile=matchMedia('(max-width:760px)')
 function review(on:boolean){
  box.classList.toggle('reviewing',on);get('[data-review]').textContent=on?t.edit:t.read
  get('.smart-body').scrollTop=0
 }
 get('[data-review]').onclick=()=>review(!box.classList.contains('reviewing'))
 const check=(s:string)=>input(s).checked
 for(const l of locales)language.add(new Option(languageNames[l],l,false,l===lang))
 undo.hidden=!previous
 let choice=blank(),index=0,back=false,manual=false,busy=false,automated=false
 let engine:AbortController|undefined,revision=0,drawTimer=0,delay=0
 const picture=new Image();picture.src=atlas
 const mode=()=>modes.value as Mode,target=()=>mode()==='style'?lang:language.value as Locale
 const current=()=>source.checked?sourceFor(profile,lang):{}
 const design=()=>catalogue[(choice.ideas[index]?.id??1)-1]
 const hasArt=()=>mode()!=='copy'
 const chosen=():Look=>{
  if(!hasArt())return now.look
  const look=design().look,selection={...look.selection}
  if(check('#keep-theme'))selection.theme=now.look.selection.theme
  if(check('#keep-material'))selection.material=now.look.selection.material
  return {selection,finish:look.finish,strength:Math.min(look.strength,Number(limit.value))}
 }
 const url=()=>{
  const look=chosen()
  return cardPageUrl(now.href,look.selection,target(),look.finish,look.strength)
 }
 const edited=()=>{
  const patch:Draft={}
  if(mode()!=='style')for(const key of fields){
   if(check('#accept-'+key))patch[key]=input('#suggest-'+key).value.trim()
  }
  return Object.keys(patch).length||chosen().selection.theme!==now.look.selection.theme?
   change(now.base,now.edits,now.look.selection.theme,target(),patch):now.edits
 }
 const note=()=>{status.textContent=profile.demoContact?t.notice:t.privacy}
 const notice=(message:string)=>{status.textContent=message}
 const present=()=>{
  const patch=choice.draft,original=wordsOn(profile,target())
  const rows=get('[data-fields]');rows.replaceChildren()
  for(const key of fields){
   const row=document.createElement('div'),label=document.createElement('label'),accept=document.createElement('input')
   accept.type='checkbox';accept.id='accept-'+key
   const field=document.createElement('input')
   field.id='suggest-'+key;field.maxLength=120;field.type='text';field.setAttribute('aria-label',editor.fields[key])
   field.value=patch[key]??original[key]
   accept.checked=(automated||mode()==='copy')&&field.value!==original[key]
   label.append(accept,editor.fields[key])
   const before=document.createElement('small');before.textContent=original[key]||'—'
   field.addEventListener('input',()=>{accept.checked=true})
   row.append(label,before,field);rows.append(row)
  }
  edits.hidden=mode()==='style';language.disabled=edits.hidden
  edits.open=mode()==='copy'||(automated&&!edits.hidden)
  for(const e of box.querySelectorAll<HTMLElement>('[data-art]'))e.hidden=!hasArt()
  results.replaceChildren()
  if(hasArt())choice.ideas.forEach(({id},i)=>{
   const item=catalogue[id-1],button=document.createElement('button')
   const art=document.createElement('span'),name=document.createElement('span')
   art.style.backgroundImage='url("'+atlas+'")'
   art.style.backgroundPosition=((id-1)%12)*100/11+'% '+Math.floor((id-1)/12)*100/5+'%'
   name.textContent=workName('themes',item.theme,lang).plain
   if(choice.ideas.some(other=>other.id!==id&&catalogue[other.id-1].theme===item.theme)){
    name.textContent+=' · '+workName('materials',item.look.selection.material,lang).plain
   }
   button.append(art,name);button.title=name.textContent
   button.onclick=()=>{index=i;update()}
   results.append(button)
  })
  update()
 }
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
  const pos=hasArt()?design().id-1:catalogue.findIndex(x=>x.theme===look.selection.theme)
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
  get('output').textContent=limit.value+'%'
  const title=(axis:'themes'|'materials'|'effects',id:string)=>workName(axis,id,lang).plain
  get('h3').textContent=title('themes',look.selection.theme)
  const effect=look.selection.effect==='none'?null:title('effects',look.selection.effect)+' '+look.strength+'%'
  get('[data-spec]').textContent=[title('materials',look.selection.material),effect,finishLabels(lang).options[TEXT_FINISHES.indexOf(look.finish)]].filter(Boolean).join(' · ')
  get('[data-why]').textContent=hasArt()?choice.ideas[index].reason:''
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
 function preparePrompt(){
  const preferred=rank(brief.value,current(),now.look.selection.theme).map(c=>c.id)
  const ids=[...new Set([...preferred,...catalogue.map(c=>c.id)])]
  prompt.value=promptFor(mode(),brief.value,current(),target(),Number(limit.value),ids)
 }
 function suggest(){
  clearTimeout(delay);delay=0
  engine?.abort();automated=false;index=0;note()
  const candidates=rank(brief.value,current(),now.look.selection.theme)
  if(!manual)limit.value=String(strengthFor(brief.value))
  choice={ideas:candidates.map(({id},i)=>({id,reason:[t.reason1,t.reason2,t.reason3][i]})),
   draft:draftFor(source.checked?sourceFor(profile,target()):{},target(),brief.value)}
  preparePrompt();present()
 }
 function assistant(on:boolean){
  if(delay)suggest()
  box.classList.toggle('using-ai',on)
  get('.smart-assistant').hidden=!on
  get('[data-ai]').setAttribute('aria-pressed',String(on))
  get('[data-form]').setAttribute('aria-pressed',String(!on))
  if(on){
   preparePrompt()
   get('[data-run]').hidden=true
   void available(lang,target()).then(ok=>get('[data-run]').hidden=!ok)
  }
 }
 function read(proposal:Proposal|null){
  if(!proposal){notice(t.bad);return}
  clearTimeout(delay);delay=0;automated=true;choice=proposal;index=0;assistant(false);present()
  notice(mode()==='style'?t.privacy:t.approve)
  get('.smart-input').scrollTop=0
  if(mobile.matches)review(mode()==='style')
  if(mode()!=='style')edits.scrollIntoView({block:'start'})
 }
 async function copy(text:string,button:HTMLElement){
  try{
   await navigator.clipboard.writeText(text)
   const title=button.textContent;button.textContent=editor.copied
   window.setTimeout(()=>button.textContent=title,1600)
  }catch{
   const area=document.createElement('textarea');area.value=text;area.readOnly=true
   area.onblur=()=>area.remove();button.after(area);area.select()
  }
 }
 async function commit(restore:boolean){
  if(busy)return
  if(delay)suggest()
  clearTimeout(drawTimer)
  const next=restore?previous:{...now,locale:target(),edits:edited(),look:chosen(),href:url()}
  if(!next)return
  busy=true;engine?.abort();notice(t.wait);get('.smart-body').inert=true;apply.disabled=undo.disabled=true
  try{await confirm(next,restore);box.close()}
  catch{notice(t.failed)}
  finally{busy=false;get('.smart-body').inert=false;apply.disabled=undo.disabled=false}
 }
 get('[data-close]').onclick=()=>{if(!busy)box.close()}
 box.oncancel=e=>{if(busy)e.preventDefault()}
 box.onclose=()=>{clearTimeout(drawTimer);clearTimeout(delay);engine?.abort();box.remove()}
 get('[data-form]').onclick=()=>{assistant(false);suggest()}
 get('[data-ai]').onclick=()=>assistant(true)
 get('[data-link]').onclick=()=>void copy(url(),get('[data-link]'))
 get('[data-copy]').onclick=()=>void copy(prompt.value,get('[data-copy]'))
 get('[data-read]').onclick=()=>read(readReply(reply.value,mode()))
 get('[data-connect]').onclick=async()=>{
  const button=get<HTMLButtonElement>('[data-connect]')
  button.disabled=true;notice(t.wait)
  try{
   const list=await connect(AbortSignal.timeout(10000))
   if(!list.length)throw Error()
   for(const name of list)model.add(new Option(name,name))
   button.hidden=true;get('[data-models]').hidden=false;note()
  }catch{notice(t.offline)}finally{button.disabled=false}
 }
 async function runModel(local:boolean){
  if(delay)suggest()
  engine?.abort()
  const run=engine=new AbortController()
  const timer=window.setTimeout(()=>run.abort(),180000)
  const button=get<HTMLButtonElement>(local?'[data-ask]':'[data-run]')
  button.disabled=true;apply.disabled=true;get('.smart-input').inert=true
  notice(t.wait)
  try{
   const top=rank(brief.value,current(),now.look.selection.theme)[0]
   const result=local?await ask(model.value,{mode:mode(),brief:brief.value,source:current(),language:target(),limit:Number(limit.value),ids:related(top.id).slice(0,9)},run.signal)
    :readReply(await generate(prompt.value,lang,target(),run.signal),mode())
   if(!run.signal.aborted)read(result)
  }catch{if(run===engine&&box.open)notice(t.failed)}
  finally{clearTimeout(timer);button.disabled=false;if(run===engine){apply.disabled=false;get('.smart-input').inert=false}}
 }
 get('[data-run]').onclick=()=>void runModel(false)
 get('[data-ask]').onclick=()=>void runModel(true)
 brief.oninput=()=>{clearTimeout(delay);delay=window.setTimeout(suggest,220)}
 modes.onchange=source.onchange=()=>{suggest();assistant(!get('.smart-assistant').hidden)}
 language.onchange=()=>{suggest();assistant(!get('.smart-assistant').hidden)}
 limit.oninput=()=>{manual=true;preparePrompt();update()}
 for(const id of ['theme','material'])input('#keep-'+id).onchange=update
 edits.oninput=update
 get('[data-flip]').onclick=()=>{back=!back;update()}
 undo.onclick=()=>void commit(true);apply.onclick=()=>void commit(false)
 box.showModal();suggest()
}
