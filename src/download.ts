import type { Locale, Profile, OwnerContext } from './config'
import { profileForLocale, githubProfileDestination } from './config'
import { readEdits, withEdits } from './card-edits'
import { FULL_STRENGTH } from './effect-strength'
import type { TextFinish } from './text-finish'
import { copy } from './locales/strings'
import { cardDownloadUrl, cardPageUrl, cardQrTarget, readExportOptions, readExportFinish, readExportStrength } from './export-route'
import { drawCardQr, qrPigments, PAPER_QR_PALETTE } from './card-qr'
import { stackCardFaces } from './card-export'
import { fallbackArt } from './fallback'
import type { Selections } from './settings-state'
import { loadWritingFonts, prepareCardFonts } from './card-fonts'
import { QR } from './card-layout'
import { drawCard,drawQrCaption } from './card-print'
import { siteCopy } from './site-copy'
import { editorCopy } from './editor-copy'
import { lay } from './site/words'
import { previewMessage } from './preview-copy'
import { openPage } from './site/page'
import { announce } from './site/announce'
import { icons } from './site/shell'
import { assertRenderedContext } from './cold-start'
type Side='front'|'back'
type Palette={ink:string;accent:string;background:string}
/** Everything about a card but its words. */
export type Look={selection:Selections;finish:TextFinish;strength:number}
export type Faces={front:HTMLCanvasElement;rear:HTMLCanvasElement;/** The front without its words. */bare:CanvasImageSource;fallback:boolean;card:Profile}
const W=1500,H=900
const paperPalette={...PAPER_QR_PALETTE,accent:'#a77a49'}
function createCanvas(){const c=document.createElement('canvas');c.width=W;c.height=H;return c}
async function svgArtwork(side:Side){
 const svg=fallbackArt(side)
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}))
 try{const img=new Image();img.src=url;await img.decode();return img}finally{URL.revokeObjectURL(url)}
}
export async function captureArt({selection,strength}:Look,step:(done:number)=>void){
 const sources:HTMLCanvasElement[]=[]
 const palette:Palette={...paperPalette}
 const work=document.createElement('div')
 work.className='download-render-work';document.body.append(work)
 try{
  const test=document.createElement('canvas').getContext('webgl2')
  if(!test)throw Error('WebGL2 unavailable')
  test.getExtension('WEBGL_lose_context')?.loseContext()
  const [{loadAssets},{createPaperScene}]=await Promise.all([import('./assets/loader'),import('./scene')])
  const assets=await loadAssets(selection);step(.35)
  if(assets.materialId!==selection.material||assets.themeId!==selection.theme||assets.effectId!==selection.effect)throw Error('A selected asset did not load')
  for(const side of ['front','back'] as const){
   const c=document.createElement('canvas');work.append(c)
   let scene:ReturnType<typeof createPaperScene>|undefined
   try{
    scene=createPaperScene(c,side,{...assets,effectStrength:strength/FULL_STRENGTH},{width:W,height:H})
    if((assets.material&&!scene.renderedMaterial)||(assets.theme&&!scene.renderedTheme)||(assets.effect&&!scene.renderedEffect))throw Error('A selected asset could not render')
    await scene.prepare()
    scene.setMotion(false);scene.setActive(true);assertRenderedContext(c,true);sources.push(scene.capture())
    if(scene.palette)Object.assign(palette,scene.palette)
    step(side==='front'?.65:.9)
   }finally{scene?.dispose();c.remove()}
  }
  return {sources,palette,fallback:false}
 }catch(error){
  console.info('Card download uses the paper preview.',error)
  return {sources:await Promise.all([svgArtwork('front'),svgArtwork('back')]),palette:paperPalette,fallback:true}
 }finally{work.remove()}
}
export function compose(side:Side,art:CanvasImageSource,palette:Palette,profile:Profile,locale:Locale,finish:TextFinish,qr:string|null){
 const c=createCanvas(),ctx=c.getContext('2d')
 if(!ctx)throw Error('Canvas unavailable')
 ctx.fillStyle=palette.background;ctx.fillRect(0,0,W,H);ctx.drawImage(art,0,0,W,H)
 drawCard(ctx,side,profile,locale,palette,finish)
 if(side==='back'&&qr){
  // Drawn four times as large, in whole pixels, so that it fills its square exactly as on the live card.
  const bitmap=document.createElement('canvas');drawCardQr(bitmap,qr,4*QR.size,palette)
  ctx.imageSmoothingQuality='high';ctx.drawImage(bitmap,QR.left,QR.top,QR.size,QR.size)
  drawQrCaption(ctx,locale,qrPigments(palette).ink)
 }
 return c
}
function toPng(canvas:HTMLCanvasElement){return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG conversion failed')),'image/png'))}
/** Draws the faces of any look in any language. The picture is made once for a
 * look; another language only prints its own words over it. */
export function createStudio(profile:Profile,href:string){
 let art:{key:string;done:ReturnType<typeof captureArt>}|undefined
 const storage=(()=>{try{return localStorage}catch{return undefined}})(),edits=readEdits(storage,'forkcard:card:v1:'+new URL(href).pathname)
 const hash=new URL(href).hash
 async function cardWith(theme:string){
  const {cardFor}=await import('./assets/loader')
  if(hash.startsWith('#live?')){
   const {presentation}=await import('./smart/route')
   const design=presentation(hash)
   if(design){
    const {designEdits}=await import('./smart/local-card')
    const theme=design.look.selection.theme
    const base=await cardFor(profile,design.card?theme:edits?.theme??theme)
    if(design.card)await loadWritingFonts().catch(()=>{})
    return withEdits(base,designEdits(base,theme,design.locale,design.draft,edits,design.card))
   }
  }
  return edits?withEdits(await cardFor(profile,edits.theme),edits):cardFor(profile,theme)
 }
 return async function faces(look:Look,locale:Locale,step:(done:number)=>void=()=>{}):Promise<Faces>{
  document.documentElement.dataset.textFinish=look.finish
  const [card]=await Promise.all([cardWith(look.selection.theme),edits?loadWritingFonts().catch(()=>{}):null])
  await prepareCardFonts(card,locale);step(.15)
  const key=JSON.stringify([look.selection,look.strength])
  if(art?.key!==key)art={key,done:captureArt(look,step)}
  const {sources,palette,fallback}=await art.done
  const qr=cardQrTarget(href,look.selection,card,locale,look.finish,look.strength)
  const front=compose('front',sources[0],palette,card,locale,look.finish,qr)
  const rear=compose('back',sources[1],palette,card,locale,look.finish,qr)
  return {front,rear,bare:sources[0],fallback,card}
 }
}
function readLook(profile:Profile,href:string){
 const query=new URL(href).searchParams,{selection,locale}=readExportOptions(profile,query)
 return {locale,look:{selection,finish:readExportFinish(profile,query),strength:readExportStrength(profile,query)}}
}
export async function renderCardFaces(profile:Profile,href:string,step?:(done:number)=>void){
 const {look,locale}=readLook(profile,href);return createStudio(profile,href)(look,locale,step)
}
export async function mountDownload(mount:HTMLElement,profile:Profile,href:string,ownerContext:OwnerContext){
 const {look,locale:first}=readLook(profile,href),faces=createStudio(profile,href)
 /** The addresses of the card itself, of its two pages and of this one. */
 const lead=({selection,finish,strength}:Look,locale:Locale)=>{
  const hash=new URL(href).hash
  const live=hash.startsWith('#live?')&&selection.theme===look.selection.theme&&selection.material===look.selection.material&&selection.effect===look.selection.effect&&locale===first?hash:''
  const at=(view:string)=>{const url=new URL(cardDownloadUrl(href,selection,profile,locale,finish,strength)??href);url.searchParams.set('view',view);url.hash=live;return url.href}
  // Interactive return uses the same public preview design and locale.
  return {back:live?new URL(live,new URL('./',href)).href:cardPageUrl(href,selection,locale,finish,strength),save:at('download'),showcase:at('showcase')}
 }
 const keep=(locale:Locale)=>{try{localStorage.setItem('vibe-locale',locale)}catch{/* it is still in the address */}}
 if(new URL(href).searchParams.get('view')==='showcase'){
  const {mountShowcase}=await import('./showcase');await mountShowcase(mount,{locale:first,look,lead,keep,faces});return
 }
 let locale=first,version=0,url='',file:File|undefined
 const links=lead(look,locale)
 const page=openPage(mount,{kind:'save',locale,selection:look.selection,title:lang=>siteCopy[lang].saveTitle,text:lang=>siteCopy[lang].saveText,back:links.back,links:[{href:links.showcase,label:lang=>siteCopy[lang].showcase,icon:icons.photo}],speak:next=>{
  if(next===locale)return
  locale=next;keep(next);page.setLocale(next);resetLink()
  const links=lead(look,next);page.lead(links.back,[links.showcase]);history.replaceState(history.state,'',links.save);void print()
 }})
 const img=document.createElement('img');img.width=W;img.height=2*H;img.draggable=false
 const download=page.link(lang=>siteCopy[lang].download,'',icons.save,true)
 const linkWords=(lang:Locale)=>[siteCopy[lang].copyLink,editorCopy[lang].copied]
 const copyLink=page.button(linkWords,icons.link)
 copyLink.id='copy-card-link'
 const label=copyLink.querySelector<HTMLElement>('.words')!
 label.setAttribute('aria-live','polite')
 let restore=0,attempt=0
 function resetLink(){
  ++attempt;clearTimeout(restore)
  lay(label,linkWords,locale)
 }
 copyLink.addEventListener('click',async()=>{
  const current=++attempt,link=lead(look,locale).back
  clearTimeout(restore)
  try{
   await navigator.clipboard.writeText(link)
   if(current!==attempt)return
   lay(label,linkWords,locale,1)
   restore=window.setTimeout(resetLink,2000)
  }catch{
   if(current!==attempt)return
   resetLink()
   const dialog=document.createElement('dialog'),field=document.createElement('input'),close=document.createElement('button')
   dialog.className='link-dialog'
   dialog.setAttribute('aria-label',siteCopy[locale].copyLink)
   field.readOnly=true;field.value=link;field.setAttribute('aria-label',siteCopy[locale].copyLink)
   field.onclick=()=>field.select()
   close.type='button';close.textContent=siteCopy[locale].done;close.onclick=()=>dialog.close()
   dialog.append(siteCopy[locale].copyLink,field,close);dialog.onclose=()=>dialog.remove()
   mount.append(dialog);dialog.showModal();field.select()
  }
 })
 const share=page.button(lang=>siteCopy[lang].share,icons.share)
 share.addEventListener('click',()=>{if(file)navigator.share({files:[file]}).catch(()=>{/* user cancelled or OS share unavailable */})})
 const github=githubProfileDestination({githubOwner:profile.githubOwner},ownerContext)
 page.acts.append(download,copyLink)
 if(github){const link=page.link(()=>'GitHub',github);link.target='_blank';link.rel='noopener noreferrer';page.acts.append(link)}
 async function print(){
  const token=++version
  download.removeAttribute('href');download.setAttribute('aria-disabled','true');share.disabled=true
  document.title=siteCopy[locale].save+' | ForkCard'
  page.wait();page.say(lang=>siteCopy[lang].rendering)
  try{
   const {front,rear,fallback,card}=await faces(look,locale,done=>{if(token===version)page.progress(done)})
   if(token!==version)return
   const blob=await toPng(stackCardFaces(front,rear)),next=URL.createObjectURL(blob),before=url
   if(token!==version){URL.revokeObjectURL(next);return}
   const {name}=profileForLocale(card,locale)
   document.title=name+' · '+siteCopy[locale].save+' | ForkCard'
   url=next;file=new File([blob],'forkcard-front-back.png',{type:'image/png'})
   img.src=url;img.alt=name+': '+copy[locale].front+' / '+copy[locale].back
   download.download=file.name;download.href=url;download.removeAttribute('aria-disabled')
   if(!share.parentNode&&navigator.canShare?.({files:[file]}))copyLink.after(share)
   share.disabled=false
   page.progress(1);await img.decode().catch(()=>{});if(before)URL.revokeObjectURL(before)
   if(token!==version)return
   page.show(img);announce(locale,'ready');page.note(fallback?lang=>previewMessage(lang,'fallback'):undefined)
  }catch(error){if(token===version)page.say(lang=>siteCopy[lang].failed,true);console.error(error)}
 }
 window.addEventListener('pagehide',event=>{if(!(event as PageTransitionEvent).persisted)URL.revokeObjectURL(url)},{once:true})
 await print()
}
