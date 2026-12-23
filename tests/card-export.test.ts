import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import pngjs from 'pngjs'
import QRCode from 'qrcode'
import jsQR from 'jsqr'
import {stackCardFaces} from '../src/card-export.ts'
import {cardQrTarget} from '../src/export-route.ts'
test('one exact 1500×1800 PNG holds original front then back with unscaled decodable QR',async()=>{
 const w=1500,h=900,front=new pngjs.PNG({width:w,height:h}),back=new pngjs.PNG({width:w,height:h})
 front.data.fill(236);back.data.fill(205)
 for(let i=3;i<front.data.length;i+=4){front.data[i]=255;back.data[i]=255}
 const selection={material:'ice-crystal',theme:'origami',effect:'light-rays'}
 const profile={...selection,locale:'zh-TW' as const,qrUrl:''}
 const target=cardQrTarget('https://example.github.io/card/',selection,profile,'zh-TW')!
 const bitmap=pngjs.PNG.sync.read(await QRCode.toBuffer(target,{width:300,margin:4,errorCorrectionLevel:'M'}))
 const qx=1050,qy=70
 for(let y=0;y<bitmap.height;y++)bitmap.data.copy(back.data,((y+qy)*w+qx)*4,y*bitmap.width*4,(y+1)*bitmap.width*4)
 let composite:pngjs.PNG
 const calls:Array<[number,number]>=[]
 const canvas={width:0,height:0,getContext(){
  composite=new pngjs.PNG({width:this.width,height:this.height})
  return {imageSmoothingEnabled:true,drawImage(source:pngjs.PNG,x:number,y:number){
   calls.push([x,y]);assert.equal(x,0)
   for(let row=0;row<source.height;row++)source.data.copy(composite.data,((row+y)*composite.width+x)*4,row*source.width*4,(row+1)*source.width*4)
  }}
 }}
 const result=stackCardFaces(front as unknown as HTMLCanvasElement,back as unknown as HTMLCanvasElement,()=>canvas as unknown as HTMLCanvasElement)
 assert.deepEqual([result.width,result.height],[1500,1800]);assert.deepEqual(calls,[[0,0],[0,900]])
 const png=pngjs.PNG.sync.read(pngjs.PNG.sync.write(composite!))
 assert.deepEqual([png.width,png.height],[1500,1800])
 assert.deepEqual(png.data.subarray(0,w*h*4),front.data)
 assert.deepEqual(png.data.subarray(w*h*4),back.data)
 const roi=new Uint8ClampedArray(bitmap.width*bitmap.height*4)
 for(let y=0;y<bitmap.height;y++){const i=((y+qy+h)*w+qx)*4;roi.set(png.data.subarray(i,i+bitmap.width*4),y*bitmap.width*4)}
 assert.equal(jsQR(roi,bitmap.width,bitmap.height)?.data,target)
})
test('the download page uses one image, one blob, one download button and the same share file',()=>{
 const source=readFileSync(new URL('../src/download.ts',import.meta.url),'utf8')
 assert.match(source,/const canvas=stackCardFaces\(front,rear\)/)
 const mount=source.slice(source.indexOf('export async function mountDownload'))
 assert.equal((mount.match(/document\.createElement\('img'\)/g)||[]).length,1)
 assert.equal((mount.match(/await toPng\(canvas\)/g)||[]).length,1)
 assert.match(mount,/forkcard-front-back\.png/)
 assert.match(mount,/download\.download=file\.name;download\.href=url/)
 assert.match(mount,/navigator\.share\(\{files:\[file\]\}\)/)
 assert.match(mount,/img\.height=2\*H/)
 const css=readFileSync(new URL('../src/site.css',import.meta.url),'utf8')
 assert.match(css,/\.picture\{[^}]*aspect-ratio:5\/6\}/)
 assert.match(css,/\[data-view=showcase\] \.picture\{aspect-ratio:3\/2\}/)
 assert.throws(()=>stackCardFaces({width:10,height:10} as HTMLCanvasElement,{} as HTMLCanvasElement,()=>{throw Error('unexpected') }),/1500 × 900/)
})
