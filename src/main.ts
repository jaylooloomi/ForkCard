import './style.css'
import QRCode from 'qrcode'
import profileData from '../profile.json'
import { copy } from './locales/strings'
import { locales, isLocale, faceAfterSwipe, qrDestination, safeHttpsUrl, type Locale, type Profile, materialRegistry, themeRegistry, validateEffect } from './config'
import { fallbackArt } from './fallback'
import type { PaperScene } from './scene'
declare const __GITHUB_OWNER__:string
const p=profileData as Profile
const mount=document.getElementById('app')!
const root=document.documentElement
let locale:Locale=isLocale(p.locale)?p.locale:'en'
try{const prev=localStorage.getItem('vibe-locale');if(prev&&isLocale(prev))locale=prev}catch{}
let face:0|1=0, motions=!matchMedia('(prefers-reduced-motion: reduce)').matches
const qr=qrDestination(p,{hostname:location.hostname, buildOwner:__GITHUB_OWNER__, localDemoOwner:'jaylooloomi'})
const cardMode=materialRegistry[p.material as keyof typeof materialRegistry] && themeRegistry[p.theme as keyof typeof themeRegistry]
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
          <div class="back-copy"><h2 id="agents"></h2><div class="foil-divider" aria-hidden="true"></div></div>
          <a class="qr-link" id="qr-link"><canvas id="qr-code" width="208" height="208"></canvas><span id="qr-caption"></span></a>
          <p class="qr-missing" id="qr-missing" hidden></p>
          <div id="profile-links"></div>
        </section>
      </div>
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
  <footer><span class="edition">PAPER STUDIO <span>·</span> AI AGENTS</span><button id="motion" type="button"></button></footer>
`
const id=<T extends HTMLElement=HTMLElement>(value:string)=>document.getElementById(value) as T
const card = id('card'), front=id('front'),back=id('back'),menu=id('locale-menu')
const scenes: PaperScene[]=[]
const nativeReduced=matchMedia('(prefers-reduced-motion: reduce)')
let fallback=false
const syncText=()=>{
  const t=copy[locale];root.lang=locale
  id('name').textContent=locale==='zh-TW'?p.alternateName||p.name:p.name
  id('alternate').textContent=locale==='zh-TW'?p.name:p.alternateName
  id('alternate').hidden=!id('alternate').textContent
  id('title').textContent=p.title
  id('company').textContent=p.company
  id('agents').textContent=t.agents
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
  document.title=p.name+' · '+p.title+' | ForkCard'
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
if(qr){
  anchor.href=qr;anchor.target='_blank';anchor.rel='noopener noreferrer'
  QRCode.toCanvas(id<HTMLCanvasElement>('qr-code'),qr,{width:208,margin:4,errorCorrectionLevel:'M',color:{dark:'#392b1f',light:'#fff9f0'}},e=>{if(e){anchor.hidden=true;id('qr-missing').hidden=false}})
} else {anchor.hidden=true;id('qr-missing').hidden=false}
for(const link of p.links||[]){
  const url=safeHttpsUrl(link.url)
  if(url&&link.label){
    const a=document.createElement('a');a.href=url;a.textContent=link.label;a.target='_blank';a.rel='noopener noreferrer';id('profile-links').appendChild(a)
  }
}
function changeFace(which:0|1) {
  if(face===which)return
  face=which;card.dataset.face=String(face);front.inert=face!==0;back.inert=face!==1
  front.setAttribute('aria-hidden',String(face!==0));back.setAttribute('aria-hidden',String(face!==1))
  for(const [i,key] of ['front-dot','back-dot'].entries()){id(key).classList.toggle('selected',i===face);id(key).setAttribute('aria-pressed',String(i===face))}
  for(const s of scenes)s.setActive(true)
  const selected=face
  setTimeout(()=>{if(selected===face)for(const [i,s] of scenes.entries())s.setActive(i===face)},820)
}
card.dataset.face='0'
id('prev').addEventListener('click',()=>changeFace(0))
id('next').addEventListener('click',()=>changeFace(1))
id('front-dot').addEventListener('click',()=>changeFace(0))
id('back-dot').addEventListener('click',()=>changeFace(1))
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){closeMenu();return}
  if(!menu.hidden||e.target instanceof HTMLInputElement||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.key==='ArrowRight'){e.preventDefault();changeFace(1)}
  if(e.key==='ArrowLeft'){e.preventDefault();changeFace(0)}
})
let dragStart:{id:number,x:number,y:number}|null=null
card.addEventListener('pointerdown',e=>{if(e.button!==0||(e.target as Element).closest('a,button'))return;dragStart={id:e.pointerId,x:e.clientX,y:e.clientY};card.setPointerCapture(e.pointerId)})
card.addEventListener('pointerup',e=>{if(!dragStart||dragStart.id!==e.pointerId)return;const d=dragStart;dragStart=null;if(Math.abs(e.clientY-d.y)<Math.abs(e.clientX-d.x)*.75)changeFace(faceAfterSwipe(d.x,e.clientX,face))})
card.addEventListener('pointercancel',()=>{dragStart=null})
function setMotion(v:boolean){motions=v;root.dataset.motion=motions?'on':'off';for(const s of scenes)s.setMotion(motions);syncText()}
id('motion').addEventListener('click',()=>setMotion(!motions))
nativeReduced.addEventListener('change',()=>setMotion(!nativeReduced.matches))
setMotion(motions)
if(!cardMode){console.warn('The selected material/theme is not implemented yet; displaying Paper Studio + AI robots.')}
async function boot3d(){
  try{
    const test=document.createElement('canvas').getContext('webgl2')
    if(!test)throw Error('WebGL2 unavailable')
    test.getExtension('WEBGL_lose_context')?.loseContext()
    const {createPaperScene}=await import('./scene')
    scenes.push(createPaperScene(id<HTMLCanvasElement>('front-canvas'),'front',validateEffect(p.effect)))
    scenes.push(createPaperScene(id<HTMLCanvasElement>('back-canvas'),'back',validateEffect(p.effect)))
    for(const [i,s] of scenes.entries()){s.setMotion(motions);s.setActive(i===face)}
    root.dataset.renderer='three'
  }catch(err){
    for(const s of scenes)s.dispose();scenes.length=0
    fallback=true;root.dataset.renderer='fallback';syncText()
    console.info('ForkCard is using its accessible 2D preview.',err)
  }
}
boot3d()
window.addEventListener('pagehide',e=>{if(!(e as PageTransitionEvent).persisted)for(const s of scenes)s.dispose()})
