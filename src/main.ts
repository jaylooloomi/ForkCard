import './style.css'
import './portrait.css'
import './settings.css'
import './card-copy.css'
import './card-qr.css'
import { initialSelection, installSettings } from './settings'
import { cardQrTarget } from './export-route'
import { drawCardQr } from './card-qr'
import profileData from '../profile.json'
import { copy } from './locales/strings'
import { locales, isLocale, faceAfterSwipe, safeHttpsUrl, type Locale, type Profile, profileForLocale } from './config'
import { fallbackArt } from './fallback'
import { loadAssets } from './assets/loader'
import type { PaperScene } from './scene'
import type { PageCurl } from './page-curl'
declare const __GITHUB_OWNER__:string
const p=profileData as Profile
const mount=document.getElementById('app')!
const root=document.documentElement
const query=new URLSearchParams(location.search)
if(query.get('view')==='download'){
 void import('./download').then(({mountDownload})=>mountDownload(mount,p,location.href,{hostname:location.hostname,buildOwner:__GITHUB_OWNER__,localDemoOwner:'jaylooloomi'}))
}else{
let locale:Locale=isLocale(p.locale)?p.locale:'en'
try{const prev=localStorage.getItem('vibe-locale');if(prev&&isLocale(prev))locale=prev}catch{}
const routeLocale=query.get('l')||'';if(query.get('preview')==='1'&&isLocale(routeLocale))locale=routeLocale
let face:0|1=0, motions=!matchMedia('(prefers-reduced-motion: reduce)').matches
const preferenceKey='forkcard:preferences:v1:'+location.pathname
let storage:Storage|undefined
try{storage=localStorage}catch{}
let selected=initialSelection(p,query,storage,preferenceKey)
mount.innerHTML=`
  <div class="atmosphere" aria-hidden="true"></div>
  <header class="toolbar">
    <div class="brand" aria-label="ForkCard">FORK<span>·</span>CARD</div>
    <div class="locale-picker"><button id="locale-toggle" type="button" aria-expanded="false" aria-controls="locale-menu">中 / EN <span class="chevron">⌄</span></button>
      <div class="locale-menu" id="locale-menu" hidden></div></div>
  </header>
  <section class="stage">
    <div class="card-shell" aria-label="Business card">
      <div class="card" id="card">
        <section class="face front" id="front" aria-label="Front">
          <div class="art" aria-hidden="true">${fallbackArt('front')}<canvas class="real-scene" id="front-canvas"></canvas></div>
          <div class="front-copy">
            <h1 id="name"></h1><p id="alternate"></p>
            <div class="foil-divider" aria-hidden="true"></div>
            <p id="title"></p><p id="company"></p>
          </div>
        </section>
        <section class="face back" id="back" aria-label="Back" aria-hidden="true" inert>
          <div class="art" aria-hidden="true">${fallbackArt('back')}<canvas class="real-scene" id="back-canvas"></canvas></div>
          <div class="back-copy"><h2 id="agents"></h2><div class="foil-divider" aria-hidden="true"></div><p id="tagline"></p><div id="expertise" class="expertise" aria-label="Professional focus" hidden></div></div>
          <a class="qr-link" id="qr-link"><canvas id="qr-code" width="208" height="208"></canvas><span id="qr-caption"></span></a>
          <p class="qr-missing" id="qr-missing" hidden></p>
          <div id="profile-links"></div>
        </section>
      </div>
      <canvas id="curl-canvas" class="curl-canvas" hidden aria-hidden="true"></canvas>
    </div>
    <nav class="flip-controls" aria-label="Flip card">
      <button class="arrow" id="prev" type="button" aria-label="Show front"><span aria-hidden="true">‹</span></button>
      <button class="dot selected" id="front-dot" type="button" aria-label="Front" aria-pressed="true"></button>
      <button class="dot" id="back-dot" type="button" aria-label="Back" aria-pressed="false"></button>
      <button class="arrow" id="next" type="button" aria-label="Show back"><span aria-hidden="true">›</span></button>
    </nav>
    <p id="hint" class="hint"></p>
    <p id="fallback-label" class="fallback-label" hidden></p>
  </section>
  <footer><span class="edition" id="edition">PAPER STUDIO <span>·</span> AI AGENTS</span><button id="motion" type="button"></button></footer>
`
const id=<T extends HTMLElement=HTMLElement>(value:string)=>document.getElementById(value) as T
const card = id('card'), front=id('front'),back=id('back'),menu=id('locale-menu')
const scenes: PaperScene[]=[]
const settings=installSettings(mount.querySelector('.toolbar')!,mount,selected,p,preferenceKey,s=>{selected=s;syncQr();requestPreview()})
// Keep appearance beside the language button.
mount.querySelector('.toolbar')!.insertBefore(id('appearance-toggle'),mount.querySelector('.locale-picker'))
let curl:PageCurl|undefined
let snapshot:((face:HTMLElement,source:HTMLCanvasElement)=>HTMLCanvasElement)|undefined
const nativeReduced=matchMedia('(prefers-reduced-motion: reduce)')
let fallback=false
const syncText=()=>{
  const t=copy[locale];root.lang=locale;settings.setLocale(locale)
  const info=profileForLocale(p,locale)
  id('name').textContent=info.name
  id('alternate').textContent=info.alternateName
  id('alternate').hidden=!id('alternate').textContent
  id('title').textContent=info.title
  id('company').textContent=info.company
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
  id('hint').textContent=t.swipe
  id('fallback-label').textContent=t.fallback
  id('fallback-label').hidden=!fallback
  id('motion').textContent=motions?t.motion:t.resume
  id('motion').setAttribute('aria-pressed',String(!motions))
  id('front-dot').setAttribute('aria-label',t.front)
  id('back-dot').setAttribute('aria-label',t.back)
  id('prev').setAttribute('aria-label',t.front)
  id('next').setAttribute('aria-label',t.back)
  front.setAttribute('aria-label',t.front)
  back.setAttribute('aria-label',t.back)
  id('locale-toggle').setAttribute('aria-label',t.settings)
  id('locale-toggle').innerHTML=(locale==='zh-TW'?'中 / EN':t.label==='EN'?'中 / EN':t.label+' / EN')+' <span class="chevron">⌄</span>'
  for(const el of menu.querySelectorAll<HTMLButtonElement>('button'))el.setAttribute('aria-pressed',String(el.dataset.locale===locale))
  document.title=info.name+' · '+info.title+' | ForkCard'
}
for(const l of locales){
  const b=document.createElement('button');b.type='button';b.dataset.locale=l;b.lang=l;b.textContent=copy[l].label
  b.addEventListener('click',()=>{locale=l;try{localStorage.setItem('vibe-locale',locale)}catch{};syncText();closeMenu();id('locale-toggle').focus()})
  menu.appendChild(b)
}
function closeMenu(){menu.hidden=true;id('locale-toggle').setAttribute('aria-expanded','false')}
id('locale-toggle').addEventListener('click',()=>{menu.hidden=!menu.hidden;id('locale-toggle').setAttribute('aria-expanded',String(!menu.hidden))})
document.addEventListener('click',e=>{if(!(e.target as Element).closest('.locale-picker'))closeMenu()})
const anchor=id<HTMLAnchorElement>('qr-link')
let previousQr:string|null|undefined
function syncQr(){
 const qr=cardQrTarget(location.href,selected,p,locale)
 if(qr===previousQr)return
 previousQr=qr
 if(qr){
  try{
   drawCardQr(id<HTMLCanvasElement>('qr-code'),qr,320)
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
  face=which;card.dataset.face=String(face);front.inert=face!==0;back.inert=face!==1
  front.setAttribute('aria-hidden',String(face!==0));back.setAttribute('aria-hidden',String(face!==1))
  for(const [i,key] of ['front-dot','back-dot'].entries()){id(key).classList.toggle('selected',i===face);id(key).setAttribute('aria-pressed',String(i===face))}
  for(const [i,scene] of scenes.entries())scene.setActive(i===face)
}
let turning:{from:0|1,to:0|1,dir:1|-1,p:number,real:boolean}|null=null
let finishing=false
const getFace=(i:0|1)=>i===0?front:back
function beginTurn(which:0|1){
  if(turning||which===face)return false
  const from=face,dir=which===1?1:-1
  let real=false
  if(curl&&snapshot&&scenes.length===2&&motions){
    try {
      curl.start(snapshot(getFace(from),scenes[from].capture()),snapshot(getFace(which),scenes[which].capture()),dir)
      real=true
    }catch(err){curl.clear();console.warn('Using accessible paper-turn fallback.',err)}
  }
  turning={from,to:which,dir,p:0,real}
  card.dataset.face=String(which)
  if(!real)getFace(from).classList.add('curl-fallback')
  return true
}
function drawTurn(p:number){
  if(!turning)return
  turning.p=Math.max(0,Math.min(1,p))
  if(turning.real){curl?.show(turning.p);return}
  const cut=Math.min(100,turning.p*108),curve=Math.sin(Math.PI*turning.p)*10
  const shape=turning.dir===1
    ? `polygon(0 0,${100-cut}% 0,${Math.min(100,100-cut+curve)}% 50%,${100-cut}% 100%,0 100%)`
    : `polygon(${cut}% 0,100% 0,100% 100%,${cut}% 100%,${Math.max(0,cut-curve)}% 50%)`
  getFace(turning.from).style.clipPath=shape
}
function completeTurn(commit:boolean){
  if(!turning)return
  const current=turning
  getFace(current.from).classList.remove('curl-fallback')
  getFace(current.from).style.clipPath=''
  curl?.clear();turning=null;finishing=false
  commitFace(commit?current.to:current.from)
}
function animateTurn(commit:boolean) {
  if(!turning||finishing)return
  finishing=true
  if(!motions){completeTurn(commit);return}
  const begin=turning.p,end=commit?1:0,duration=170+420*Math.abs(end-begin),start=performance.now()
  const frame=(time:number)=>{
    const t=Math.min(1,(time-start)/duration),ease=1-Math.pow(1-t,3)
    drawTurn(begin+(end-begin)*ease)
    if(t<1&&turning)requestAnimationFrame(frame);else completeTurn(commit)
  }
  requestAnimationFrame(frame)
}
function changeFace(which:0|1) {
  if(!motions){if(!turning&&which!==face)commitFace(which);return}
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
let dragStart:{id:number,x:number,y:number}|null=null
card.addEventListener('pointerdown',e=>{if(e.button!==0||finishing||(e.target as Element).closest('a,button'))return;dragStart={id:e.pointerId,x:e.clientX,y:e.clientY};card.setPointerCapture(e.pointerId)})
card.addEventListener('pointermove',e=>{
  if(!dragStart||dragStart.id!==e.pointerId||finishing||!motions)return
  const dx=e.clientX-dragStart.x,dy=e.clientY-dragStart.y
  if(!turning&&Math.abs(dx)>14&&Math.abs(dy)<Math.abs(dx)*.75){const to=dx<0?1:0;if(to!==face)beginTurn(to)}
  if(turning)drawTurn((-dx*turning.dir)/Math.max(80,card.clientWidth*.70))
})
card.addEventListener('pointerup',e=>{
  if(!dragStart||dragStart.id!==e.pointerId)return
  const d=dragStart;dragStart=null
  if(turning){animateTurn(turning.p>.22||Math.abs(e.clientX-d.x)>52);return}
  if(Math.abs(e.clientY-d.y)<Math.abs(e.clientX-d.x)*.75)changeFace(faceAfterSwipe(d.x,e.clientX,face))
})
card.addEventListener('pointercancel',()=>{dragStart=null;if(turning&&!finishing)animateTurn(false)})
function setMotion(v:boolean){motions=v;root.dataset.motion=motions?'on':'off';for(const s of scenes)s.setMotion(motions);syncText()}
id('motion').addEventListener('click',()=>setMotion(!motions))
nativeReduced.addEventListener('change',()=>setMotion(!nativeReduced.matches))
setMotion(motions)
let previewBusy=false,previewPending=false
function requestPreview(){previewPending=true;settings.setRenderer('loading');if(!previewBusy)void runPreviews()}
async function runPreviews(){
  previewBusy=true
  try{while(previewPending){previewPending=false;await boot3d()}}finally{previewBusy=false}
}
async function boot3d(){
  // Reset the renderers safely before loading a new independent selection.
  if(turning)completeTurn(false)
  for(const s of scenes)s.dispose();scenes.length=0
  curl?.dispose();curl=undefined;snapshot=undefined
  delete root.dataset.renderer;delete root.dataset.customMaterial
  delete root.dataset.material;delete root.dataset.theme;delete root.dataset.effect
  for(const key of ['--asset-ink','--asset-accent','--asset-background'])root.style.removeProperty(key)
  try{
    const test=document.createElement('canvas').getContext('webgl2')
    if(!test)throw Error('WebGL2 unavailable')
    test.getExtension('WEBGL_lose_context')?.loseContext()
    const assets=await loadAssets(selected)
    if(assets.material)root.dataset.customMaterial='true'
    const {createPaperScene}=await import('./scene')
    const page=await import('./page-curl');snapshot=page.snapshotFace
    scenes.push(createPaperScene(id<HTMLCanvasElement>('front-canvas'),'front',assets))
    scenes.push(createPaperScene(id<HTMLCanvasElement>('back-canvas'),'back',assets))
    if((assets.material&&!scenes.every(s=>s.renderedMaterial))||(assets.theme&&!scenes.every(s=>s.renderedTheme))||(assets.effect&&!scenes.every(s=>s.renderedEffect)))throw Error('Selected asset failed to create on both faces')
    const palette=scenes[0].palette
    if(palette){root.style.setProperty('--asset-ink',palette.ink);root.style.setProperty('--asset-accent',palette.accent);root.style.setProperty('--asset-background',palette.background)}
    root.dataset.material=assets.materialId;root.dataset.theme=assets.themeId;root.dataset.effect=assets.effectId
    id('edition').textContent=[assets.materialTitle,assets.themeTitle,assets.effectId==='none'?'':assets.effectTitle].filter(Boolean).join(' · ')
    for(const [i,s] of scenes.entries()){s.setMotion(motions);s.setActive(i===face)}
    root.dataset.renderer='three';fallback=false;settings.setRenderer('three');syncText()
    try{curl=page.createPageCurl(id<HTMLCanvasElement>('curl-canvas'))}catch(err){console.warn('Paper mesh unavailable; using accessible page reveal.',err)}
  }catch(err){
    for(const s of scenes)s.dispose();scenes.length=0
    delete root.dataset.customMaterial
    for(const key of ['--asset-ink','--asset-accent','--asset-background'])root.style.removeProperty(key)
    fallback=true;root.dataset.renderer='fallback';id('edition').textContent='PAPER STUDIO · AI AGENTS';settings.setRenderer('fallback');syncText()
    console.info('ForkCard is using its accessible 2D preview.',err)
  }
}
requestPreview()
window.addEventListener('pagehide',e=>{if(!(e as PageTransitionEvent).persisted){for(const s of scenes)s.dispose();curl?.dispose()}})

}
