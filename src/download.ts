import type { Locale, Profile, OwnerContext } from './config'
import { profileForLocale, githubProfileDestination } from './config'
import { copy } from './locales/strings'
import { cardPageUrl, cardQrTarget, readExportOptions, readExportFinish } from './export-route'
import { drawCardQr, qrPigments, PAPER_QR_PALETTE } from './card-qr'
import { stackCardFaces } from './card-export'
import { fallbackArt } from './fallback'
import type { Selections } from './settings-state'
import { prepareCardFonts } from './card-fonts'
import { QR } from './card-layout'
import { drawCard,drawQrCaption } from './card-print'
import { siteCopy } from './site-copy'
import { previewMessage } from './preview-copy'
import { openPage, pageLink, solidLink } from './site/page'
import { label } from './site/words'
import { announce } from './site/announce'
import { icons } from './site/shell'
import { assertRenderedContext } from './cold-start'
type Side='front'|'back'
type Palette={ink:string;accent:string;background:string}
const W=1500,H=900
const paperPalette={...PAPER_QR_PALETTE,accent:'#a77a49'}
function createCanvas(){const c=document.createElement('canvas');c.width=W;c.height=H;return c}
async function svgArtwork(side:Side){
 const svg=fallbackArt(side)
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}))
 try{const img=new Image();img.src=url;await img.decode();return img}finally{URL.revokeObjectURL(url)}
}
async function captureArt(selection:Selections,step:(done:number)=>void){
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
    scene=createPaperScene(c,side,assets,{width:W,height:H})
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
function compose(side:Side,art:CanvasImageSource,palette:Palette,profile:Profile,locale:Locale,qr:string|null){
 const c=createCanvas(),ctx=c.getContext('2d')
 if(!ctx)throw Error('Canvas unavailable')
 ctx.fillStyle=palette.background;ctx.fillRect(0,0,W,H);ctx.drawImage(art,0,0,W,H)
 drawCard(ctx,side,profile,locale,palette,document.documentElement.dataset.textFinish||'ink')
 if(side==='back'&&qr){
  // Drawn four times as large, in whole pixels, so that it fills its square exactly as on the live card.
  const bitmap=document.createElement('canvas');drawCardQr(bitmap,qr,4*QR.size,palette)
  ctx.imageSmoothingQuality='high';ctx.drawImage(bitmap,QR.left,QR.top,QR.size,QR.size)
  drawQrCaption(ctx,locale,qrPigments(palette).ink)
 }
 return c
}
function toPng(canvas:HTMLCanvasElement){return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG conversion failed')),'image/png'))}
export async function renderCardFaces(profile:Profile,href:string,step:(done:number)=>void=()=>{}){
 const query=new URL(href).searchParams
 const {selection,locale}=readExportOptions(profile,query),finish=readExportFinish(profile,query)
 document.documentElement.dataset.textFinish=finish
 const {cardFor}=await import('./assets/loader'),card=await cardFor(profile,selection.theme)
 await prepareCardFonts(card,locale);step(.15)
 const {sources,palette,fallback}=await captureArt(selection,step)
 const qr=cardQrTarget(href,selection,profile,locale,finish)
 const front=compose('front',sources[0],palette,card,locale,qr)
 const rear=compose('back',sources[1],palette,card,locale,qr)
 return {front,rear,fallback,card}
}
export async function mountDownload(mount:HTMLElement,profile:Profile,href:string,ownerContext:OwnerContext){
 const {selection,locale}=readExportOptions(profile,new URL(href).searchParams),words=siteCopy[locale]
 const finish=readExportFinish(profile,new URL(href).searchParams)
 document.documentElement.dataset.textFinish=finish
 // Interactive return uses the same public preview design and locale.
 const back=cardPageUrl(href,selection,locale,finish),other=new URL(href)
 if(other.searchParams.get('view')==='showcase'){
  other.searchParams.set('view','download')
  const {mountShowcase}=await import('./showcase');await mountShowcase(mount,{locale,selection,back,save:other.href},step=>renderCardFaces(profile,href,step));return
 }
 other.searchParams.set('view','showcase')
 document.title=words.save+' | ForkCard'
 const github=githubProfileDestination({githubOwner:profile.githubOwner},ownerContext)
 const page=openPage(mount,{kind:'save',locale,selection,title:words.saveTitle,text:lang=>siteCopy[lang].saveText,back,links:[{href:other.href,label:lang=>siteCopy[lang].showcase,icon:icons.photo}]})
 page.say(lang=>siteCopy[lang].rendering)
 try{
  const {front,rear,fallback,card}=await renderCardFaces(profile,href,page.progress),{name}=profileForLocale(card,locale)
  document.title=name+' · '+words.save+' | ForkCard'
  const canvas=stackCardFaces(front,rear)
  const blob=await toPng(canvas),file=new File([blob],'forkcard-front-back.png',{type:'image/png'})
  const url=URL.createObjectURL(blob),img=document.createElement('img')
  img.src=url;img.width=W;img.height=2*H;img.alt=name+': '+copy[locale].front+' / '+copy[locale].back;img.draggable=false
  const download=solidLink(lang=>siteCopy[lang].download,locale,icons.save)
  download.download=file.name;download.href=url;page.acts.append(download)
  if(typeof navigator.canShare==='function'&&navigator.canShare({files:[file]})){
   const share=document.createElement('button');share.type='button';share.className='btn';share.innerHTML=icons.share;share.append(label(lang=>siteCopy[lang].share,locale))
   share.addEventListener('click',()=>{navigator.share({files:[file]}).catch(()=>{/* user cancelled or OS share unavailable */})})
   page.acts.append(share)
  }
  if(github)page.acts.append(pageLink(github,'GitHub','',true))
  page.progress(1);await img.decode().catch(()=>{});page.show(img);announce(locale,'ready')
  window.addEventListener('pagehide',event=>{if(!(event as PageTransitionEvent).persisted)URL.revokeObjectURL(url)},{once:true})
  if(fallback)page.note(lang=>previewMessage(lang,'fallback'))
 }catch(error){page.say(lang=>siteCopy[lang].failed,true);console.error(error)}
}
