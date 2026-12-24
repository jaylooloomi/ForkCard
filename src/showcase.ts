import type { Locale } from './config'
import type { Selections } from './settings-state'
import floatingUrl from './assets/showcase/floating.webp'
import stackedUrl from './assets/showcase/stacked.webp'
import handheldUrl from './assets/showcase/handheld.webp'
import marbleUrl from './assets/showcase/marble.webp'
const photoUrl={floating:floatingUrl,stacked:stackedUrl,handheld:handheldUrl,marble:marbleUrl} as const
import { showcaseCopy } from './showcase-copy'
import { siteCopy } from './site-copy'
import { openPage, solidLink } from './site/page'
import { icons } from './site/shell'
import { label } from './site/words'
import { announce } from './site/announce'
import { renderShowcase, showcasePresets, SHOWCASE_WIDTH, SHOWCASE_HEIGHT, type ShowcasePreset } from './showcase-render'
export type ShowcaseFaces={front:HTMLCanvasElement;rear:HTMLCanvasElement;fallback:boolean}
export async function mountShowcase(mount:HTMLElement,{locale,selection,back,save}:{locale:Locale;selection:Selections;back:string;save:string},makeFaces:(step:(done:number)=>void)=>Promise<ShowcaseFaces>){
 const words=siteCopy[locale],names=showcaseCopy[locale].presets
 document.title=words.showcase+' | ForkCard'
 const page=openPage(mount,{kind:'showcase',locale,selection,title:words.showTitle,text:lang=>siteCopy[lang].showText,back,links:[{href:save,label:lang=>siteCopy[lang].save,icon:icons.save}]})
 page.say(lang=>siteCopy[lang].shooting)
 const failed=(error:unknown)=>{page.say(lang=>siteCopy[lang].failed,true);console.error(error)}
 const image=document.createElement('img');image.width=SHOWCASE_WIDTH;image.height=SHOWCASE_HEIGHT;image.draggable=false
 const download=solidLink(lang=>siteCopy[lang].download,locale,icons.save)
 let faces:ShowcaseFaces|undefined,version=0,selected:ShowcasePreset='floating'
 const buttons=new Map<ShowcasePreset,HTMLButtonElement>(),frames=new Map<ShowcasePreset,HTMLCanvasElement>(),prints=new Map<ShowcasePreset,Promise<string>>(),urls:string[]=[]
 page.scenes.setAttribute('role','group');page.scenes.setAttribute('aria-label',words.showcase);page.scenes.hidden=false
 for(const preset of showcasePresets){
  const b=document.createElement('button'),picture=document.createElement('canvas')
  b.type='button';b.className='scene';b.dataset.preset=preset;picture.className='scene-picture';picture.width=330;picture.height=220;picture.setAttribute('aria-hidden','true')
  b.append(picture,label(lang=>showcaseCopy[lang].presets[preset],locale));b.disabled=true;b.setAttribute('aria-pressed',String(selected===preset));b.addEventListener('click',()=>{void choose(preset)})
  buttons.set(preset,b);frames.set(preset,picture);page.scenes.append(b)
  void scenery(preset).then(photo=>small(preset,photo)).catch(()=>{})
 }
 async function scenery(preset:ShowcasePreset){const photo=new Image();photo.src=photoUrl[preset];await photo.decode();return photo}
 /** A clean reduction for the frame of a scene; the browser's own skips pixels. */
 async function small(preset:ShowcasePreset,source:ImageBitmapSource){
  const picture=frames.get(preset)!,bitmap=await createImageBitmap(source,{resizeWidth:picture.width,resizeHeight:picture.height,resizeQuality:'high'})
  picture.getContext('2d')?.drawImage(bitmap,0,0);bitmap.close()
 }
 /** Every scene is photographed once; its frame then shows the real card. */
 function print(preset:ShowcasePreset){
  const before=prints.get(preset);if(before)return before
  const next=(async()=>{
   const photo=await scenery(preset),c=renderShowcase(faces!.front,faces!.rear,preset,undefined,photo)
   const blob=await new Promise<Blob>((resolve,reject)=>c.toBlob(v=>v?resolve(v):reject(Error('PNG conversion failed')),'image/png'))
   await small(preset,c).catch(()=>{})
   const url=URL.createObjectURL(blob);urls.push(url);return url
  })()
  prints.set(preset,next);next.catch(()=>prints.delete(preset))
  return next
 }
 async function choose(preset:ShowcasePreset){
  if(!faces)return
  selected=preset;const token=++version
  for(const [key,b] of buttons)b.setAttribute('aria-pressed',String(key===selected))
  page.figure.setAttribute('aria-busy','true')
  // Yield once so the chosen frame is marked before the picture is computed.
  await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
  if(token!==version)return
  try{
   const url=await print(preset)
   if(token!==version)return
   image.src=url;image.alt=names[preset];await image.decode().catch(()=>{})
   if(token!==version)return
   download.href=url;download.download='forkcard-showcase-'+preset+'.png';if(!download.parentNode)page.acts.append(download)
   page.progress(1);page.show(image);announce(locale,'ready')
  }catch(error){if(token===version)failed(error)}
 }
 try{
  faces=await makeFaces(page.progress);if(faces.fallback)page.note(lang=>showcaseCopy[lang].fallback)
  for(const b of buttons.values())b.disabled=false
  await choose(selected)
  for(const preset of showcasePresets){await new Promise(resolve=>setTimeout(resolve,60));await print(preset).catch(()=>{})}
 }catch(error){failed(error)}
 window.addEventListener('pagehide',event=>{if(!(event as PageTransitionEvent).persisted)for(const url of urls)URL.revokeObjectURL(url)},{once:true})
}
