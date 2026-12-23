import test from 'node:test'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {cardDownloadUrl, cardQrTarget, readExportOptions} from '../src/export-route.ts'
import {normalizeSelection} from '../src/settings-state.ts'
import {drawCardQr,drawQrTileFrame} from '../src/card-qr.ts'
import jsQR from 'jsqr'
const profile={material:'paper-studio',theme:'ai-robots',effect:'none',locale:'en' as const,qrUrl:''}
const base=normalizeSelection(profile)
const page='https://fork-owner.github.io/their-card/?private=ignored#old'
test('default QR opens the deployed fork download route without private data, not the GitHub profile',()=>{
 assert.equal(cardQrTarget(page,base,profile,'en'),'https://fork-owner.github.io/their-card/?view=download')
 assert.equal(cardQrTarget(page,base,{...profile,qrUrl:'https://example.com/custom'},'en'),'https://example.com/custom')
 assert.equal(cardQrTarget(page,base,{...profile,qrUrl:'javascript:alert(1)'},'en'),null)
 assert.equal(cardDownloadUrl('https://example.com@evil.com/',base,profile,'en'),null)
})
test('current selection rounds trip through compact, validated public parameters',()=>{
 const selected={material:'ice-crystal',theme:'origami',effect:'light-rays'}
 const link=cardDownloadUrl(page,selected,profile,'zh-TW')!
 assert.equal(link,'https://fork-owner.github.io/their-card/?view=download&m=50&t=50&e=50&l=zh-TW')
 assert.deepEqual(readExportOptions(profile,new URL(link).searchParams),{selection:selected,locale:'zh-TW'})
 assert.deepEqual(readExportOptions(profile,new URLSearchParams('m=-1&t=51&e=script&l=bad')),{selection:base,locale:'en'})
})
test('actual compact URL QR can be decoded from native PNG including quiet zone',async()=>{
 const link=cardDownloadUrl('https://jaylooloomi.github.io/fork-card/',{material:'ice-crystal',theme:'origami',effect:'light-rays'},profile,'zh-TW')!
 let pixels:Uint8ClampedArray
 const canvas={width:0,height:0,getContext(){
  pixels=new Uint8ClampedArray(this.width*this.height*4)
  const w=this.width
  return {fillStyle:'#000000',fillRect(x:number,y:number,width:number,height:number){
   const h=this.fillStyle.slice(1),rgb=[0,2,4].map(i=>Number.parseInt(h.slice(i,i+2),16))
   for(let row=y;row<y+height;row++)for(let col=x;col<x+width;col++)pixels.set([...rgb,255],(row*w+col)*4)
  }}
 }}
 drawCardQr(canvas as unknown as HTMLCanvasElement,link,320)
 const width=canvas.width,height=canvas.height,data=pixels!
 assert.equal(jsQR(data,width,height)?.data,link)
 const resized=64,area=new Uint8ClampedArray(resized*resized*4)
 for(let y=0;y<resized;y++)for(let x=0;x<resized;x++){const idx=(Math.floor((y+.5)*height/resized)*width+Math.floor((x+.5)*width/resized))*4;area.set(data.subarray(idx,idx+4),(y*resized+x)*4)}
 assert.equal(jsQR(area,resized,resized)?.data,link)
 // Compose the actual charcoal frame around (never on) the QR bitmap.
 const inset=12,w=width+inset*2,h=height+inset*2+24,framed=new Uint8ClampedArray(w*h*4)
 const raster={fillStyle:'#fff9f0',strokeStyle:'#282420',lineWidth:1,save(){},restore(){},
  fillRect(x:number,y:number,ww:number,hh:number){
   const rgb=[1,3,5].map(i=>Number.parseInt(this.fillStyle.slice(i,i+2),16))
   for(let row=Math.max(0,Math.floor(y));row<Math.min(h,Math.ceil(y+hh));row++)for(let col=Math.max(0,Math.floor(x));col<Math.min(w,Math.ceil(x+ww));col++)framed.set([...rgb,255],(row*w+col)*4)
  },
  strokeRect(x:number,y:number,ww:number,hh:number){
   const prev=this.fillStyle;this.fillStyle=this.strokeStyle
   this.fillRect(x-.5,y-.5,ww+1,1);this.fillRect(x-.5,y+hh-.5,ww+1,1)
   this.fillRect(x-.5,y-.5,1,hh+1);this.fillRect(x+ww-.5,y-.5,1,hh+1)
   this.fillStyle=prev
  }
 }
 drawQrTileFrame(raster as unknown as CanvasRenderingContext2D,0,0,w,h)
 // Native-pixel PNG and a downsampled full mobile tile are both decodable.
 for(let y=0;y<height;y++)framed.set(data.subarray(y*width*4,(y+1)*width*4),((y+inset)*w+inset)*4)
 assert.deepEqual(Array.from(framed.slice(0,4)),[40,36,32,255])
 assert.deepEqual(framed.slice((inset*w+inset)*4,(inset*w+inset+1)*4),data.slice(0,4))
 assert.equal(jsQR(framed,w,h)?.data,link)
 const targetW=Math.ceil(w*64/width),targetH=Math.ceil(h*64/width),thumb=new Uint8ClampedArray(targetW*targetH*4)
 for(let y=0;y<targetH;y++)for(let x=0;x<targetW;x++){
  const i=(Math.floor((y+.5)*h/targetH)*w+Math.floor((x+.5)*w/targetW))*4;thumb.set(framed.subarray(i,i+4),(y*targetW+x)*4)
 }
 assert.equal(jsQR(thumb,targetW,targetH)?.data,link)
 const css=readFileSync(new URL('../src/card-qr.css',import.meta.url),'utf8')
 assert.match(css,/border:1px solid #282420/)
 const download=readFileSync(new URL('../src/download.ts',import.meta.url),'utf8')
 assert.match(download,/drawQrTileFrame\(ctx,qrX-11,qrY-11,q\+22,q\+43,1\.7\)/)
})
