import test from 'node:test'
import assert from 'node:assert/strict'
import {cardDownloadUrl, cardQrTarget, readExportOptions} from '../src/export-route.ts'
import {normalizeSelection} from '../src/settings-state.ts'
import {drawCardQr} from '../src/card-qr.ts'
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
})
