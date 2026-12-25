import test from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {cardDownloadUrl, cardPageUrl, cardQrTarget, readExportOptions, readExportFinish, readExportStrength} from '../src/export-route.ts'
import {normalizeSelection} from '../src/settings-state.ts'
import {drawCardQr,qrPigments,PAPER_QR_PALETTE} from '../src/card-qr.ts'
import jsQR from 'jsqr'
const profile={material:'paper-studio',theme:'ai-robots',effect:'none',locale:'en' as const,qrUrl:''}
const base=normalizeSelection(profile)
const page='https://fork-owner.github.io/their-card/?private=ignored#old'
test('copy link opens the interactive card in the current language with only public design fields',()=>{
 const source='https://fork-owner.github.io/their-card/?view=download&m=58&t=53&e=59&l=ja&f=3&s=70&draft=private#secret'
 const query=new URL(source).searchParams
 const {selection}=readExportOptions(profile,query)
 const link=new URL(cardPageUrl(source,selection,'zh-TW',readExportFinish(profile,query),readExportStrength(profile,query)))
 assert.equal(link.pathname,'/their-card/')
 assert.equal(link.hash,'')
 assert.deepEqual(Object.fromEntries(link.searchParams),{
  preview:'1',material:'midnight-glass',theme:'data-center',effect:'spectrum-lines',l:'zh-TW',finish:'silver-foil',strength:'70'
 })
})
test('default QR opens the deployed fork download route without private data, not the GitHub profile',()=>{
 assert.equal(cardQrTarget(page,base,profile,'en'),'https://fork-owner.github.io/their-card/?view=download')
 assert.equal(cardQrTarget(page,base,{...profile,qrUrl:'https://example.com/custom'},'en'),'https://example.com/custom')
 assert.equal(cardQrTarget(page,base,{...profile,qrUrl:'javascript:alert(1)'},'en'),null)
 assert.equal(cardDownloadUrl('https://example.com@evil.com/',base,profile,'en'),null)
})
test('current selection rounds trip through compact, validated public parameters',()=>{
 for(const theme of ['red-core','dust-rover']){
  const card={...base,theme}
  const params=new URL(cardDownloadUrl(page,card,profile,'zh-TW')!).searchParams
  assert.deepEqual(readExportOptions(profile,params).selection,card)
 }
 const selected={material:'ice-crystal',theme:'origami',effect:'light-rays'}
 const link=cardDownloadUrl(page,selected,profile,'zh-TW')!
 assert.equal(link,'https://fork-owner.github.io/their-card/?view=download&m=50&t=50&e=50&l=zh-TW')
 assert.deepEqual(readExportOptions(profile,new URL(link).searchParams),{selection:selected,locale:'zh-TW'})
 assert.deepEqual(readExportOptions(profile,new URLSearchParams('m=-1&t=63&e=script&l=bad')),{selection:base,locale:'en'})
})
test('stock-integrated QR on light and dark materials decodes from real composed PNG, including phone scale',async()=>{
 const {PNG}=await import('pngjs')
 const link=cardDownloadUrl('https://jaylooloomi.github.io/fork-card/',{material:'ice-crystal',theme:'origami',effect:'light-rays'},profile,'zh-TW')!
 for(const palette of [PAPER_QR_PALETTE,{ink:'#f1f1eb',background:'#202124'}]){
  let pixels:Uint8ClampedArray
  const canvas={width:0,height:0,getContext(){
   pixels=new Uint8ClampedArray(this.width*this.height*4);const w=this.width
   return {fillStyle:'#000000',fillRect(x:number,y:number,ww:number,hh:number){
    const parts=this.fillStyle.startsWith('#')?[1,3,5].map(i=>parseInt(this.fillStyle.slice(i,i+2),16)).concat(1):this.fillStyle.slice(5,-1).split(',').map(Number)
    for(let row=y;row<y+hh;row++)for(let col=x;col<x+ww;col++)pixels.set([...parts.slice(0,3),Math.round(parts[3]*255)],(row*w+col)*4)
   }}
  }}
  drawCardQr(canvas as unknown as HTMLCanvasElement,link,480,palette)
  const native=canvas.width,n=390,stock=[1,3,5].map(i=>parseInt(palette.background.slice(i,i+2),16))
  assert.ok(pixels![3]<255,'feathered perimeter avoids a sticker edge')
  for(const target of [native,99,89,64]){
   const png=new PNG({width:target+20,height:target+20})
   for(let y=0;y<png.height;y++)for(let x=0;x<png.width;x++){
    let data=stock
    if(x>=10&&y>=10&&x<target+10&&y<target+10){
     const idx=(Math.floor((y-10+.5)*native/target)*native+Math.floor((x-10+.5)*native/target))*4
     const a=pixels![idx+3]/255
     data=stock.map((v,i)=>Math.round(v*(1-a)+pixels![idx+i]*a))
    }
    png.data.set([...data,255],(y*png.width+x)*4)
   }
   const decoded=PNG.sync.read(PNG.sync.write(png))
   assert.equal(jsQR(new Uint8ClampedArray(decoded.data),decoded.width,decoded.height,{inversionAttempts:'attemptBoth'})?.data,link,JSON.stringify({palette,target}))
  }
 }
 const css=readFileSync(new URL('../src/card-qr.css',import.meta.url),'utf8')
 assert.match(css,/width:27%/);assert.match(css,/background:transparent;border:0/)
 const download=readFileSync(new URL('../src/download.ts',import.meta.url),'utf8')
 assert.match(download,/drawCardQr\(bitmap,qr,4\*QR\.size,palette\)/)
 assert.doesNotMatch(download,/drawQrTileFrame/)
})
