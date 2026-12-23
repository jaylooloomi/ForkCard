import './download.css'
import type { Locale, Profile, OwnerContext } from './config'
import { profileForLocale, githubProfileDestination, safeHttpsUrl } from './config'
import { copy } from './locales/strings'
import { cardQrTarget, readExportOptions, readExportFinish } from './export-route'
import { drawCardQr, qrPigments, PAPER_QR_PALETTE } from './card-qr'
import { stackCardFaces } from './card-export'
import { fallbackArt } from './fallback'
import type { Selections } from './settings-state'
import { cardTypography,prepareCardFonts,isCjkCard } from './card-fonts'
import { showcaseCopy } from './showcase-copy'
import { paintFinishedText,paintFinishedRule } from './card-finish'
import { drawContactBlock, CONTACT_LAYOUT } from './contact-card'
type Side='front'|'back'
type Palette={ink:string;accent:string;background:string}
const W=1500,H=900
const serif=cardTypography('en').serif
const paperPalette={...PAPER_QR_PALETTE,accent:'#a77a49'}
const labels:Record<Locale,[string,string,string,string,string,string,string,string]>={
 'zh-TW':['儲存名片','正面','背面','下載 PNG','上方正面、下方背面；長按這一張圖片即可儲存到相簿。','此裝置無法呈現選定的 3D 材質；以下為紙雕預覽。','返回互動名片','分享 / 儲存'],
 en:['Save business card','Front','Back','Download PNG','Front above, back below. Touch and hold this single image to save it to Photos.','The selected 3D artwork could not render on this device; showing the paper preview.','Open interactive card','Share / save'],
 ja:['名刺を保存','表面','裏面','PNGを保存','上が表面、下が裏面。この1枚の画像を長押しして写真に保存できます。','選択した3D素材を描画できないため、紙のプレビューを表示します。','名刺を開く','共有・保存'],
 ko:['명함 저장','앞면','뒷면','PNG 다운로드','위는 앞면, 아래는 뒷면입니다. 이 이미지 한 장을 길게 눌러 사진에 저장하세요.','선택한 3D 소재를 표시할 수 없어 종이 미리보기를 표시합니다.','명함 열기','공유 / 저장'],
 de:['Visitenkarte speichern','Vorderseite','Rückseite','PNG laden','Vorderseite oben, Rückseite unten. Dieses eine Bild gedrückt halten, um es in Fotos zu speichern.','Die gewählte 3D-Ansicht ist nicht verfügbar; Papiervorschau.','Interaktive Karte öffnen','Teilen / speichern'],
 fr:['Enregistrer la carte','Recto','Verso','Télécharger PNG','Recto en haut, verso en bas. Maintenez cette image unique pour l’enregistrer dans Photos.','Le rendu 3D sélectionné est indisponible ; aperçu papier.','Ouvrir la carte interactive','Partager / enregistrer'],
 es:['Guardar tarjeta','Anverso','Reverso','Descargar PNG','Anverso arriba, reverso abajo. Mantén pulsada esta única imagen para guardarla en Fotos.','El diseño 3D elegido no está disponible; vista de papel.','Abrir tarjeta interactiva','Compartir / guardar'],
 pt:['Guardar cartão','Frente','Verso','Baixar PNG','Frente em cima, verso embaixo. Mantenha esta única imagem pressionada para guardar nas Fotos.','O desenho 3D selecionado está indisponível; prévia em papel.','Abrir cartão interativo','Partilhar / guardar']
}
function createCanvas(){const c=document.createElement('canvas');c.width=W;c.height=H;return c}
function fitLine(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,width:number,size:number,weight=600,font=serif,lineHeight=1.2,
 track=0,paint?:(text:string,x:number,y:number,width:number,size:number)=>void){
 if(!value)return 0
 ctx.save()
 try{
  while(size>12){
   ctx.font=weight+' '+size+'px '+font
   if('letterSpacing' in ctx)ctx.letterSpacing=(track*size)+'px'
   if(ctx.measureText(value).width<=width)break;size--
  }
  if(paint)paint(value,x,y,width,size);else ctx.fillText(value,x,y,width)
  return size*lineHeight
 }finally{ctx.restore()}
}
function wrap(ctx:CanvasRenderingContext2D,value:string,width:number){
 const words=value.match(/\S+\s*|\s+/gu)||[],lines:string[]=[]
 let line=''
 for(const word of words){
  if(ctx.measureText(line+word).width<=width){line+=word;continue}
  if(line.trim()){lines.push(line.trim());line=''}
  if(ctx.measureText(word).width<=width){line=word;continue}
  for(const char of Array.from(word)){
   if(line&&ctx.measureText(line+char).width>width){lines.push(line.trim());line=''}
   line+=char
  }
 }
 if(line.trim())lines.push(line.trim())
 return lines
}
function fitParagraph(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,width:number,size:number,maxLines:number,weight=500,font=serif){
 if(!value)return 0
 let lines:string[]=[]
 for(;size>10;size--){ctx.font=weight+' '+size+'px '+font;lines=wrap(ctx,value,width);if(lines.length<=maxLines)break}
 const step=size*1.25
 for(const [i,line] of lines.entries())ctx.fillText(line,x,y+i*step,width)
 return lines.length*step
}
// Preserve the same 8pt-equivalent body size as the contact block.
function printBody(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,width:number,sans:string){
 if(!value)return 0
 ctx.save();ctx.font='400 '+CONTACT_LAYOUT.fontSize+'px '+sans
 const lines=wrap(ctx,value,width),step=CONTACT_LAYOUT.fontSize*CONTACT_LAYOUT.lineHeight
 lines.forEach((line,i)=>ctx.fillText(line,x,y+i*step))
 ctx.restore();return lines.length*step
}
async function svgArtwork(side:Side){
 const svg=fallbackArt(side)
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}))
 try{const img=new Image();img.src=url;await img.decode();return img}finally{URL.revokeObjectURL(url)}
}
async function captureArt(selection:Selections){
 const sources:HTMLCanvasElement[]=[]
 const palette:Palette={...paperPalette}
 const work=document.createElement('div')
 work.className='download-render-work';document.body.append(work)
 try{
  const test=document.createElement('canvas').getContext('webgl2')
  if(!test)throw Error('WebGL2 unavailable')
  test.getExtension('WEBGL_lose_context')?.loseContext()
  const [{loadAssets},{createPaperScene}]=await Promise.all([import('./assets/loader'),import('./scene')])
  const assets=await loadAssets(selection)
  if(assets.materialId!==selection.material||assets.themeId!==selection.theme||assets.effectId!==selection.effect)throw Error('A selected asset did not load')
  for(const side of ['front','back'] as const){
   const c=document.createElement('canvas');work.append(c)
   let scene:ReturnType<typeof createPaperScene>|undefined
   try{
    scene=createPaperScene(c,side,assets)
    if((assets.material&&!scene.renderedMaterial)||(assets.theme&&!scene.renderedTheme)||(assets.effect&&!scene.renderedEffect))throw Error('A selected asset could not render')
    scene.setMotion(false);scene.setActive(true);sources.push(scene.capture())
    if(scene.palette)Object.assign(palette,scene.palette)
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
 const info=profileForLocale(profile,locale),x=128,max=885
 const font=cardTypography(locale),serif=font.serif,sans=font.sans,cjk=isCjkCard(locale)
 const finish=document.documentElement.dataset.textFinish||'ink'
 ctx.textBaseline='top';ctx.fillStyle=palette.ink
 const hero=(value:string,px:number,py:number,w:number,sz:number)=>paintFinishedText(ctx,value,px,py,w,sz,finish,palette)
 const divider=(y:number)=>{paintFinishedRule(ctx,x,y,139,4,finish,palette);ctx.fillStyle=palette.ink}
 if(side==='front'){
  let y=93.6
  y+=fitLine(ctx,info.name,x,y,max,info.name.length>16?81:locale==='ja'?88:93,font.headingWeight,serif,cjk?1.18:1.10,font.headingTracking,hero)
  if(info.alternateName)y+=10.5+fitLine(ctx,info.alternateName,x,y+10.5,max,info.alternateName.length>12?39:42,400,sans)
  y+=24.75
  y+=fitLine(ctx,info.title,x,y,max,info.title.length>12?40:46,700,sans,1.21)
  y+=6.75+fitLine(ctx,info.company,x,y+6.75,max,info.company.length>16?35:38,400,sans,1.27)
  y+=24;paintFinishedRule(ctx,x,y,255,2.4,finish,palette);ctx.fillStyle=palette.ink;y+=3
  drawContactBlock(ctx,info,locale,x,y+CONTACT_LAYOUT.margin,CONTACT_LAYOUT.maxWidth,palette.ink,palette.accent,sans)
 }else{
  let y=77
  const headline=info.headline||copy[locale].profile
  y+=fitLine(ctx,headline,x,y,max,headline.length>20?58:68,font.headlineWeight,serif,cjk?1.18:1.14,font.headingTracking,hero)
  y+=15.75;paintFinishedRule(ctx,x,y,180,2.4,finish,palette);ctx.fillStyle=palette.ink;y+=14.7
  y+=printBody(ctx,info.tagline||'',x,y,max,sans)
  y+=15.75
  for(const area of (info.expertise||[]).filter(x=>typeof x==='string'&&x.trim()).slice(0,3)){
   ctx.fillStyle=palette.accent;ctx.fillRect(x,y+25.5,15.75,2);ctx.fillStyle=palette.ink
   y+=printBody(ctx,area,x+27,y,max-27,sans)+6.9
  }
  const links=(profile.links||[]).filter(link=>safeHttpsUrl(link.url)&&link.label).slice(0,3)
  if(links.length)fitLine(ctx,links.map(link=>link.label).join(' · '),x,y+12,max,25,600,sans)
  if(qr){
   const bitmap=document.createElement('canvas');drawCardQr(bitmap,qr,405,palette)
   const q=bitmap.width,qrX=W-67.5-q,qrY=58.5
   ctx.imageSmoothingEnabled=false;ctx.drawImage(bitmap,qrX,qrY,q,q);ctx.imageSmoothingEnabled=true
   ctx.fillStyle=qrPigments(palette).ink;ctx.font='500 19px '+sans;ctx.textAlign='center'
   ctx.fillText(copy[locale].qr,qrX+q/2,qrY+q+5,q);ctx.textAlign='left'
  }
 }
 return c
}
function toPng(canvas:HTMLCanvasElement){return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG conversion failed')),'image/png'))}
export async function renderCardFaces(profile:Profile,href:string){
 const query=new URL(href).searchParams
 const {selection,locale}=readExportOptions(profile,query),finish=readExportFinish(profile,query)
 document.documentElement.dataset.textFinish=finish
 await prepareCardFonts(profile,locale)
 const {sources,palette,fallback}=await captureArt(selection)
 const qr=cardQrTarget(href,selection,profile,locale,finish)
 const front=compose('front',sources[0],palette,profile,locale,qr)
 const rear=compose('back',sources[1],palette,profile,locale,qr)
 return {front,rear,fallback}
}
export async function mountDownload(mount:HTMLElement,profile:Profile,href:string,ownerContext:OwnerContext){
 const {selection,locale}=readExportOptions(profile,new URL(href).searchParams),t=labels[locale]
 const finish=readExportFinish(profile,new URL(href).searchParams)
 document.documentElement.dataset.textFinish=finish
 document.documentElement.lang=locale;document.documentElement.dataset.download='true'
 document.title=profileForLocale(profile,locale).name+' · '+t[0]
 const page=document.createElement('main');page.className='download-page'
 const title=document.createElement('h1');title.textContent=t[0]
 const directions=document.createElement('p');directions.textContent=t[4]
 const status=document.createElement('p');status.setAttribute('role','status');status.textContent='…'
 const cards=document.createElement('div');cards.className='download-cards'
 const nav=document.createElement('nav'),back=document.createElement('a'),u=new URL(href);u.search='';u.hash=''
 // Interactive return uses the same public preview design and locale.
 u.searchParams.set('preview','1');u.searchParams.set('material',selection.material);u.searchParams.set('theme',selection.theme);u.searchParams.set('effect',selection.effect);u.searchParams.set('l',locale);u.searchParams.set('finish',finish)
 if(new URL(href).searchParams.get('view')==='showcase'){
  const {mountShowcase}=await import('./showcase');await mountShowcase(mount,locale,u.href,()=>renderCardFaces(profile,href));return
 }
 back.href=u.href;back.textContent=t[6];nav.append(back)
 const showcase=document.createElement('a'),showcaseUrl=new URL(href);showcaseUrl.searchParams.set('view','showcase')
 showcase.href=showcaseUrl.href;showcase.textContent=showcaseCopy[locale].title;nav.append(showcase)
 const github=githubProfileDestination({githubOwner:profile.githubOwner},ownerContext)
 if(github){const a=document.createElement('a');a.href=github;a.textContent='GitHub';a.rel='noopener noreferrer';a.target='_blank';nav.append(a)}
 page.append(title,directions,status,cards,nav);mount.replaceChildren(page)
 try{
  const {front,rear,fallback}=await renderCardFaces(profile,href)
  const canvas=stackCardFaces(front,rear)
  const blob=await toPng(canvas),file=new File([blob],'forkcard-front-back.png',{type:'image/png'})
  const url=URL.createObjectURL(blob),fig=document.createElement('figure'),img=document.createElement('img')
  img.src=url;img.width=W;img.height=2*H;img.alt=t[1]+' / '+t[2];img.draggable=false
  const actions=document.createElement('figcaption'),download=document.createElement('a')
  download.download=file.name;download.href=url;download.textContent=t[3];actions.append(download)
  if(typeof navigator.canShare==='function'&&navigator.canShare({files:[file]})){
   const share=document.createElement('button');share.type='button';share.textContent=t[7]
   share.addEventListener('click',()=>{navigator.share({files:[file]}).catch(()=>{/* user cancelled or OS share unavailable */})})
   actions.append(share)
  }
  fig.append(img,actions);cards.append(fig)
  window.addEventListener('pagehide',event=>{if(!(event as PageTransitionEvent).persisted)URL.revokeObjectURL(url)},{once:true})
  status.textContent=fallback?t[5]:'';status.hidden=!fallback
 }catch(error){status.textContent='PNG unavailable · '+String(error);console.error(error)}
}
