import test from 'node:test'
import assert from 'node:assert/strict'
import {TEXT_FINISHES,normalizeFinish,initialFinish,persistFinish,finishLabels} from '../src/text-finish.ts'
import {locales} from '../src/config.ts'
import {cardDownloadUrl,cardPageUrl,cardQrTarget,readExportFinish} from '../src/export-route.ts'
import {initialSelection,normalizeSelection} from '../src/settings-state.ts'
import {readFileSync} from 'node:fs'
import {drawCardQr} from '../src/card-qr.ts'
import jsQR from 'jsqr'
const profile={material:'paper-studio',theme:'ai-robots',effect:'none',locale:'en' as const,qrUrl:''}
const base=normalizeSelection(profile)
const url='https://fork-owner.github.io/fork-card/'
test('eight stable print finishes; all localized labels complete and default safe',()=>{
 assert.equal(new Set(TEXT_FINISHES).size,8)
 assert.equal(normalizeFinish('bogus'),'ink')
 assert.equal(normalizeFinish(null),'ink')
 for(const locale of locales){const labels=finishLabels(locale);assert.ok(labels.title);assert.equal(labels.options.length,8);assert.equal(new Set(labels.options).size,8)}
 for(const finish of TEXT_FINISHES)assert.equal(normalizeFinish(finish),finish)
})
test('restore, persist, reset and deep link override are independent of 3D appearance',()=>{
 const db=new Map<string,string>(),storage={getItem:(k:string)=>db.get(k)||null,setItem:(k:string,v:string)=>{db.set(k,v)},removeItem:(k:string)=>{db.delete(k)}}
 const key='own:finish'
 assert.equal(initialFinish('silver-foil',new URLSearchParams(),storage,key),'silver-foil')
 persistFinish('gold-foil',false,storage,key)
 assert.equal(initialFinish('silver-foil',new URLSearchParams(),storage,key),'gold-foil')
 assert.equal(initialFinish('silver-foil',new URLSearchParams('preview=1&finish=emboss'),storage,key),'emboss')
 assert.equal(initialFinish('silver-foil',new URLSearchParams('preview=1&finish=oops'),storage,key),'silver-foil')
 persistFinish('silver-foil',true,storage,key)
 assert.equal(initialFinish('silver-foil',new URLSearchParams(),storage,key),'silver-foil')
 assert.equal(initialFinish('silver-foil',new URLSearchParams(),{...storage,getItem(){throw Error('blocked')}},key),'silver-foil')
})
test('QR compact finish selection roundtrips without device-local preference and custom override remains',()=>{
 for(const finish of TEXT_FINISHES){
  const decoded=cardDownloadUrl(url,base,profile,'en',finish)!
  assert.equal(readExportFinish(profile,new URL(decoded).searchParams),finish)
 }
 assert.equal(cardQrTarget(url,base,{...profile,qrUrl:'https://example.com/'},'en','gold-foil'),'https://example.com/')
 assert.equal(readExportFinish({...profile,textFinish:'emboss'},new URLSearchParams('f=9')),'emboss')
 assert.equal(readExportFinish(profile,new URLSearchParams('f=javascript')),'ink')
})
test('actual maximal compact code, including finish, still decodes with 64px bitmap',()=>{
 const link=cardDownloadUrl('https://jaylooloomi.github.io/fork-card/',{material:'ice-crystal',theme:'origami',effect:'light-rays'},profile,'zh-TW','spot-uv')!
 let pixels:Uint8ClampedArray
 const canvas={width:0,height:0,getContext(){pixels=new Uint8ClampedArray(this.width*this.height*4);const w=this.width;return {fillStyle:'#000000',fillRect(x:number,y:number,width:number,height:number){const parts=this.fillStyle.startsWith('#')?[1,3,5].map(i=>parseInt(this.fillStyle.slice(i,i+2),16)).concat(1):this.fillStyle.slice(5,-1).split(',').map(Number);for(let row=y;row<y+height;row++)for(let col=x;col<x+width;col++)pixels.set([...parts.slice(0,3),Math.round(parts[3]*255)],(row*w+col)*4)}}}}
 drawCardQr(canvas as unknown as HTMLCanvasElement,link,320)
 assert.equal(jsQR(pixels!,canvas.width,canvas.height)?.data,link)
 const n=64,scaled=new Uint8ClampedArray(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(Math.floor((y+.5)*canvas.height/n)*canvas.width+Math.floor((x+.5)*canvas.width/n))*4;scaled.set(pixels!.subarray(i,i+4),(y*n+x)*4)}
 assert.equal(jsQR(scaled,n,n)?.data,link)
})
test('picker remains separate from async 3D choices, export and interactive routes retain finish',()=>{
 const main=readFileSync('src/main.ts','utf8'),settings=readFileSync('src/settings.ts','utf8'),download=readFileSync('src/download.ts','utf8')
 assert.match(main,/root\.dataset\.textFinish=textFinish/);assert.match(main,/cardQrTarget\(location.href,applied,shown,locale,textFinish,strength\)/)
 assert.match(settings,/if\(slot==='finish'\)\{activeFinish=id as TextFinish;[^}]*onFinish\(activeFinish,false\);return\}/);assert.match(settings,/activeFinish=resetTextFinish/)
 assert.match(download,/dataset\.textFinish=look\.finish/)
 const back=new URL(cardPageUrl('https://fork-owner.github.io/card/?view=download&f=2#x',{material:'walnut',theme:'coffee',effect:'rain'},'ja','gold-foil'))
 assert.equal(back.origin+back.pathname+back.hash,'https://fork-owner.github.io/card/');assert.equal(back.searchParams.get('view'),null);assert.equal(back.searchParams.get('l'),'ja')
 assert.equal(initialFinish('ink',back.searchParams),'gold-foil')
 assert.deepEqual(initialSelection({},back.searchParams),{material:'walnut',theme:'coffee',effect:'rain'})
 const change=main.slice(main.indexOf('function setTextFinish('),main.indexOf('const label='))
 assert.doesNotMatch(change,/requestPreview\(/)
})
