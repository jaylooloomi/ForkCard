import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync,existsSync } from 'node:fs'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import { generatePortraitFibres,WIDTH,HEIGHT,SEED,MAX_ALPHA,OPACITY } from './portrait-fibres.mjs'
let root=process.env.FORKCARD_TEST_ROOT
if(!root){
 let dir=path.dirname(fileURLToPath(import.meta.url))
 while(dir!==path.dirname(dir)){
  if(existsSync(path.join(dir,'src/scene.ts'))&&existsSync(path.join(dir,'package.json'))){root=dir;break}
  dir=path.dirname(dir)
 }
}
assert.ok(root,'Set FORKCARD_TEST_ROOT when running from staging')
const require=createRequire(path.join(path.resolve(root),'package.json'))
const {PNG}=require('pngjs')
const relativeLuminance=rgb=>rgb.reduce((sum,v,i)=>{const n=v/255;return sum+[.2126,.7152,.0722][i]*(n<=.04045?n/12.92:Math.pow((n+.055)/1.055,2.4))},0)
test('seeded organic fibre raster is deterministic, unique by seed, mobile bounded and nonperiodic',()=>{
 const bytes=readFileSync(new URL('portrait-fibres.png',import.meta.url))
 assert.ok(bytes.length<180*1024,'PNG payload too large')
 const png=PNG.sync.read(bytes),a=generatePortraitFibres()
 assert.deepEqual([png.width,png.height],[WIDTH,HEIGHT])
 assert.deepEqual(png.data,Buffer.from(a))
 assert.deepEqual(a,generatePortraitFibres(SEED))
 assert.notDeepEqual(a,generatePortraitFibres(SEED+1))
 const alphaLevels=new Set(), seen=new Set()
 let visible=0
 for(let i=0;i<a.length;i+=4){
   const alpha=a[i+3];alphaLevels.add(alpha);assert.ok(alpha<=MAX_ALPHA)
   if(alpha>=20)visible++
   if(alpha)seen.add(a.slice(i,i+3).join(','))
 }
 assert.ok(visible/(WIDTH*HEIGHT)>.04&&visible/(WIDTH*HEIGHT)<.6)
 assert.ok(alphaLevels.size>=10);assert.equal(seen.size,2)
 for(let y=0;y<HEIGHT;y+=64){
   const row=Buffer.alloc(WIDTH*4)
   row.set(a.subarray(y*WIDTH*4,(y+1)*WIDTH*4))
   assert.notDeepEqual(row,Buffer.from(a.subarray(((y+16)%HEIGHT)*WIDTH*4,((y+16)%HEIGHT+1)*WIDTH*4)))
 }
})
test('all generated texels preserve excellent ink contrast over the original portrait gradient',()=>{
 const a=generatePortraitFibres(), ink=relativeLuminance([52,40,31])
 // Conservative darkest gradient stop. Gradient and identity CSS unchanged.
 const base=[231,201,166], contrast=(rgb)=>(relativeLuminance(rgb)+.05)/(ink+.05)
 let worst=Infinity
 for(let i=0;i<a.length;i+=4){
   const alpha=a[i+3]/255*OPACITY
   worst=Math.min(worst,contrast(base.map((v,j)=>Math.round(v*(1-alpha)+a[i+j]*alpha))))
 }
 assert.ok(worst>7,'AA/AAA contrast budget '+worst)
})
test('portrait CSS integrates the full-sheet fibre image only on the legacy surface',()=>{
 const css=readFileSync(path.join(root,'src/style.css'),'utf8')
 const patched=css.includes('portrait-fibres.png')||!process.env.FORKCARD_TEST_ROOT?css:css.replace(/ \.face:before\{[^\n]+repeating-linear-gradient[^\n]+\}/,readFileSync(new URL('portrait-fibres.css.patch',import.meta.url),'utf8').split('\n').find(s=>s.startsWith('+ .face:before')).slice(1))
 assert.match(patched,/\.face:before\{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;opacity:\.76;background-image:url\("\.\/assets\/legacy\/materials\/paper-studio\/portrait-fibres\.png"\);background-size:100% 100%;background-repeat:no-repeat\}/)
 assert.match(patched,/:root\[data-custom-material=true\] \.face:before\{display:none\}/)
 assert.match(patched,/\.fallback-art,\.real-scene\{height:62\.5cqw;top:auto;bottom:0;/)
})
