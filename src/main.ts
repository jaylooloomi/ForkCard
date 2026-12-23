import './style.css'
import './portrait.css'
import './settings.css'
import './card-copy.css'
import './card-qr.css'
import './preview.css'
import './rigid-flip.css'
import './contact-card.css'
import {contactRows,contactDemoLabel,contactIcons} from './contact-card'
import {rigidPose,turnDuration,turnEase} from './rigid-flip'
import {createLatestPreviewQueue, type PreviewRequest} from './preview-queue'
import {prepareCardFonts} from './card-fonts'
import {startColdWork,assertRenderedContext,isWebGLUnavailable} from './cold-start'
import {previewMessage,bootFailureMessage,bootRetryLabel,type PreviewPhase} from './preview-copy'
import type { Selections } from './settings-state'
import { initialSelection, installSettings } from './settings'
import {initialFinish,normalizeFinish,persistFinish,type TextFinish} from './text-finish'
import './text-finish.css'
import { cardQrTarget, cardDownloadUrl } from './export-route'
import { showcaseCopy } from './showcase-copy'
import './showcase-link.css'
import './github-repository.css'
import {githubRepositoryUrl,githubRepoLabels,githubMark} from './github-repository'
import { drawCardQr,PAPER_QR_PALETTE } from './card-qr'
import profileData from '../profile.json'
import { copy } from './locales/strings'
import { locales, isLocale, faceAfterSwipe, safeHttpsUrl, type Locale, type Profile, profileForLocale } from './config'
import { fallbackArt } from './fallback'
import { swipeAxis, swipeDistance, type SwipeAxis } from './card-orientation'
import { toggleLocaleMenu } from './menu-state'
import { languageOptions, flagMark, localeCheck } from './locale-picker-art'
import { loadAssets } from './assets/loader'
import type { PaperScene } from './scene'
declare const __GITHUB_OWNER__:string
declare const __GITHUB_REPOSITORY__:string
const p=profileData as Profile
const mount=document.getElementById('app')!
const root=document.documentElement
const query=new URLSearchParams(location.search)
if(query.get('view')==='download'||query.get('view')==='showcase'){
 void import('./download').then(({mountDownload})=>mountDownload(mount,p,location.href,{hostname:location.hostname,buildOwner:__GITHUB_OWNER__,localDemoOwner:'jaylooloomi'}))
}else{
let locale:Locale=isLocale(p.locale)?p.locale:'en'
try{const prev=localStorage.getItem('vibe-locale');if(prev&&isLocale(prev))locale=prev}catch{}
const routeLocale=query.get('l')||'';if(query.get('preview')==='1'&&isLocale(routeLocale))locale=routeLocale
let face:0|1=0, motions=!matchMedia('(prefers-reduced-motion: reduce)').matches
const portraitPhone=matchMedia('(max-width:600px) and (orientation:portrait)')
root.dataset.cardOrientation=portraitPhone.matches?'rotated':'normal'
const preferenceKey='forkcard:preferences:v1:'+location.pathname
let storage:Storage|undefined
try{storage=localStorage}catch{}
const finishKey='forkcard:finish:v1:'+location.pathname
let textFinish=initialFinish(p.textFinish,query,storage,finishKey)
root.dataset.textFinish=textFinish
let selected=initialSelection(p,query,storage,preferenceKey)
let applied={...selected}
let bootUnrevealed=true
root.dataset.boot='loading'
let cancelColdWork:(()=>void)|undefined
const localeChevron='<svg class="chevron" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 6.5 8 10.5 12 6.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
mount.innerHTML=`
  <div class="atmosphere" aria-hidden="true"></div>
  <header class="toolbar">
    <div class="brand"><a id="github-repository-link" target="_blank" rel="noopener noreferrer" hidden>${githubMark}<span class="repo-wordmark" aria-hidden="true">FORK·CARD</span></a><span id="brand-fallback" aria-label="ForkCard">FORK·CARD</span></div>
    <div class="locale-picker"><button id="locale-toggle" type="button" aria-expanded="false" aria-haspopup="listbox" aria-controls="locale-menu">${flagMark(locale)} <span class="locale-current">${languageOptions[locale].short}</span> ${localeChevron}</button>
      <div class="locale-menu" id="locale-menu" role="listbox" hidden></div></div>
  </header>
  <section class="stage">
    <div class="card-viewport"><div class="card-shell" aria-label="Business card">
      <div class="card" id="card"><div class="card-body" id="card-body">
        <div class="card-edge left" aria-hidden="true"></div><div class="card-edge right" aria-hidden="true"></div><div class="card-edge top" aria-hidden="true"></div><div class="card-edge bottom" aria-hidden="true"></div>
        <section class="face front" id="front" aria-label="Front">
          <div class="art" aria-hidden="true">${fallbackArt('front')}<canvas class="real-scene" id="front-canvas"></canvas></div>
          <div class="front-copy">
            <h1 id="name"></h1><p id="alternate"></p>
            <div class="foil-divider" aria-hidden="true"></div>
            <p id="title"></p><p id="company"></p>
            <div id="contact-card" class="contact-card" hidden></div>
          </div>
        </section>
        <section class="face back" id="back" aria-label="Back" aria-hidden="true" inert>
          <div class="art" aria-hidden="true">${fallbackArt('back')}<canvas class="real-scene" id="back-canvas"></canvas></div>
          <div class="back-copy"><h2 id="agents"></h2><div class="foil-divider" aria-hidden="true"></div><p id="tagline"></p><div id="expertise" class="expertise" aria-label="Professional focus" hidden></div></div>
          <a class="qr-link" id="qr-link"><canvas id="qr-code" width="208" height="208"></canvas><span id="qr-caption"></span></a>
          <p class="qr-missing" id="qr-missing" hidden></p>
          <div id="profile-links"></div>
        </section>
      </div></div>
    </div>
      <p id="fallback-label" class="preview-stage-status" role="status" aria-live="polite" data-state="loading" hidden><span class="preview-spinner" aria-hidden="true"></span><span id="preview-stage-message"></span><button id="boot-retry" type="button" hidden></button></p>
    </div>
    <nav class="flip-controls" aria-label="Flip card">
      <button class="arrow" id="prev" type="button" aria-label="Show front"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15.5 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <button class="dot selected" id="front-dot" type="button" aria-label="Front" aria-pressed="true"></button>
      <button class="dot" id="back-dot" type="button" aria-label="Back" aria-pressed="false"></button>
      <button class="arrow" id="next" type="button" aria-label="Show back"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8.5 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    </nav>
  </section>
  <footer><span class="edition" id="edition">PAPER STUDIO <span>·</span> AI AGENTS</span><div class="footer-actions"><a id="showcase-link" hidden></a><button id="motion" type="button"></button></div></footer>
`
const id=<T extends HTMLElement=HTMLElement>(value:string)=>document.getElementById(value) as T
const repositoryUrl=githubRepositoryUrl(location.href,__GITHUB_REPOSITORY__)
const repoLink=id<HTMLAnchorElement>('github-repository-link')
if(repositoryUrl){repoLink.href=repositoryUrl;repoLink.hidden=false;id('brand-fallback').hidden=true}
const card = id('card'), front=id('front'),back=id('back'),menu=id('locale-menu')
const scenes: PaperScene[]=[]
const settings=installSettings(mount.querySelector('.toolbar')!,mount,selected,p,preferenceKey,s=>{selected=s;requestPreview()},textFinish,setTextFinish,normalizeFinish(p.textFinish))
// Keep appearance beside the language button.
mount.querySelector('.toolbar')!.insertBefore(id('appearance-toggle'),mount.querySelector('.locale-picker'))
const nativeReduced=matchMedia('(prefers-reduced-motion: reduce)')
let previewPhase:PreviewPhase='loading',previewShown=true,loadingTimer:number|undefined
function syncPreviewText(){
 const label=id('fallback-label')
 label.dataset.state=previewPhase
 label.hidden=previewPhase==='three'||(previewPhase==='loading'&&!previewShown)
 id('preview-stage-message').textContent=bootUnrevealed&&previewPhase==='failed'?bootFailureMessage(locale):previewMessage(locale,previewPhase,scenes.length===2)
 const retry=id<HTMLButtonElement>('boot-retry')
 retry.textContent=bootRetryLabel(locale);retry.hidden=!(bootUnrevealed&&previewPhase==='failed')
 card.inert=bootUnrevealed
 for(const key of ['prev','next','front-dot','back-dot'])id<HTMLButtonElement>(key).disabled=bootUnrevealed
 card.setAttribute('aria-busy',String(previewPhase==='loading'))
}
function showPreviewPhase(phase:PreviewPhase){
 const wasLoading=previewPhase==='loading'
 previewPhase=phase;root.dataset.previewStatus=phase
 if(phase==='loading'){
   if(bootUnrevealed){root.dataset.boot='loading';previewShown=true}
   else if(!wasLoading)previewShown=false
   if(!previewShown&&loadingTimer===undefined)loadingTimer=window.setTimeout(()=>{
     loadingTimer=undefined;if(previewPhase==='loading'){previewShown=true;syncPreviewText()}
   },120)
 }else{
   if(loadingTimer!==undefined)window.clearTimeout(loadingTimer)
   loadingTimer=undefined;previewShown=false
 }
 settings.setRenderer(phase,scenes.length===2)
 syncPreviewText()
}
function setTextFinish(finish:TextFinish,reset:boolean){
 textFinish=finish;root.dataset.textFinish=finish;persistFinish(finish,reset,storage,finishKey);
 // Preserve explicit 3D preview params but update its independent print finish.
 const u=new URL(location.href);if(u.searchParams.get('preview')==='1'){u.searchParams.set('finish',finish);history.replaceState(history.state,'',u)}
 syncText()
}
const syncText=()=>{
  const t=copy[locale];root.lang=locale;settings.setLocale(locale)
  repoLink.setAttribute('aria-label',githubRepoLabels[locale]);repoLink.title=githubRepoLabels[locale]
  const info=profileForLocale(p,locale)
  id('name').textContent=info.name
  id('alternate').textContent=info.alternateName
  id('alternate').hidden=!id('alternate').textContent
  id('title').textContent=info.title
  id('company').textContent=info.company
  const contact=id('contact-card'),rows=contactRows(info,locale)
  contact.replaceChildren()
  contact.hidden=rows.length===0
  if(rows.length&&info.demoContact)contact.setAttribute('aria-description',contactDemoLabel(locale));else contact.removeAttribute('aria-description')
  for(const row of rows){
    const item=document.createElement('div');item.className='contact-row';item.setAttribute('aria-label',row.label+': '+row.value)
    const ns='http://www.w3.org/2000/svg',icon=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path')
    icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');icon.setAttribute('focusable','false')
    path.setAttribute('d',contactIcons[row.id]);path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.65');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round')
    icon.append(path)
    const value=document.createElement('span');value.className='contact-value';value.textContent=row.value
    item.append(icon,value);contact.append(item)
  }

  id('agents').textContent=info.headline||t.profile
  id('tagline').textContent=info.tagline||''
  id('tagline').hidden=!info.tagline
  const expertise=id('expertise')
  expertise.replaceChildren()
  for(const area of (info.expertise||[]).filter(value=>typeof value==='string'&&value.trim()).slice(0,3)){
    const text=document.createElement('p');text.textContent=area;expertise.appendChild(text)
  }
  expertise.hidden=!expertise.childElementCount
  for(const key of ['name','alternate','title','company','agents','tagline'])id(key).dataset.long=String((id(key).textContent?.length||0)>(key==='name'?16:key==='alternate'?12:key==='title'?12:key==='company'?16:key==='agents'?20:45))
  syncQr()
  id('qr-caption').textContent=t.qr
  id('qr-link').setAttribute('aria-label',t.visit)
  id('qr-missing').textContent=t.noQr
  card.setAttribute('aria-label',portraitPhone.matches?t.swipeRotated:t.swipe)
  syncPreviewText()
  id('motion').textContent=motions?t.motion:t.resume
  id('motion').setAttribute('aria-pressed',String(!motions))
  id('front-dot').setAttribute('aria-label',t.front)
  id('back-dot').setAttribute('aria-label',t.back)
  id('prev').setAttribute('aria-label',t.front)
  id('next').setAttribute('aria-label',t.back)
  front.setAttribute('aria-label',t.front)
  back.setAttribute('aria-label',t.back)
  id('locale-toggle').setAttribute('aria-label',t.settings+': '+languageOptions[locale].name)
  id('locale-toggle').innerHTML=flagMark(locale)+' <span class="locale-current">'+languageOptions[locale].short+'</span> '+localeChevron
  menu.setAttribute('aria-label',t.settings)
  for(const el of menu.querySelectorAll<HTMLButtonElement>('button')){const checked=el.dataset.locale===locale;el.setAttribute('aria-selected',String(checked));el.tabIndex=checked?0:-1}
  document.title=info.name+' · '+info.title+' | ForkCard'
}
for(const l of locales){
  const b=document.createElement('button');b.type='button';b.dataset.locale=l;b.lang=l;b.setAttribute('role','option');b.setAttribute('aria-selected',String(l===locale));b.tabIndex=l===locale?0:-1
  b.innerHTML=flagMark(l)+'<span class="locale-option-name">'+languageOptions[l].name+'</span>'+localeCheck
  b.addEventListener('click',()=>{locale=l;try{localStorage.setItem('vibe-locale',locale)}catch{};syncText();closeMenu();id('locale-toggle').focus()})
  menu.appendChild(b)
}
function closeMenu(){menu.hidden=true;id('locale-toggle').setAttribute('aria-expanded','false')}
function focusLanguageOption(option:HTMLButtonElement|undefined){
 if(!option)return
 for(const el of menu.querySelectorAll<HTMLButtonElement>('button'))el.tabIndex=el===option?0:-1
 option.focus({preventScroll:true})
 const a=option.getBoundingClientRect(),b=menu.getBoundingClientRect()
 if(a.top<b.top)menu.scrollTop+=a.top-b.top
 else if(a.bottom>b.bottom)menu.scrollTop+=a.bottom-b.bottom
}
function openLanguagePicker(){
 toggleLocaleMenu(menu,id('locale-toggle'),()=>settings.close(false))
 if(!menu.hidden)focusLanguageOption(menu.querySelector<HTMLButtonElement>('[aria-selected=true]')||undefined)
}
id('locale-toggle').addEventListener('click',openLanguagePicker)
id('locale-toggle').addEventListener('keydown',event=>{
 if(event.key!=='ArrowDown'&&event.key!=='ArrowUp')return
 event.preventDefault()
 if(menu.hidden)openLanguagePicker()
 else focusLanguageOption(menu.querySelector<HTMLButtonElement>('[aria-selected=true]')||undefined)
})
menu.addEventListener('keydown',event=>{
 const options=[...menu.querySelectorAll<HTMLButtonElement>('button')],at=options.indexOf(event.target as HTMLButtonElement)
 if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeMenu();id('locale-toggle').focus();return}
 if(at<0)return
 let next=at
 if(event.key==='ArrowDown')next=(at+1)%options.length
 else if(event.key==='ArrowUp')next=(at+options.length-1)%options.length
 else if(event.key==='Home')next=0
 else if(event.key==='End')next=options.length-1
 else return // Native button Enter/Space invokes the selection click.
 event.preventDefault();event.stopPropagation();focusLanguageOption(options[next])
})
document.addEventListener('click',e=>{if(!(e.target as Element).closest('.locale-picker'))closeMenu()})
const anchor=id<HTMLAnchorElement>('qr-link')
let previousQr:string|null|undefined
let previousQrPigments=''
function syncQr(){
 const showcase=id<HTMLAnchorElement>('showcase-link')
 showcase.textContent=showcaseCopy[locale].title
 const exportHref=cardDownloadUrl(location.href,applied,p,locale,textFinish)
 if(exportHref){const target=new URL(exportHref);target.searchParams.set('view','showcase');showcase.href=target.href;showcase.hidden=false}
 else showcase.hidden=true
 const qr=cardQrTarget(location.href,applied,p,locale,textFinish)
 const palette=root.dataset.renderer==='three'?(scenes[0]?.palette||PAPER_QR_PALETTE):PAPER_QR_PALETTE
 const pigments=palette.ink+palette.background
 if(qr===previousQr&&pigments===previousQrPigments)return
 previousQr=qr;previousQrPigments=pigments
 if(qr){
  try{
   drawCardQr(id<HTMLCanvasElement>('qr-code'),qr,480,palette)
   anchor.href=qr;anchor.target='_blank';anchor.rel='noopener noreferrer';anchor.hidden=false;id('qr-missing').hidden=true
  }catch{anchor.hidden=true;id('qr-missing').hidden=false}
 }else{anchor.hidden=true;id('qr-missing').hidden=false}
}
for(const link of p.links||[]){
  const url=safeHttpsUrl(link.url)
  if(url&&link.label){
    const a=document.createElement('a');a.href=url;a.textContent=link.label;a.target='_blank';a.rel='noopener noreferrer';id('profile-links').appendChild(a)
  }
}
function commitFace(which:0|1) {
  face=which;card.dataset.face=String(face);card.style.setProperty('--flip-angle',face===0?'0deg':'180deg');front.inert=face!==0;back.inert=face!==1
  front.setAttribute('aria-hidden',String(face!==0));back.setAttribute('aria-hidden',String(face!==1))
  for(const [i,key] of ['front-dot','back-dot'].entries()){id(key).classList.toggle('selected',i===face);id(key).setAttribute('aria-pressed',String(i===face))}
  for(const [i,scene] of scenes.entries())scene.setActive(i===face)
}
let turning:{from:0|1,to:0|1,dir:1|-1,p:number}|null=null
let finishing=false, animationVersion=0, finishingCommit=false
function beginTurn(which:0|1){
  if(turning||which===face)return false
  const from=face,dir=which===1?1:-1
  turning={from,to:which,dir,p:0}
  card.dataset.turning='true'
  // Make both live surfaces available; the rigid slab's backface culling
  // chooses which is visible. No stale bitmap of text, QR, or 3D scene.
  front.inert=true;back.inert=true
  scenes[which]?.setActive(true)
  drawTurn(0)
  return true
}
function drawTurn(p:number){
  if(!turning)return
  turning.p=Math.max(0,Math.min(1,p))
  const pose=rigidPose(turning.from,turning.p)
  card.style.setProperty('--flip-angle',pose.angle+'deg')
}
function completeTurn(commit:boolean){
  if(!turning)return
  const current=turning
  animationVersion++;turning=null;finishing=false
  delete card.dataset.turning
  commitFace(commit?current.to:current.from)
}
function animateTurn(commit:boolean) {
  if(!turning)return
  finishing=true;finishingCommit=commit
  if(!motions){completeTurn(commit);return}
  const current=turning,begin=current.p,end=commit?1:0,duration=turnDuration(end-begin),start=performance.now(),version=++animationVersion
  const frame=(time:number)=>{
    if(turning!==current||version!==animationVersion)return
    const t=Math.min(1,(time-start)/duration)
    drawTurn(begin+(end-begin)*turnEase(t))
    if(t<1&&turning)requestAnimationFrame(frame);else completeTurn(commit)
  }
  requestAnimationFrame(frame)
}
function changeFace(which:0|1) {
  if(bootUnrevealed)return
  dragStart=null
  if(!motions){if(turning)completeTurn(which===turning.to);else if(which!==face)commitFace(which);return}
  if(turning){animateTurn(which===turning.to);return}
  if(beginTurn(which))animateTurn(true)
}
commitFace(0)
id('prev').addEventListener('click',()=>changeFace(0))
id('next').addEventListener('click',()=>changeFace(1))
id('front-dot').addEventListener('click',()=>changeFace(0))
id('back-dot').addEventListener('click',()=>changeFace(1))
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){closeMenu();return}
  if(settings.isOpen()||!menu.hidden||e.target instanceof HTMLInputElement||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.key==='ArrowRight'){e.preventDefault();changeFace(1)}
  if(e.key==='ArrowLeft'){e.preventDefault();changeFace(0)}
})
let dragStart:{id:number,x:number,y:number,rotated:boolean,axis:SwipeAxis|null}|null=null
card.addEventListener('pointerdown',e=>{
  if(bootUnrevealed||e.button!==0||finishing||dragStart||(e.target as Element).closest('a,button'))return
  dragStart={id:e.pointerId,x:e.clientX,y:e.clientY,rotated:portraitPhone.matches,axis:null}
  card.setPointerCapture(e.pointerId)
})
card.addEventListener('pointermove',e=>{
  if(!dragStart||dragStart.id!==e.pointerId||finishing||!motions)return
  const dx=e.clientX-dragStart.x,dy=e.clientY-dragStart.y
  dragStart.axis??=swipeAxis(dx,dy,dragStart.rotated)
  if(!dragStart.axis)return
  const distance=swipeDistance(dx,dy,dragStart.axis)
  if(!turning){const to=distance<0?1:0;if(to!==face)beginTurn(to)}
  if(turning)drawTurn((-distance*turning.dir)/Math.max(80,(dragStart.axis==='x'&&dragStart.rotated?card.clientHeight:card.clientWidth)*.70))
})
card.addEventListener('pointerup',e=>{
  if(!dragStart||dragStart.id!==e.pointerId)return
  const d=dragStart;dragStart=null
  const dx=e.clientX-d.x,dy=e.clientY-d.y,axis=d.axis??swipeAxis(dx,dy,d.rotated)
  const distance=axis?swipeDistance(dx,dy,axis):0
  if(turning){animateTurn(turning.p>.22||(-distance*turning.dir)>52);return}
  if(axis)changeFace(faceAfterSwipe(0,distance,face))
})
const cancelDrag=()=>{if(!dragStart)return;dragStart=null;if(turning&&!finishing)animateTurn(false)}
card.addEventListener('pointercancel',cancelDrag)
card.addEventListener('lostpointercapture',cancelDrag)
window.addEventListener('resize',()=>{if(dragStart||turning){dragStart=null;completeTurn(false)}})
portraitPhone.addEventListener('change',()=>{
  // Never retain a captured turn or a gesture from the wrong orientation.
  dragStart=null
  if(turning)completeTurn(false)
  root.dataset.cardOrientation=portraitPhone.matches?'rotated':'normal'
  syncText()
})
function setMotion(v:boolean){if(!v&&turning)completeTurn(finishing?finishingCommit:turning.p>.22);motions=v;root.dataset.motion=motions?'on':'off';for(const s of scenes)s.setMotion(motions);syncText()}
id('motion').addEventListener('click',()=>setMotion(!motions))
nativeReduced.addEventListener('change',()=>setMotion(!nativeReduced.matches))
setMotion(motions)
// A selection is a transaction: no active canvas or theme palette changes
// while chunks download. Both candidate faces must render the requested IDs.
type LoadedAssets=Awaited<ReturnType<typeof loadAssets>>
type PreviewCandidate={canvases:HTMLCanvasElement[];scenes:PaperScene[];assets:LoadedAssets}
function releaseCanvas(canvas:HTMLCanvasElement){
 // Explicitly lose only retired contexts, avoiding a browser context-limit
 // eviction during repeated appearance changes. Never touch active canvases.
 try{canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()}catch{}
 canvas.remove()
}
function retirePreview(candidate:Pick<PreviewCandidate,'canvases'|'scenes'>){
 for(const s of candidate.scenes){try{s.dispose()}catch(error){console.warn('Failed to dispose retired preview.',error)}}
 for(const c of candidate.canvases)releaseCanvas(c)
}
async function preparePreview(job:PreviewRequest<Selections>,isCurrent:()=>boolean):Promise<PreviewCandidate|null>{
 const requested=job.selection
 const [assets,sceneModule]=await Promise.all([loadAssets(requested),import('./scene')])
 if(bootUnrevealed){
   // Locale can change during loading. Wait for the latest actual glyph set.
   let fontLocale:Locale
   do{fontLocale=locale;await prepareCardFonts(p,fontLocale);if(!isCurrent())return null}while(fontLocale!==locale)
 }
 if(!isCurrent())return null
 // loadAssets may return a safe fallback module after a failed dynamic import.
 // That fallback must never masquerade as a successfully selected asset.
 if(assets.materialId!==requested.material||assets.themeId!==requested.theme||assets.effectId!==requested.effect)
   throw Error('The requested appearance could not be loaded')
 const next:PreviewCandidate={assets,canvases:[],scenes:[]}
 try{
   for(const side of ['front','back'] as const){
     if(!isCurrent()){retirePreview(next);return null}
     const canvas=document.createElement('canvas')
     canvas.className='real-scene preview-candidate';canvas.setAttribute('aria-hidden','true')
     id(side).querySelector('.art')!.append(canvas);next.canvases.push(canvas)
     const scene=sceneModule.createPaperScene(canvas,side,assets);next.scenes.push(scene)
     scene.setMotion(motions)
     if(bootUnrevealed){
       // setActive(true) synchronously updates and renders this live face.
       scene.setActive(true);assertRenderedContext(canvas,true)
     }
     scene.setActive(false)
     if((assets.material&&!scene.renderedMaterial)||(assets.theme&&!scene.renderedTheme)||(assets.effect&&!scene.renderedEffect))
       throw Error('Selected asset failed to render')
   }
   return next
 }catch(error){retirePreview(next);throw error}
}
function boot3d(candidate:PreviewCandidate,job:PreviewRequest<Selections>){
 // If a turn is actually finishing, honor its intended direction. Otherwise
 // keep the current committed face; changing style is not a card-flip input.
 if(turning)completeTurn(finishing?finishingCommit:turning.p>.22)
 const {assets}=candidate
 // Render/activate candidates before touching the current renderer. A GPU
 // error here is handled as a failed transaction with previous art intact.
 for(const [i,s] of candidate.scenes.entries()){s.setMotion(motions);s.setActive(i===face)}
 if(bootUnrevealed)for(const canvas of candidate.canvases)assertRenderedContext(canvas)
 const oldCanvases=[id<HTMLCanvasElement>('front-canvas'),id<HTMLCanvasElement>('back-canvas')]
 const oldScenes=scenes.splice(0,scenes.length,...candidate.scenes)
 const palette=scenes[0].palette
 if(assets.material)root.dataset.customMaterial='true';else delete root.dataset.customMaterial
 for(const key of ['--asset-ink','--asset-accent','--asset-background'])root.style.removeProperty(key)
 if(palette){root.style.setProperty('--asset-ink',palette.ink);root.style.setProperty('--asset-accent',palette.accent);root.style.setProperty('--asset-background',palette.background)}
 root.dataset.material=assets.materialId;root.dataset.theme=assets.themeId;root.dataset.effect=assets.effectId
 id('edition').textContent=[assets.materialTitle,assets.themeTitle,assets.effectId==='none'?'':assets.effectTitle].filter(Boolean).join(' · ')
 // The selected IDs, both canvases, and the palette switch in one JS turn.
 oldCanvases.forEach(canvas=>canvas.removeAttribute('id'))
 for(const [i,canvas] of candidate.canvases.entries()){
   canvas.id=i===0?'front-canvas':'back-canvas';canvas.classList.remove('preview-candidate')
 }
 root.dataset.renderer='three'
 // No default flash: only now is the previous rendered pair discarded.
 // On initial load the old canvases are just unused placeholders.
 for(const s of oldScenes){try{s.dispose()}catch(error){console.warn('Failed to dispose previous scene.',error)}}
 oldCanvases.forEach((canvas,i)=>{if(oldScenes[i])releaseCanvas(canvas);else canvas.remove()})

 applied={...job.selection};settings.commit(applied)
 bootUnrevealed=false;root.dataset.boot='ready'
 showPreviewPhase('three');syncText()
}
const previewQueue=createLatestPreviewQueue<Selections,PreviewCandidate>({
 loading:job=>{
   root.dataset.requestedMaterial=job.selection.material
   root.dataset.requestedTheme=job.selection.theme
   root.dataset.requestedEffect=job.selection.effect
   showPreviewPhase('loading')
 },
 prepare:(job,current)=>{
   if(!bootUnrevealed)return preparePreview(job,current)
   const cold=startColdWork(onTime=>preparePreview(job,()=>current()&&onTime()),retirePreview)
   cancelColdWork=cold.cancel
   return cold.promise.finally(()=>{if(cancelColdWork===cold.cancel)cancelColdWork=undefined})
 },
 commit:boot3d,
 discard:retirePreview,
 failed:error=>{
   if(scenes.length===2){
     // Keep actual renderer IDs, palette and both live scenes exactly as-is.
     // The requested selection remains in the picker, but neither QR nor
     // saved settings change until a successful render.
     showPreviewPhase('failed')
   }else if(bootUnrevealed&&!isWebGLUnavailable(error)){
     root.dataset.boot='failed'
     showPreviewPhase('failed')
   }else{
     bootUnrevealed=false;root.dataset.boot='ready'
     root.dataset.renderer='fallback'
     delete root.dataset.customMaterial
     delete root.dataset.material;delete root.dataset.theme;delete root.dataset.effect
     id('edition').textContent='PAPER PREVIEW'
     showPreviewPhase('fallback')
   }
   console.info('ForkCard appearance unavailable.',error);syncText()
 }
})
function requestPreview(){cancelColdWork?.();previewQueue.request(selected)}
id('boot-retry').addEventListener('click',requestPreview)

requestPreview()
window.addEventListener('pagehide',e=>{if(!(e as PageTransitionEvent).persisted){previewQueue.close();cancelColdWork?.();if(loadingTimer!==undefined)window.clearTimeout(loadingTimer);for(const s of scenes)s.dispose()}})

}
