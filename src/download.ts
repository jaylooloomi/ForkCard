import './download.css'
import type { Locale, Profile, OwnerContext } from './config'
import { profileForLocale, githubProfileDestination, safeHttpsUrl } from './config'
import { copy } from './locales/strings'
import { cardQrTarget, readExportOptions } from './export-route'
import { drawCardQr, drawQrTileFrame } from './card-qr'
import { stackCardFaces } from './card-export'
import { fallbackArt } from './fallback'
import type { Selections } from './settings-state'
type Side='front'|'back'
type Palette={ink:string;accent:string;background:string}
const W=1500,H=900
const serif="Georgia,'Noto Serif CJK TC','Noto Serif CJK JP','Noto Serif CJK KR','Noto Serif TC',serif"
const sans="system-ui,'Noto Sans CJK TC','Noto Sans CJK JP','Noto Sans CJK KR',sans-serif"
const paperPalette={ink:'#392b1f',accent:'#a77a49',background:'#f4e5d0'}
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
function fitLine(ctx:CanvasRenderingContext2D,value:string,x:number,y:number,width:number,size:number,weight=600,font=serif,lineHeight=1.2){
 if(!value)return 0
 while(size>12){ctx.font=weight+' '+size+'px '+font;if(ctx.measureText(value).width<=width)break;size--}
 ctx.fillText(value,x,y,width);return size*lineHeight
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
 ctx.textBaseline='top';ctx.fillStyle=palette.ink
 const divider=(y:number)=>{ctx.fillStyle=palette.accent;ctx.fillRect(x,y,139,4);ctx.fillStyle=palette.ink}
 if(side==='front'){
  let y=108
  y+=fitLine(ctx,info.name,x,y,max,info.name.length>16?84:98,400,serif,1.08)
  if(info.alternateName)y+=fitLine(ctx,info.alternateName,x,y,max,info.alternateName.length>12?39:46,400,sans)
  y+=33;divider(y);y+=25
  y+=fitLine(ctx,info.title,x,y,max,info.title.length>12?40:46,600,sans)
  fitLine(ctx,info.company,x,y+8,max,info.company.length>16?35:38,400,sans)
 }else{
  let y=77
  const headline=info.headline||copy[locale].profile
  y+=fitLine(ctx,headline,x,y,max,headline.length>20?58:65,400,serif,1.12)
  y+=15;divider(y);y+=19
  y+=fitParagraph(ctx,info.tagline||'',x,y,max,(info.tagline||'').length>45?34:36,2,400,sans)
  y+=16
  for(const area of (info.expertise||[]).filter(x=>typeof x==='string'&&x.trim()).slice(0,3)){
   y+=fitLine(ctx,area,x,y,max,32,500,sans)+8
  }
  const links=(profile.links||[]).filter(link=>safeHttpsUrl(link.url)&&link.label).slice(0,3)
  if(links.length)fitLine(ctx,links.map(link=>link.label).join(' · '),x,y+12,max,25,600,sans)
  if(qr){
   const bitmap=document.createElement('canvas');drawCardQr(bitmap,qr,300)
   const q=bitmap.width,qrX=W-105-q,qrY=70
   drawQrTileFrame(ctx,qrX-11,qrY-11,q+22,q+43,1.7)
   ctx.imageSmoothingEnabled=false;ctx.drawImage(bitmap,qrX,qrY,q,q);ctx.imageSmoothingEnabled=true
   ctx.fillStyle='#392b1f';ctx.font='600 19px '+sans;ctx.textAlign='center'
   ctx.fillText(copy[locale].qr,qrX+q/2,qrY+q+5,q);ctx.textAlign='left'
  }
 }
 return c
}
function toPng(canvas:HTMLCanvasElement){return new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG conversion failed')),'image/png'))}
export async function mountDownload(mount:HTMLElement,profile:Profile,href:string,ownerContext:OwnerContext){
 const {selection,locale}=readExportOptions(profile,new URL(href).searchParams),t=labels[locale]
 document.documentElement.lang=locale;document.documentElement.dataset.download='true'
 document.title=profileForLocale(profile,locale).name+' · '+t[0]
 const page=document.createElement('main');page.className='download-page'
 const title=document.createElement('h1');title.textContent=t[0]
 const directions=document.createElement('p');directions.textContent=t[4]
 const status=document.createElement('p');status.setAttribute('role','status');status.textContent='…'
 const cards=document.createElement('div');cards.className='download-cards'
 const nav=document.createElement('nav'),back=document.createElement('a'),u=new URL(href);u.search='';u.hash=''
 // Interactive return uses the same public preview design and locale.
 u.searchParams.set('preview','1');u.searchParams.set('material',selection.material);u.searchParams.set('theme',selection.theme);u.searchParams.set('effect',selection.effect);u.searchParams.set('l',locale)
 back.href=u.href;back.textContent=t[6];nav.append(back)
 const github=githubProfileDestination({githubOwner:profile.githubOwner},ownerContext)
 if(github){const a=document.createElement('a');a.href=github;a.textContent='GitHub';a.rel='noopener noreferrer';a.target='_blank';nav.append(a)}
 page.append(title,directions,status,cards,nav);mount.replaceChildren(page)
 try{
  await document.fonts.ready
  const {sources,palette,fallback}=await captureArt(selection)
  const qr=cardQrTarget(href,selection,profile,locale)
  const front=compose('front',sources[0],palette,profile,locale,qr)
  const rear=compose('back',sources[1],palette,profile,locale,qr)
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
