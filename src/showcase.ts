import './showcase.css'
import type { Locale } from './config'
import floatingUrl from './assets/showcase/floating.webp'
import stackedUrl from './assets/showcase/stacked.webp'
import handheldUrl from './assets/showcase/handheld.webp'
import marbleUrl from './assets/showcase/marble.webp'
const photoUrl={floating:floatingUrl,stacked:stackedUrl,handheld:handheldUrl,marble:marbleUrl} as const
import { showcaseCopy } from './showcase-copy'
import { renderShowcase, showcasePresets, SHOWCASE_WIDTH, SHOWCASE_HEIGHT, type ShowcasePreset } from './showcase-render'
export type ShowcaseFaces={front:HTMLCanvasElement;rear:HTMLCanvasElement;fallback:boolean}
export async function mountShowcase(mount:HTMLElement,locale:Locale,returnUrl:string,makeFaces:()=>Promise<ShowcaseFaces>){
 const t=showcaseCopy[locale];document.documentElement.lang=locale;document.documentElement.dataset.download='true'
 document.title=t.title+' | ForkCard'
 const page=document.createElement('main');page.className='showcase-page'
 const heading=document.createElement('header'),eyebrow=document.createElement('span'),title=document.createElement('h1'),intro=document.createElement('p')
 eyebrow.textContent='FORK · CARD / STUDIO';title.textContent=t.title;intro.textContent=t.intro;heading.append(eyebrow,title,intro)
 const choices=document.createElement('div');choices.className='showcase-presets';choices.setAttribute('role','group');choices.setAttribute('aria-label',t.title)
 const status=document.createElement('p');status.setAttribute('role','status');status.textContent=t.loading
 const image=document.createElement('img');image.className='showcase-image';image.height=SHOWCASE_HEIGHT;image.width=SHOWCASE_WIDTH;image.hidden=true;image.draggable=false
 const actions=document.createElement('nav'),download=document.createElement('a'),back=document.createElement('a')
 download.className='showcase-download';download.textContent=t.download;download.download='forkcard-showcase.png';download.hidden=true
 back.textContent=t.back;back.href=returnUrl;actions.append(back,download)
 page.append(heading,choices,status,image,actions);mount.replaceChildren(page)
 let faces:ShowcaseFaces|undefined,version=0,blobUrl:string|undefined,selected:ShowcasePreset='floating'
 const buttons=new Map<ShowcasePreset,HTMLButtonElement>()
 for(const preset of showcasePresets){
  const b=document.createElement('button');b.type='button';b.textContent=t.presets[preset];b.dataset.preset=preset
  b.disabled=true;b.setAttribute('aria-pressed',String(selected===preset));b.addEventListener('click',()=>{void choose(preset)})
  buttons.set(preset,b);choices.append(b)
 }
 async function choose(preset:ShowcasePreset){
  if(!faces)return
  selected=preset;const token=++version
  for(const [key,b] of buttons)b.setAttribute('aria-pressed',String(key===selected))
  status.hidden=false;status.textContent=t.loading;download.hidden=true
  // Yield once so action state paints before the export rasterization.
  await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
  if(token!==version)return
  try{
   const photo=new Image();photo.src=photoUrl[preset];await photo.decode()
   if(token!==version)return
   const c=renderShowcase(faces.front,faces.rear,preset,undefined,photo)
   const blob=await new Promise<Blob>((resolve,reject)=>c.toBlob(v=>v?resolve(v):reject(Error('PNG conversion failed')),'image/png'))
   if(token!==version)return
   const url=URL.createObjectURL(blob),old=blobUrl;blobUrl=url
   image.src=url;image.alt=t.presets[preset];image.hidden=false
   download.href=url;download.download='forkcard-showcase-'+preset+'.png';download.hidden=false
   if(old)URL.revokeObjectURL(old)
   status.textContent=faces.fallback?t.fallback:'';status.hidden=!faces.fallback
  }catch(error){if(token===version){status.textContent=t.error;status.hidden=false;console.error(error)}}
 }
 try{faces=await makeFaces();for(const b of buttons.values())b.disabled=false;await choose(selected)}
 catch(error){status.textContent=t.error;console.error(error)}
 window.addEventListener('pagehide',event=>{if(!(event as PageTransitionEvent).persisted&&blobUrl)URL.revokeObjectURL(blobUrl)},{once:true})
}
