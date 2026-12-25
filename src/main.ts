import './site.css'
import './card-face.css'
import './card-copy.css'
import './card-qr.css'
import './rigid-flip.css'
import './contact-card.css'
import {fillCard} from './card-print'
import {rigidPose,turnDuration,turnEase} from './rigid-flip'
import {createLatestPreviewQueue, type PreviewRequest} from './preview-queue'
import {loadWritingFonts,prepareCardFonts} from './card-fonts'
import {startColdWork,assertRenderedContext,isWebGLUnavailable} from './cold-start'
import {previewMessage,bootFailureMessage,bootRetryLabel,type PreviewPhase} from './preview-copy'
import {siteCopy} from './site-copy'
import {loadWorkNames,workName} from './work-names'
import {installWorld,printImages} from './site/world'
import {barBrand,languageMarks,languageNames,icons} from './site/shell'
import {seal,sealPress} from './site/seal'
import {setTitle,stand,wordsOf} from './site/title'
import {lay,said,type Say} from './site/words'
import {cardTransform,createLean,fitCard} from './site/camera'
import { cardSides } from './site/slab'
import { openLostPage } from './site/lost'
import { announce, hush } from './site/announce'
import type { Selections } from './settings-state'
import { compactPage, initialSelection, installSettings } from './settings'
import {initialFinish,normalizeFinish,persistFinish,type TextFinish} from './text-finish'
import {finishVariables} from './card-finish'
import {FULL_STRENGTH,initialStrength,normalizeStrength,persistStrength} from './effect-strength'
import {keepEdits,publishedProfile,readEdits,withEdits,write,type EditField,type Edits} from './card-edits'
import {installEditor} from './editor'
import {names as matchNames,labels as matchLabels} from './smart/labels'
import type {MatchState} from './smart/picker'
import type {MatchSpec} from './smart/route'
import type {LocalCard} from './smart/local-card'
import { cardQrTarget, cardDownloadUrl } from './export-route'
import { repositoryLink, githubRepoLabels } from './github-repository'
import { drawCardQr,PAPER_QR_PALETTE } from './card-qr'
import profileData from '../profile.json'
import {homeDesign} from './sample-person'
import {sampleFields} from './smart/examples'
import { copy } from './locales/strings'
import { locales, isLocale, faceAfterSwipe, safeHttpsUrl, type Locale, type Profile, profileForLocale } from './config'
import { fallbackArt } from './fallback'
import { swipeAxis, swipeDistance, type SwipeAxis } from './card-orientation'
import { toggleLocaleMenu } from './menu-state'
import { cardFor, loadAssets } from './assets/loader'
import type { PaperScene } from './scene'
declare const __GITHUB_OWNER__:string
const p=profileData as Profile
const mount=document.getElementById('app')!
const root=document.documentElement
const query=new URLSearchParams(location.search)
if(query.get('view')==='download'||query.get('view')==='showcase'){
 void import('./download').then(({mountDownload})=>mountDownload(mount,p,location.href,{hostname:location.hostname,buildOwner:__GITHUB_OWNER__,localDemoOwner:'jaylooloomi'})).catch(error=>{console.error(error);openLostPage(mount,p,location.href)})
}else{
/** The owner's card, or that of the person who suits the picture. */
let person=p
/** The card on screen: that one, with everything the visitor wrote on it. */
let shown=p
let locale:Locale=isLocale(p.locale)?p.locale:'en'
try{const prev=localStorage.getItem('vibe-locale');if(prev&&isLocale(prev))locale=prev}catch{}
const routeLocale=query.get('l')||'';if(query.get('preview')==='1'&&isLocale(routeLocale))locale=routeLocale
// Movement that was stopped stays stopped after a visit to the save page.
const paused=()=>{try{return localStorage.getItem('vibe-motion')==='off'}catch{return false}}
let face:0|1=0, motions=!matchMedia('(prefers-reduced-motion: reduce)').matches&&!paused()
const portraitPhone=matchMedia('(max-width:600px) and (orientation:portrait)')
root.dataset.cardOrientation=portraitPhone.matches?'rotated':'normal'
const preferenceKey='forkcard:preferences:v1:'+location.pathname
let storage:Storage|undefined
try{storage=localStorage}catch{}
const finishKey='forkcard:finish:v1:'+location.pathname
const strengthKey='forkcard:strength:v1:'+location.pathname
const home=homeDesign(p)
// A saved three-axis design may predate the finish and strength preferences.
let baseline=query.get('preview')==='1'?p:home
try{if(storage?.getItem(preferenceKey))baseline=p}catch{}
let textFinish=initialFinish(baseline.textFinish,query,storage,finishKey)
root.dataset.textFinish=textFinish
let strength=initialStrength(baseline.effectStrength,query,storage,strengthKey)
/** What was written, and the card it was written on. */
const editsKey='forkcard:card:v1:'+location.pathname
let edits=readEdits(storage,editsKey),written=p,taken:Edits|null=null
const cardOf=(own:Profile)=>edits?withEdits(written,edits):own
let selected=initialSelection(baseline,query,storage,preferenceKey)
let applied={...selected}
function saveMatch(next:MatchState){
 keepEdits(edits,storage,editsKey);persistFinish(textFinish,false,storage,finishKey);persistStrength(strength,false,storage,strengthKey)
 try{storage?.setItem(preferenceKey,JSON.stringify(applied));storage?.setItem('vibe-locale',locale)}catch{}
 history.replaceState(history.state,'',next.href)
}

// A direct proof needs the visitor's words, but no room, controls or live scenes.
// Mount the viewer once, with the final selection, after the dialog closes.
async function reviewFirst(hash:string){
 const {parseMatch}=await import('./smart/route')
 const preview=parseMatch(hash)
 if(!preview||location.hash!==hash)return
 const language=preview.spec.lang??locale
 const [{openReview,reviewTheme},base]=await Promise.all([
  import('./smart/picker'),cardFor(p,edits?.theme??selected.theme),loadWorkNames(language),edits?loadWritingFonts():null
 ])
 const proofBase=edits||!Object.keys(preview.proposal.draft).length?base:await cardFor(p,reviewTheme(preview,selected.theme))
 if(location.hash!==hash)return
 const url=new URL(location.href);url.hash=''
 history.replaceState(history.state,'',url)
 root.lang=language
 const before:MatchState={look:{selection:{...selected},finish:textFinish,strength},locale,edits,base,href:url.href}
 let accepted:MatchState|undefined
 const dialog=openReview({...before,base:proofBase,locale:language},true,async next=>{accepted=next},preview)
 const navigate=()=>dialog.close()
 window.addEventListener('hashchange',navigate)
 await new Promise<void>(resolve=>dialog.addEventListener('close',()=>resolve(),{once:true}))
 window.removeEventListener('hashchange',navigate)
 if(!accepted)return
 selected={...accepted.look.selection};applied={...selected}
 textFinish=accepted.look.finish;strength=accepted.look.strength
 root.dataset.textFinish=textFinish
 locale=accepted.locale;edits=accepted.edits;written=accepted.base
 saveMatch(accepted)
 return before
}
// A shared live design is temporary. Carry the public fragment to Share card.
let liveHash=''
async function openPresentation(){
 const {presentation}=await import('./smart/route')
 const design=presentation(location.hash)
 if(!design){openLostPage(mount,p,location.href);return}
 if(location.hash.startsWith('#proof?')){
  await (await import('./smart/proof')).mountProof(mount,p,design)
  return
 }
 const {designEdits}=await import('./smart/local-card')
 liveHash=location.hash
 selected={...design.look.selection};applied={...selected}
 textFinish=design.look.finish;strength=design.look.strength
 root.dataset.textFinish=textFinish
 locale=design.locale
 written=await cardFor(p,edits?.theme??selected.theme)
 edits=designEdits(written,selected.theme,locale,design.draft,edits)
 startViewer()
}
window.addEventListener('hashchange',event=>{
 if([event.oldURL,event.newURL].some(href=>/^#(proof|live)\?/.test(new URL(href).hash)))location.reload()
})
if(/^#(proof|live)\?/.test(location.hash)){
 void openPresentation().catch(()=>openLostPage(mount,p,location.href))
}else if(location.hash.startsWith('#match?')){
 void reviewFirst(location.hash).catch(()=>undefined).then(startViewer)
}else startViewer()

function startViewer(previous?:MatchState){
let bootUnrevealed=true
root.dataset.boot='loading'
let cancelColdWork:(()=>void)|undefined
mount.innerHTML=`
  <header class="toolbar">
    ${barBrand('./guide/')}
    <div class="bar-end card-actions">
      <button class="btn end" id="locale-toggle" type="button" aria-expanded="false" aria-haspopup="listbox" aria-controls="locale-menu">${icons.language}<span class="locale-current"></span><span class="locale-mark"></span></button>
    </div>
  </header>
  <main class="stage">
    <i class="spot" data-for="viewer"></i><i class="spot" data-for="customise"></i><i class="spot" data-for="language"></i><i class="spot" data-for="write"></i>
    <div class="card-viewport" id="card-viewport"><div class="pool" aria-hidden="true"></div><div class="cast" aria-hidden="true"></div>
      <div class="ghost" id="ghost" aria-hidden="true"><img class="soft" alt=""><img class="sharp" alt=""></div>
      <div class="card-shell" role="group">
      <div class="card" id="card"><div class="card-body" id="card-body">
        ${cardSides()}
        <section class="face front" id="front" aria-label="Front">
          <div class="art" aria-hidden="true">${fallbackArt('front')}<canvas class="real-scene" id="front-canvas"></canvas></div>
          <div class="front-copy">
            <h1 id="name" data-field="name"></h1><p id="alternate" data-field="alternateName"></p>
            <div class="foil-divider" aria-hidden="true"></div>
            <p id="title" data-field="title"></p><p id="company" data-field="company"></p>
            <div id="contact-card" class="contact-card" hidden></div>
          </div>
        </section>
        <section class="face back" id="back" aria-label="Back" aria-hidden="true" inert>
          <div class="art" aria-hidden="true">${fallbackArt('back')}<canvas class="real-scene" id="back-canvas"></canvas></div>
          <div class="back-copy"><h2 id="agents" data-field="headline"></h2><div class="foil-divider" aria-hidden="true"></div><p id="tagline" data-field="tagline"></p><div id="expertise" class="expertise" aria-label="Professional focus" hidden></div></div>
          <a class="qr-link" id="qr-link" data-field="qrUrl"><canvas id="qr-code" width="208" height="208"></canvas><span id="qr-caption"></span></a>
          <p class="qr-missing" id="qr-missing" hidden></p>
          <div id="profile-links" data-field="linkLabel"></div>
        </section>
      </div></div>
    </div></div>
    <section class="caption" id="caption">
      <h2 class="title" id="work-title"></h2>
      <div class="colophon"><dl id="credits"></dl><span class="stamp" id="stamp">${sealPress()}${seal()}</span></div>
    </section>
    <div class="locale-menu" id="locale-menu" role="listbox" hidden></div>
    <div class="hand" id="hand">
      <button class="btn solid carry" id="turn" type="button">${icons.turn}<span></span></button>
      <button class="btn" id="motion" type="button">${icons.pause}${icons.play}<span></span></button>
      <button class="btn end" id="match-toggle" type="button" aria-haspopup="dialog">${icons.match}<span></span></button>
      <button class="btn end" id="write-toggle" type="button">${icons.write}<span></span></button>
      <a class="btn end carry" id="save-link" hidden>${icons.share}<span></span></a>
      <a class="btn end" id="showcase-link" hidden>${icons.photo}<span></span></a>
    </div>
    <p id="fallback-label" class="preview-stage-status" role="status" aria-live="polite" data-state="loading" hidden><span id="preview-stage-message"></span><button class="btn solid" id="boot-retry" type="button" hidden><span></span></button></p>
  </main>
`
const id=<T extends HTMLElement=HTMLElement>(value:string)=>document.getElementById(value) as T
const repoLink=repositoryLink()
const card = id('card'), front=id('front'),back=id('back'),menu=id('locale-menu')
const scenes: PaperScene[]=[]
const viewport=id('card-viewport'),body=id('card-body'),world=installWorld(mount)
const finePointer=matchMedia('(hover:hover) and (pointer:fine)')
/** Four ways to stand in front of the card. The card itself is never
 * covered: when tools or languages need room, the card steps aside. */
type View='viewer'|'customise'|'language'|'write'
let view:View='viewer'
root.dataset.view=view
const rest:Record<View,readonly [number,number]>={viewer:[2.2,-4.5],customise:[2,-2.6],language:[2,-3.2],write:[1.2,-2.4]}
let angle=0,leanX=0,leanY=0
const pose=()=>{body.style.transform=`rotateX(${leanX.toFixed(3)}deg) rotateY(${(angle+leanY).toFixed(3)}deg)`}
const lean=createLean((x,y)=>{leanX=x;leanY=y;pose()},frame=>requestAnimationFrame(frame))
const isRotated=(at:View=view)=>portraitPhone.matches&&at==='viewer'
let base=0
/** Finds the place the stylesheet reserves for the card in this view and moves
 * the card there. Its layout size only changes with the window. */
function frameCard(settle=false){
  // Beside the words the card keeps to the right margin, where the bar and the film end too.
  const side=matchMedia(compactPage).matches?.5:1,scrolled=mount.querySelector('.stage')!.scrollTop
  const fits=Object.fromEntries([...mount.querySelectorAll<HTMLElement>('.spot')].map(spot=>{const at=spot.dataset.for as View;const {left,top,width,height}=spot.getBoundingClientRect();return [at,fitCard({left,top:top+scrolled,width,height},isRotated(at),side)]})) as Record<View,ReturnType<typeof fitCard>>
  const largest=Math.round(Math.max(...Object.values(fits).map(fit=>fit.width))),fit=fits[view]
  const resized=settle&&largest!==base||!base
  if(resized){base=largest;viewport.style.width=base+'px';root.style.setProperty('--cw',base+'px')}
  viewport.classList.toggle('snap',resized||settle)
  // At rest the slab is turned a little and looks shifted to the right by as much.
  viewport.style.transform=cardTransform(side===1?{...fit,x:fit.x-fit.width*.0065}:fit,base)
  const w=fit.rotated?fit.width*.6:fit.width,h=fit.rotated?fit.width:fit.width*.6
  for(const [name,value] of [['--card-left',fit.x-w/2],['--card-top',fit.y-h/2],['--card-w',w],['--card-h',h]] as const)root.style.setProperty(name,value.toFixed(1)+'px')
  if(viewport.classList.contains('snap')){void viewport.offsetWidth;requestAnimationFrame(()=>viewport.classList.remove('snap'))}
}
function setView(next:View){
  if(view===next)return
  letGo()
  view=next;root.dataset.view=next
  if(view==='viewer')queueMicrotask(followMatch)
  root.dataset.cardOrientation=isRotated()?'rotated':'normal'
  frameCard();besideKeys();lean.to(...rest[view])
  card.setAttribute('aria-label',isRotated()?copy[locale].swipeRotated:copy[locale].swipe)
}
const settings=installSettings(mount.querySelector('.bar-end')!,mount.querySelector('.stage')!,selected,home,preferenceKey,s=>{selected=s;requestPreview()},textFinish,setTextFinish,normalizeFinish(home.textFinish),{
  opened:()=>{closeMenu();setView('customise')},closed:()=>{if(view==='customise')setView('viewer');lightWorld()},
  // Resting on a theme shows its world before it is chosen.
  peek:theme=>lightWorld(theme),
  // Seeing all of them at once needs the room: the card steps up and gets smaller.
  spread:on=>{root.toggleAttribute('data-spread',on);frameCard()}
},{
  value:strength,otherwise:normalizeStrength(home.effectStrength),
  slide:value=>{strength=value;for(const s of scenes)s.setEffectStrength(value/FULL_STRENGTH)},
  /** The hand has let go: from now on the links and the next visit know it. */
  settle:reset=>{
    persistStrength(strength,reset,storage,strengthKey)
    const u=new URL(location.href);if(u.searchParams.get('preview')==='1'){u.searchParams.set('strength',String(strength));history.replaceState(history.state,'',u)}
    syncQr()
  }
})
const editor=installEditor(mount.querySelector('.stage')!,mount.querySelector('.bar-end')!,id('write-toggle'),{
  card:()=>({shown,edits}),
  write:(field,text)=>{
    if(!edits)written=person
    edits=write(written,edits,applied.theme,locale,field,text);rewrite()
  },
  reset:undo=>{if(undo)edits=taken;else{taken=edits;edits=null}rewrite()},
  speak:next=>{void speak(next)},turn:side=>changeFace(side==='front'?0:1),mark:markLine,
  file:()=>JSON.stringify(publishedProfile(shown,{...applied,textFinish,effectStrength:strength},locale),null,2)+'\n',
  opened:()=>{closeMenu();settings.close(false);setView('write');void loadWritingFonts().then(()=>rewrite()).catch(()=>{})},closed:()=>{if(view==='write')setView('viewer')}
})
// Keep the repository last in both visual and keyboard order after installing the tools.
mount.querySelector('.card-actions')!.append(repoLink)
/** Every letter stands on the card at once, in its own face as soon as that has come. */
let lettering=0
function rewrite(){
  if(liveHash){liveHash='';history.replaceState(history.state,'',location.pathname+location.search)}
  shown=cardOf(person);keepEdits(edits,storage,editsKey);syncCard()
  window.clearTimeout(lettering);lettering=window.setTimeout(()=>{void prepareCardFonts(shown,locale).then(()=>fillCard(shown,locale)).then(()=>markLine()).catch(()=>{})},240)
}
let marked:EditField|null=null
function markLine(field:EditField|null=marked){
  marked=field
  for(const el of card.querySelectorAll<HTMLElement>('[data-field]'))el.classList.toggle('marked',el.dataset.field===(field==='linkUrl'?'linkLabel':field))
}
function lightWorld(theme?:string){
  const look=previewPhase==='loading'?selected:applied
  return world.show(theme??look.theme,look.material)
}
const nativeReduced=matchMedia('(prefers-reduced-motion: reduce)')
let dragStart:{id:number,x:number,y:number,rotated:boolean,axis:SwipeAxis|null}|null=null
let previewPhase:PreviewPhase='loading',previewShown=true,loadingTimer:number|undefined
function syncPreviewText(){
 const label=id('fallback-label')
 label.dataset.state=previewPhase
 label.hidden=previewPhase==='three'||(previewPhase==='loading'&&!previewShown)
 lay(id('preview-stage-message'),lang=>!bootUnrevealed?previewMessage(lang,previewPhase,scenes.length===2):previewPhase==='failed'?bootFailureMessage(lang):siteCopy[lang].opening,locale)
 const retry=id<HTMLButtonElement>('boot-retry')
 lay(retry.querySelector('span')!,bootRetryLabel,locale);retry.hidden=!(bootUnrevealed&&previewPhase==='failed')
 card.inert=bootUnrevealed
 id<HTMLButtonElement>('match-toggle').disabled=bootUnrevealed||previewPhase==='loading'
 id<HTMLButtonElement>('turn').disabled=bootUnrevealed;id<HTMLButtonElement>('motion').disabled=bootUnrevealed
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
 if(!bootUnrevealed&&phase!=='loading')queueMicrotask(followMatch)
 syncPreviewText()
 frameCard() // on a phone a remark that stays takes its place from the card
}
/** Foil and relief are mixed for the stock they are pressed into. */
function pressFinish(){
 for(const [name,value] of Object.entries(finishVariables(textFinish,scenes[0]?.palette??{accent:'#a77a49',...PAPER_QR_PALETTE})))root.style.setProperty(name,value)
}
function setTextFinish(finish:TextFinish,reset:boolean){
 textFinish=finish;root.dataset.textFinish=finish;pressFinish();persistFinish(finish,reset,storage,finishKey);
 // Preserve explicit 3D preview params but update its independent print finish.
 const u=new URL(location.href);if(u.searchParams.get('preview')==='1'){u.searchParams.set('finish',finish);history.replaceState(history.state,'',u)}
 syncText()
}
/** Writes a label; `name` is what a button is called where that says more than its label. */
const label=(key:string,say:Say,state=0,name=said(say,locale,state))=>{const el=id(key);lay(el.querySelector('span')!,say,locale,state);el.title=name;el.setAttribute('aria-label',name)}
const labelTurn=()=>label('turn',lang=>[siteCopy[lang].seeBack,siteCopy[lang].seeFront],face)
/** Title and credits, set beside the card like the inscription on a painting. */
function syncLook(){
  const look=bootUnrevealed?selected:applied,words=siteCopy[locale],theme=workName('themes',look.theme,locale)
  setTitle(id('work-title'),theme.marked,motions&&root.dataset.names==='ready')
  const rows:[string,string,string][]=[[words.theme,'',theme.plain]]
  for(const [axis,key] of [['materials','material'],['effects','effect']] as const)if(look[key]!=='none'){const work=workName(axis,look[key],locale);rows.push([words[key],work.title,work.plain])}
  id('credits').replaceChildren(...rows.map(([term,title,plain])=>{
    const row=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd')
    dt.textContent=term
    if(title&&title!==plain){const strong=document.createElement('b');stand(strong,title);dd.append(strong,' ')}
    const span=document.createElement('span');stand(span,wordsOf(plain));dd.append(span)
    row.append(dt,dd);return row
  }))
}
const syncText=()=>{
  const t=copy[locale],words=siteCopy[locale];root.lang=locale;settings.setLocale(locale);syncLook()
  const guide=mount.querySelector<HTMLAnchorElement>('a.brand')!
  guide.href=locale==='zh-TW'?'./guide/zh-tw/':'./guide/'
  guide.title=locale==='zh-TW'?'ForkCard 電子名片製作指南':'ForkCard business card guide'
  guide.setAttribute('aria-label',guide.title)
  guide.target='_blank';guide.rel='noopener'
  repoLink.setAttribute('aria-label',githubRepoLabels[locale]);repoLink.title=githubRepoLabels[locale]
  syncCard();editor.setLocale(locale)
  id('qr-link').setAttribute('aria-label',t.visit)
  id('qr-missing').textContent=t.noQr
  card.setAttribute('aria-label',isRotated()?t.swipeRotated:t.swipe)
  syncPreviewText()
  label('match-toggle',lang=>matchNames[lang])
  label('motion',lang=>[siteCopy[lang].pause,siteCopy[lang].play],motions?0:1,motions?t.motion:t.resume);labelTurn()
  label('save-link',lang=>siteCopy[lang].save);label('write-toggle',lang=>siteCopy[lang].write);label('showcase-link',lang=>siteCopy[lang].showcase)
  front.setAttribute('aria-label',t.front)
  back.setAttribute('aria-label',t.back)
  id('locale-toggle').setAttribute('aria-label',words.language+': '+languageNames[locale])
  lay(mount.querySelector('.locale-current')!,lang=>languageNames[lang],locale);lay(mount.querySelector('.locale-mark')!,lang=>languageMarks[lang],locale)
  menu.setAttribute('aria-label',t.settings)
  for(const el of menu.querySelectorAll<HTMLButtonElement>('button')){const checked=el.dataset.locale===locale;el.setAttribute('aria-selected',String(checked));el.tabIndex=checked?0:-1}
}
/** Everything that changes with the words of the card itself. */
function syncCard(){
  const info=profileForLocale(shown,locale)
  const mark=mount.querySelector('.brand .wordmark')
  if(mark){
   if(edits&&sampleFields(written,shown,locale).length)mark.setAttribute('data-example',matchLabels(locale).example)
   else mark.removeAttribute('data-example')
  }
  fillCard(shown,locale);syncLinks();syncQr();markLine()
  document.title=[info.name,info.title].map(text=>text?.trim()).filter(Boolean).join(' · ')+' | ForkCard'
}
for(const l of locales){
  const b=document.createElement('button');b.type='button';b.dataset.locale=l;b.lang=l;b.setAttribute('role','option');b.setAttribute('aria-selected',String(l===locale));b.tabIndex=l===locale?0:-1
  b.textContent=languageNames[l]
  b.addEventListener('click',()=>{void speak(l);closeMenu();id('locale-toggle').focus()})
  menu.appendChild(b)
}
async function speak(next:Locale){
  locale=next;try{localStorage.setItem('vibe-locale',locale)}catch{}
  // A preview link names its language, and a reload would bring that one back.
  const u=new URL(location.href);if(u.searchParams.get('preview')==='1'){u.searchParams.set('l',locale);history.replaceState(history.state,'',u)}
  // The words change once, in their own letters; a slow line does not hold them back for long.
  await Promise.all([loadWorkNames(next).catch(()=>{}),Promise.race([prepareCardFonts(shown,next).catch(()=>{}),new Promise(resolve=>setTimeout(resolve,900))])])
  if(locale===next){hush();syncText()}
}
function closeMenu(){if(menu.hidden)return;menu.hidden=true;id('locale-toggle').setAttribute('aria-expanded','false');if(view==='language')setView('viewer')}
function focusLanguageOption(option:HTMLButtonElement|undefined){
 if(!option)return
 for(const el of menu.querySelectorAll<HTMLButtonElement>('button'))el.tabIndex=el===option?0:-1
 option.focus({preventScroll:true})
 const a=option.getBoundingClientRect(),b=menu.getBoundingClientRect()
 if(a.top<b.top)menu.scrollTop+=a.top-b.top
 else if(a.bottom>b.bottom)menu.scrollTop+=a.bottom-b.bottom
}
function openLanguagePicker(){
 toggleLocaleMenu(menu,id('locale-toggle'),()=>{settings.close(false);editor.close(false)})
 setView(menu.hidden?'viewer':'language')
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
// Heard on #app: iOS does not bring a tap on something that is not a button as far as the document.
mount.addEventListener('click',e=>{if(!(e.target as Element).closest('#locale-menu,#locale-toggle'))closeMenu()})
const anchor=id<HTMLAnchorElement>('qr-link')
let previousQr:string|null|undefined
let previousQrPigments=''
function syncQr(){
 const exportHref=cardDownloadUrl(location.href,applied,shown,locale,textFinish,strength)
 for(const [key,page] of [['save-link','download'],['showcase-link','showcase']] as const){
  const link=id<HTMLAnchorElement>(key);link.hidden=!exportHref
  if(exportHref){const target=new URL(exportHref);target.searchParams.set('view',page);target.hash=liveHash;link.href=target.href}
 }
 const qr=cardQrTarget(location.href,applied,shown,locale,textFinish,strength)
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
let previousLinks=''
function syncLinks(){
 const links=(shown.links||[]).flatMap(({label,url})=>{const href=safeHttpsUrl(url);return href&&label?[{label,href}]:[]}),now=JSON.stringify(links)
 if(now===previousLinks)return
 previousLinks=now
 id('profile-links').replaceChildren(...links.map(({label,href})=>{const a=document.createElement('a');a.href=href;a.textContent=label;a.target='_blank';a.rel='noopener noreferrer';return a}))
}
/** What turns away may hold the focus, the QR code for one. The turn button takes it over. */
function keepFocus(leaving:HTMLElement){if(leaving.contains(document.activeElement))id('turn').focus({preventScroll:true})}
function commitFace(which:0|1) {
  keepFocus(which===0?back:front)
  face=which;card.dataset.face=String(face);angle=face*180;pose();front.inert=face!==0;back.inert=face!==1
  front.setAttribute('aria-hidden',String(face!==0));back.setAttribute('aria-hidden',String(face!==1))
  labelTurn();editor.turned(which===0?'front':'back')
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
  keepFocus(from===0?front:back)
  front.inert=true;back.inert=true
  scenes[which]?.setActive(true)
  drawTurn(0)
  return true
}
function drawTurn(p:number){
  if(!turning)return
  turning.p=Math.max(0,Math.min(1,p))
  const at=rigidPose(turning.from,turning.p)
  angle=at.angle;pose()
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
/** Place and turn are separate movements. When the page rearranges itself a turn
 * on its way runs on, and one that was held in the hand is let go. */
function letGo(){dragStart=null;if(turning&&!finishing)animateTurn(turning.p>.22)}
function changeFace(which:0|1) {
  if(bootUnrevealed)return
  dragStart=null
  if(!motions){if(turning)completeTurn(which===turning.to);else if(which!==face)commitFace(which);return}
  if(turning){animateTurn(which===turning.to);return}
  if(beginTurn(which))animateTurn(true)
}
commitFace(0)
// Pressed again on the way, the card goes back; pressed once more, it goes on.
id('turn').addEventListener('click',()=>changeFace(turning?finishing&&!finishingCommit?turning.to:turning.from:face===0?1:0))
document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]'))return
  // Focus may be on the card, in the toolbar or nowhere: Escape goes one step back all the same.
  if(e.key==='Escape'){if(!menu.hidden)closeMenu();else if(!editor.back())settings.back();return}
  if(settings.isOpen()||!menu.hidden||e.target instanceof HTMLInputElement||e.altKey||e.ctrlKey||e.metaKey)return
  if(e.key==='ArrowRight'){e.preventDefault();changeFace(1)}
  if(e.key==='ArrowLeft'){e.preventDefault();changeFace(0)}
})
card.addEventListener('pointerdown',e=>{
  if(bootUnrevealed||e.button!==0||finishing||dragStart||(e.target as Element).closest('a,button'))return
  dragStart={id:e.pointerId,x:e.clientX,y:e.clientY,rotated:isRotated(),axis:null}
  card.setPointerCapture(e.pointerId)
})
card.addEventListener('pointermove',e=>{
  if(!dragStart||dragStart.id!==e.pointerId||finishing||!motions)return
  const dx=e.clientX-dragStart.x,dy=e.clientY-dragStart.y
  dragStart.axis??=swipeAxis(dx,dy,dragStart.rotated)
  if(!dragStart.axis)return
  const distance=swipeDistance(dx,dy,dragStart.axis)
  if(!turning){const to=distance<0?1:0;if(to!==face)beginTurn(to)}
  if(turning)drawTurn((-distance*turning.dir)/Math.max(80,(dragStart.axis==='x'&&dragStart.rotated?.6:1)*viewWidth()*.70))
})
card.addEventListener('pointerup',e=>{
  if(!dragStart||dragStart.id!==e.pointerId)return
  const d=dragStart;dragStart=null
  const dx=e.clientX-d.x,dy=e.clientY-d.y,axis=d.axis??swipeAxis(dx,dy,d.rotated)
  const distance=axis?swipeDistance(dx,dy,axis):0
  if(turning){animateTurn(turning.p>.22||(-distance*turning.dir)>52);return}
  if(axis)changeFace(faceAfterSwipe(0,distance,face))
  // A tap turns the card over, as a hand would. While the languages are open it only puts them away.
  else if(Math.abs(dx)+Math.abs(dy)<7&&menu.hidden){
    const line=view==='write'&&lineAt(e.clientX,e.clientY)
    if(line)editor.focus(line);else changeFace(face===0?1:0)
  }
})
/** The printed line under the finger, while the card is being written. */
function lineAt(x:number,y:number){
  const near=[...(face===0?front:back).querySelectorAll<HTMLElement>('[data-field]')].filter(el=>!el.hidden).map(el=>({field:el.dataset.field as EditField,box:el.getBoundingClientRect()}))
   .filter(({box})=>box.width>0&&x>box.left-24&&x<box.right&&y>box.top-6&&y<box.bottom+6)
  return near.sort((a,b)=>Math.abs((a.box.top+a.box.bottom)/2-y)-Math.abs((b.box.top+b.box.bottom)/2-y))[0]?.field
}
// While the card is written, the code and the links on it are lines like the others.
card.addEventListener('click',e=>{
  const link=view==='write'&&(e.target as Element).closest('a')
  if(link){e.preventDefault();editor.focus(link.closest<HTMLElement>('[data-field]')!.dataset.field as EditField)}
})
/** How long the card is on screen now, whichever way it stands. */
function viewWidth(){return Math.max(parseFloat(root.style.getPropertyValue('--card-w')),parseFloat(root.style.getPropertyValue('--card-h')))}
const cancelDrag=()=>{if(!dragStart)return;dragStart=null;if(turning&&!finishing)animateTurn(false)}
card.addEventListener('pointercancel',cancelDrag)
card.addEventListener('lostpointercapture',cancelDrag)
let resizing=0
function refit(){
  // Follow the window at once by moving; draw at the new size when it rests.
  frameCard();window.clearTimeout(resizing);resizing=window.setTimeout(()=>frameCard(true),140)
}
window.addEventListener('resize',()=>{letGo();refit()})
// The dynamic viewport can settle after the window resize event on rotation.
// Observe the stage, whose dimensions are independent of the card transform.
new ResizeObserver(refit).observe(mount.querySelector('.stage')!)
/** The keys of a phone lie over the page. While the card is being written the page
 * is what can be seen above them: the card, and under it the line in hand. */
const sight=window.visualViewport,touch=matchMedia('(pointer:coarse)')
let tall={width:0,height:0}
function besideKeys(){
  if(!sight)return
  if(tall.width!==innerWidth)tall={width:innerWidth,height:0}
  tall.height=Math.max(tall.height,innerHeight)
  const seen=Math.round(sight.height*sight.scale),keys=view==='write'&&touch.matches&&tall.height-seen>120
  if(!keys&&!root.hasAttribute('data-typing'))return
  root.toggleAttribute('data-typing',keys)
  if(keys)root.style.setProperty('--vh',seen+'px');else root.style.removeProperty('--vh')
  frameCard();if(keys){window.scrollTo(0,0);editor.reveal()}
}
sight?.addEventListener('resize',besideKeys);besideKeys()
portraitPhone.addEventListener('change',()=>{
  // Never retain a gesture from the wrong orientation.
  letGo()
  root.dataset.cardOrientation=isRotated()?'rotated':'normal'
  frameCard(true);syncText()
})
function setMotion(v:boolean){if(!v&&turning)completeTurn(finishing?finishingCommit:turning.p>.22);motions=v;root.dataset.motion=motions?'on':'off';for(const s of scenes)s.setMotion(motions);if(!motions){lean.set(...rest[view]);world.drift(0,0)}syncText()}
id('motion').addEventListener('click',()=>{setMotion(!motions);try{if(motions)localStorage.removeItem('vibe-motion');else localStorage.setItem('vibe-motion','off')}catch{}})
nativeReduced.addEventListener('change',()=>setMotion(!nativeReduced.matches&&!paused()))
// The slab leans toward the hand; the room, being far away, moves the other way.
window.addEventListener('pointermove',e=>{
  if(!motions||!finePointer.matches||e.pointerType==='touch')return
  const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5,[restX,restY]=rest[view]
  if(!dragStart)lean.to(restX-y*5,restY+x*8)
  world.drift(-x*14,-y*9)
},{passive:true})
document.documentElement.addEventListener('pointerleave',()=>{if(motions){lean.to(...rest[view]);world.drift(0,0)}})
lean.set(...rest.viewer)
const room=lightWorld(),pane=openGhost()
frameCard(true)
setMotion(motions)
// The title is hidden until it can be written in its own words, then comes into focus.
const names=Promise.all([loadWorkNames(locale).catch(()=>{}),cardFor(p,selected.theme).then(own=>{if(bootUnrevealed)person=own}),edits?cardFor(p,edits.theme).then(own=>{written=own}):null,edits?loadWritingFonts().catch(()=>{}):null]).then(()=>{
 shown=cardOf(person);syncText();const title=id('work-title')
 title.classList.add('out');root.dataset.names='ready';void title.offsetWidth;title.classList.remove('out')
})
/** Building a card holds the page still. Before that the opening is on screen
 * with its title, picture and room, unless one of them is very late. */
const frames=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
const opening=Promise.all([room,pane,names]).then(frames)
const opened=()=>Promise.race([opening,new Promise(resolve=>setTimeout(resolve,500))])
/** Nor does it begin while the card is turning or in the hand. */
async function still(){while(turning||dragStart)await new Promise(resolve=>setTimeout(resolve,40))}
/** While the card is being made its picture is already printed, out of focus. It
 * sharpens and the seal takes ink with each finished step. */
function openGhost(){
 const {soft,sharp}=printImages(selected.theme),ghost=id('ghost')
 ghost.querySelector<HTMLImageElement>('.soft')!.src=soft;ghost.querySelector<HTMLImageElement>('.sharp')!.src=sharp
 return ghost.querySelector<HTMLImageElement>('.soft')!.decode().catch(()=>{})
}
function progress(done:number){if(bootUnrevealed)root.style.setProperty('--made',String(done))}
/** A finished look is signed. */
function sign(){
 if(motions)id('stamp').animate([{transform:'scale(1.7)',opacity:0},{transform:'scale(.96)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:420,easing:'cubic-bezier(.3,0,.2,1)'})
}
// A selection is a transaction: no active canvas or theme palette changes
// while chunks download. Both candidate faces must render the requested IDs.
type LoadedAssets=Awaited<ReturnType<typeof loadAssets>>
type PreviewCandidate={canvases:HTMLCanvasElement[];scenes:PaperScene[];assets:LoadedAssets;card:Profile}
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
 progress(.06)
 const [assets,sceneModule,own]=await Promise.all([loadAssets(requested),import('./scene'),cardFor(p,requested.theme),names])
 progress(.24)
 if(bootUnrevealed){
   // Locale can change during loading. Wait for the latest actual glyph set.
   let fontLocale:Locale
   do{fontLocale=locale;await prepareCardFonts(cardOf(own),fontLocale);if(!isCurrent())return null}while(fontLocale!==locale)
   await opened()
   progress(.34)
 }else if(own!==person&&!edits)await prepareCardFonts(own,locale)
 if(!isCurrent())return null
 // loadAssets may return a safe fallback module after a failed dynamic import.
 // That fallback must never masquerade as a successfully selected asset.
 if(assets.materialId!==requested.material||assets.themeId!==requested.theme||assets.effectId!==requested.effect)
   throw Error('The requested appearance could not be loaded')
 const next:PreviewCandidate={assets,card:own,canvases:[],scenes:[]}
 try{
   for(const side of ['front','back'] as const){
     await still()
     if(!isCurrent()){retirePreview(next);return null}
     const canvas=document.createElement('canvas')
     canvas.className='real-scene preview-candidate';canvas.setAttribute('aria-hidden','true')
     id(side).querySelector('.art')!.append(canvas);next.canvases.push(canvas)
     const scene=sceneModule.createPaperScene(canvas,side,{...assets,effectStrength:strength/FULL_STRENGTH});next.scenes.push(scene)
     scene.setMotion(motions)
     if((assets.material&&!scene.renderedMaterial)||(assets.theme&&!scene.renderedTheme)||(assets.effect&&!scene.renderedEffect))
       throw Error('Selected asset failed to render')
     progress(side==='front'?.48:.62)
     // Let the current card keep moving between the two builds.
     await new Promise(resolve=>setTimeout(resolve))
   }
   // The driver compiles the shaders of both faces side by side.
   if(!isCurrent()){retirePreview(next);return null}
   await Promise.all(next.scenes.map(scene=>scene.prepare(isCurrent).then(()=>progress(.8))))
   await still()
   if(!isCurrent()){retirePreview(next);return null}
   for(const [i,scene] of next.scenes.entries()){
     const canvas=next.canvases[i]!
     // setActive(true) synchronously updates and renders this live face.
     // A context lost while linking must not replace the card that still works.
     scene.setActive(true);assertRenderedContext(canvas,true)
     scene.setActive(false)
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
 for(const [i,s] of candidate.scenes.entries()){s.setMotion(motions);s.setEffectStrength(strength/FULL_STRENGTH);s.setActive(i===face)}
 if(bootUnrevealed)for(const canvas of candidate.canvases)assertRenderedContext(canvas)
 const oldCanvases=[id<HTMLCanvasElement>('front-canvas'),id<HTMLCanvasElement>('back-canvas')]
 const oldScenes=scenes.splice(0,scenes.length,...candidate.scenes)
 const palette=scenes[0].palette
 if(assets.material)root.dataset.customMaterial='true';else delete root.dataset.customMaterial
 for(const key of ['--asset-ink','--asset-accent','--asset-background'])root.style.removeProperty(key)
 if(palette){root.style.setProperty('--asset-ink',palette.ink);root.style.setProperty('--asset-accent',palette.accent);root.style.setProperty('--asset-background',palette.background)}
 pressFinish()
 root.dataset.material=assets.materialId;root.dataset.theme=assets.themeId;root.dataset.effect=assets.effectId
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

 applied={...job.selection};person=candidate.card;shown=cardOf(person);settings.commit(applied)
 bootUnrevealed=false;root.dataset.boot='ready'
 showPreviewPhase('three');syncText();offerInitialUndo();announce(locale,'shows',[...id('credits').querySelectorAll('dd>span')].map(el=>el.textContent!));lightWorld();sign();if(motions)lean.nudge(-60,120)
}
const previewQueue=createLatestPreviewQueue<Selections,PreviewCandidate>({
 loading:job=>{
   root.dataset.requestedMaterial=job.selection.material
   root.dataset.requestedTheme=job.selection.theme
   root.dataset.requestedEffect=job.selection.effect
   showPreviewPhase('loading');lightWorld()
   if(bootUnrevealed)openGhost()
 },
 prepare:(job,current)=>{
   if(!bootUnrevealed)return preparePreview(job,current)
   const cold=startColdWork(onTime=>preparePreview(job,()=>current()&&onTime()),retirePreview,60000)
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
     showPreviewPhase('failed');lightWorld()
   }else if(bootUnrevealed&&!isWebGLUnavailable(error)){
     root.dataset.boot='failed'
     showPreviewPhase('failed')
   }else{
     bootUnrevealed=false;root.dataset.boot='ready'
     root.dataset.renderer='fallback'
     delete root.dataset.customMaterial
     delete root.dataset.material;delete root.dataset.theme;delete root.dataset.effect
     showPreviewPhase('fallback');offerInitialUndo()
   }
   console.info('ForkCard appearance unavailable.',error);syncText()
 }
})
function requestPreview(){cancelColdWork?.();previewQueue.request(selected)}
// Only the final confirmation commits a look. A cancelled suggestion never
// touches the live canvases, URL, language or editable card.
const matchButton=id<HTMLButtonElement>('match-toggle')
const snapshot=():MatchState=>({
 look:{selection:{...applied},finish:textFinish,strength},locale,edits,
 base:edits?written:person,href:location.href
})
let undoTimer=0
function offerInitialUndo(){
 if(previous){offerUndo(previous);previous=undefined}
}
function offerUndo(before:MatchState){
 const after=JSON.stringify(snapshot()),undo=document.createElement('button')
 undo.className='btn solid smart-undo'
 undo.title=matchLabels(locale).undo
 undo.setAttribute('aria-label',undo.title)
 undo.innerHTML=icons.reset+'<span></span>'
 undo.querySelector('span')!.textContent=undo.title
 undo.onclick=async()=>{
  undo.remove()
  if(view==='viewer'&&previewPhase!=='loading'&&JSON.stringify(snapshot())===after)await applyMatch(before,true)
 }
 mount.querySelector('.toolbar')!.append(undo)
 clearTimeout(undoTimer);undoTimer=window.setTimeout(()=>undo.remove(),15000)
}
async function applyMatch(next:MatchState,undo=false){
 document.querySelector('.smart-undo')?.remove()
 const before=snapshot(),job={selection:next.look.selection,id:0}
 const changed=(['theme','material','effect'] as const).some(k=>applied[k]!==job.selection[k])
 const copy=withEdits(next.base,next.edits)
 await Promise.all([loadWorkNames(next.locale),loadWritingFonts()])
 await prepareCardFonts(copy,next.locale)
 const own=await cardFor(p,job.selection.theme)
 const candidate=changed&&scenes.length===2?await preparePreview(job,()=>true):null
 if(changed&&scenes.length===2&&!candidate)throw Error('Incomplete design')
 try{
  if(candidate)boot3d(candidate,job)
 }catch(error){if(candidate)retirePreview(candidate);throw error}
 selected={...job.selection};applied={...selected};person=own;written=next.base
 edits=next.edits;taken=null;shown=cardOf(person);locale=next.locale
 textFinish=next.look.finish;strength=next.look.strength
 root.dataset.textFinish=textFinish
 for(const scene of scenes)scene.setEffectStrength(strength/FULL_STRENGTH)
 settings.adopt(applied,textFinish,strength)
 liveHash=''
 saveMatch(next)
 pressFinish();syncText();lightWorld()
 if(!undo)offerUndo(before)
}
async function launchMatch(hash?:string,card?:LocalCard){
 if(view!=='viewer'||bootUnrevealed||previewPhase==='loading'||matchButton.disabled)return
 const current=document.querySelector<HTMLDialogElement>('dialog.smart[open]')
 if(current?.querySelector('[data-apply]:disabled'))throw Error('Still applying a card')
 matchButton.disabled=true
 try{
  const preview=hash?.startsWith('#match?')?(await import('./smart/route')).parseMatch(hash):undefined
  if(!preview){
   const {openPrompt}=await import('./smart/prompt')
   if(view!=='viewer')return
   current?.close()
   openPrompt(locale,location.href,preview===null,hash==='#brief')
   return
  }
  const [{openReview,reviewTheme}]=await Promise.all([import('./smart/picker'),names])
  const state=snapshot()
  if(!card&&!state.edits&&Object.keys(preview.proposal.draft).length)state.base=await cardFor(p,reviewTheme(preview,state.look.selection.theme))
  if(view!=='viewer'||root.dataset.previewStatus==='loading')return
  current?.close()
  openReview(state,scenes.length===2,applyMatch,preview,card)
 }finally{matchButton.disabled=false;queueMicrotask(followMatch)}
}
function followMatch(){
 const hash=location.hash
 if(hash!=='#agent'&&hash!=='#claude'&&hash!=='#brief'&&!hash.startsWith('#match?'))return
 if(view!=='viewer'||bootUnrevealed||previewPhase==='loading'||matchButton.disabled)return
 const url=new URL(location.href);url.hash=''
 history.replaceState(history.state,'',url)
 void launchMatch(hash)
}
matchButton.addEventListener('click',()=>void launchMatch())
window.addEventListener('hashchange',followMatch)
async function link(spec:MatchSpec){
 const {matchLink}=await import('./smart/route')
 return matchLink(location.href,spec)
}
Object.assign(window,{ForkCard:Object.freeze({
 async render(spec:MatchSpec,local?:LocalCard){return (await import('./smart/proof')).renderProof(p,spec,local)},
 async catalog(){return (await import('./smart/route')).catalogueData()},
 link,
 async preview(spec:MatchSpec,local?:LocalCard){
  const hash=new URL(await link(spec)).hash
  const card=local===undefined?undefined:(await import('./smart/local-card')).localCard(local)
  if(view!=='viewer'||bootUnrevealed||previewPhase==='loading'||matchButton.disabled)throw Error('Card viewer is not ready')
  await launchMatch(hash,card)
 }
})})
id('boot-retry').addEventListener('click',requestPreview)

requestPreview()
window.addEventListener('pagehide',e=>{if(!(e as PageTransitionEvent).persisted){previewQueue.close();cancelColdWork?.();if(loadingTimer!==undefined)window.clearTimeout(loadingTimer);for(const s of scenes)s.dispose()}})

}
}
