import type { Locale } from './config'
import type { Faces, Look } from './download'
import floatingUrl from './assets/showcase/floating.webp'
import stackedUrl from './assets/showcase/stacked.webp'
import handheldUrl from './assets/showcase/handheld.webp'
import marbleUrl from './assets/showcase/marble.webp'
const photoUrl={floating:floatingUrl,stacked:stackedUrl,handheld:handheldUrl,marble:marbleUrl} as const
import { showcaseCopy } from './showcase-copy'
import { siteCopy } from './site-copy'
import { installLooks } from './site/looks'
import { openPage } from './site/page'
import { icons } from './site/shell'
import { announce } from './site/announce'
import { renderShowcase, showcasePresets, SHOWCASE_WIDTH, SHOWCASE_HEIGHT, type ShowcasePreset } from './showcase-render'
/** Prints of one card: a look in one language. */
type Batch={faces:Faces;prints:Map<ShowcasePreset,Promise<string>>;urls:string[]}
type Options={locale:Locale;look:Look;lead:(look:Look,locale:Locale)=>{back:string;save:string;showcase:string};keep:(locale:Locale)=>void;faces:(look:Look,locale:Locale,step:(done:number)=>void)=>Promise<Faces>}
/** The showroom: any of the ready-made looks, in any language, photographed in one of four places. */
export async function mountShowcase(mount:HTMLElement,{locale,look,lead,keep,faces}:Options){
 const links=lead(look,locale)
 const page=openPage(mount,{kind:'showcase',locale,selection:look.selection,title:lang=>siteCopy[lang].showTitle,text:lang=>siteCopy[lang].showText,back:links.back,links:[{href:links.save,label:lang=>siteCopy[lang].save,icon:icons.save}],speak:next=>{
  if(next===locale)return
  locale=next;keep(next);page.setLocale(next);looks.setLocale(next);follow();void shoot(false)
 }})
 const failed=(error:unknown)=>{page.say(lang=>siteCopy[lang].failed,true);console.error(error)}
 const image=document.createElement('img');image.width=SHOWCASE_WIDTH;image.height=SHOWCASE_HEIGHT;image.draggable=false
 const download=page.link(lang=>siteCopy[lang].download,'',icons.save,true)
 let batch:Batch|undefined,version=0,selected:ShowcasePreset='floating',setting=false
 const buttons=new Map<ShowcasePreset,HTMLButtonElement>(),frames=new Map<ShowcasePreset,HTMLCanvasElement>(),photos=new Map<ShowcasePreset,Promise<HTMLImageElement>>()
 page.scenes.setAttribute('role','group');page.name(page.scenes,lang=>siteCopy[lang].showcase);page.scenes.removeAttribute('title');page.scenes.hidden=false
 for(const preset of showcasePresets){
  const b=document.createElement('button'),picture=document.createElement('canvas')
  b.type='button';b.className='scene';b.dataset.preset=preset;picture.className='scene-picture';picture.width=330;picture.height=220;picture.setAttribute('aria-hidden','true')
  b.append(picture,page.words(lang=>showcaseCopy[lang].presets[preset]));b.disabled=true;b.setAttribute('aria-pressed',String(selected===preset));b.addEventListener('click',()=>{void choose(preset)})
  buttons.set(preset,b);frames.set(preset,picture);page.scenes.append(b)
  void scenery(preset).then(photo=>small(preset,photo)).catch(()=>{})
 }
 const looks=installLooks(page.looks,look,locale,next=>{look=next;void page.dress(next.selection);follow();void shoot(true)})
 /** The address, the way back and the save page always mean the card in the picture. */
 function follow(){const links=lead(look,locale);page.lead(links.back,[links.save]);history.replaceState(history.state,'',links.showcase);document.title=siteCopy[locale].showcase+' | ForkCard'}
 function scenery(preset:ShowcasePreset){
  const before=photos.get(preset);if(before)return before
  const next=(async()=>{const photo=new Image();photo.src=photoUrl[preset];await photo.decode();return photo})()
  photos.set(preset,next);next.catch(()=>photos.delete(preset));return next
 }
 /** A clean reduction for the frame of a scene; the browser's own skips pixels. */
 async function small(preset:ShowcasePreset,source:ImageBitmapSource){
  const picture=frames.get(preset)!,bitmap=await createImageBitmap(source,{resizeWidth:picture.width,resizeHeight:picture.height,resizeQuality:'high'})
  picture.getContext('2d')?.drawImage(bitmap,0,0);bitmap.close()
 }
 /** Every scene is photographed once for each card; its frame then shows the real one. */
 function print(preset:ShowcasePreset,of:Batch){
  const {prints}=of,before=prints.get(preset);if(before)return before
  const next=(async()=>{
   const photo=await scenery(preset),c=renderShowcase(of.faces.front,of.faces.rear,preset,undefined,photo)
   const blob=await new Promise<Blob>((resolve,reject)=>c.toBlob(v=>v?resolve(v):reject(Error('PNG conversion failed')),'image/png'))
   if(of===batch)await small(preset,c).catch(()=>{})
   const url=URL.createObjectURL(blob);of.urls.push(url);return url
  })()
  prints.set(preset,next);next.catch(()=>prints.delete(preset))
  return next
 }
 async function choose(preset:ShowcasePreset){
  selected=preset
  for(const [key,b] of buttons)b.setAttribute('aria-pressed',String(key===selected))
  // While a card is being made, its picture is taken in the chosen place as soon as it is there.
  if(!batch||setting)return
  const token=++version,of=batch
  page.wait()
  // Yield once so the chosen frame is marked before the picture is computed.
  await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
  if(token!==version)return
  try{
   const url=await print(preset,of)
   if(token!==version)return
   image.src=url;image.alt=showcaseCopy[locale].presets[preset];await image.decode().catch(()=>{})
   if(token!==version)return
   download.href=url;download.download='forkcard-showcase-'+preset+'.png';if(!download.parentNode)page.acts.append(download)
   page.progress(1);page.show(image);announce(locale,'ready')
  }catch(error){if(token===version)failed(error)}
 }
 /** Takes new pictures. In another language the art stays and only the words are printed again. */
 async function shoot(anew:boolean){
  const token=++version;setting=true
  page.wait(anew);if(anew){page.progress(0);page.say(lang=>siteCopy[lang].shooting)}
  try{
   const next=await faces(look,locale,done=>{if(token===version&&anew)page.progress(done)})
   if(token!==version)return
   const former=batch,of:Batch={faces:next,prints:new Map(),urls:[]};batch=of;setting=false
   page.note(next.fallback?lang=>showcaseCopy[lang].fallback:undefined);looks.own(next.bare)
   for(const b of buttons.values())b.disabled=false
   await choose(selected)
   if(of!==batch)return
   for(const url of former?.urls??[])URL.revokeObjectURL(url)
   for(const preset of showcasePresets){await new Promise(resolve=>setTimeout(resolve,60));if(of!==batch||setting)return;await print(preset,of).catch(()=>{})}
  }catch(error){if(token===version){setting=false;failed(error)}}
 }
 window.addEventListener('pagehide',event=>{if(!(event as PageTransitionEvent).persisted)for(const url of batch?.urls??[])URL.revokeObjectURL(url)},{once:true})
 document.title=siteCopy[locale].showcase+' | ForkCard'
 await shoot(true)
}
