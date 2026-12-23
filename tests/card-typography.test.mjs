import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import crypto from 'node:crypto'
import { cardTypography,prepareCardFonts } from '../src/card-fonts.ts'
import { finishStops,paintFinishedText,paintFinishedRule } from '../src/card-finish.ts'
const profile=JSON.parse(fs.readFileSync(new URL('../profile.json',import.meta.url)))
const directory=new URL('../src/assets/fonts/',import.meta.url)
const coverage=JSON.parse(fs.readFileSync(new URL('coverage.json',directory)))
const css=fs.readFileSync(new URL('../src/card-copy.css',import.meta.url),'utf8')
const declarations=fs.readFileSync(new URL('../src/card-fonts.css',import.meta.url),'utf8')
test('all local OFL derivatives are real compact WOFF2 and checksums match coverage metadata',()=>{
 assert.equal(coverage.length,13)
 let sum=0
 for(const r of coverage){
  const f=fs.readFileSync(new URL(r.file,directory))
  assert.equal(f.subarray(0,4).toString(),'wOF2')
  assert.equal(f.length,r.bytes)
  assert.equal(crypto.createHash('sha256').update(f).digest('hex'),r.sha256)
  assert.ok(r.original&&r.copyright&&r.family.startsWith('ForkCard '))
  assert.ok(declarations.includes(r.file));sum+=f.length
 }
 assert.ok(sum<350000,'font bundle too heavy '+sum)
 for(const file of ['OFL-Fraunces.txt','OFL-DMSans.txt','OFL-NotoCJK.txt'])assert.match(fs.readFileSync(new URL(file,directory),'utf8'),/SIL OPEN FONT LICENSE Version 1\.1/i)
 assert.doesNotMatch(declarations,/https?:/);assert.match(css,/@import '\.\/card-fonts\.css'/)
})
test('all eight locales explicitly request matching bundled display/body faces before PNG composition',async()=>{
 for(const locale of ['zh-TW','en','ja','ko','de','fr','es','pt']){
  const types=cardTypography(locale),requests=[]
  const fontSet={load:(font,text)=>{requests.push([font,text]);return Promise.resolve([])},ready:Promise.resolve()}
  await prepareCardFonts(profile,locale,fontSet)
  assert.ok(types.serif.includes('ForkCard Letter')&&types.sans.includes('ForkCard Grotesk'))
  assert.equal(requests.length,7)
  assert.ok(requests.every(x=>x[0].includes('ForkCard')))
  assert.ok(requests.find(x=>x[0].includes(types.serifFamily)))
  assert.ok(requests.find(x=>x[0].includes(types.sansFamily)))
 }
})
const ids=['ink','gold-foil','silver-foil','copper-foil','rose-gold','emboss','deboss','spot-uv']
const mock=()=>{
 const calls=[]
 const ctx={save(){},restore(){},measureText(){return{width:150}},fillText(v,x,y){calls.push(['text',this.fillStyle,v,x,y])},strokeText(v,x,y){calls.push(['strokeText',this.strokeStyle,v,x,y])},fillRect(x,y,w,h){calls.push(['rect',this.fillStyle,x,y,w,h])},createLinearGradient(){const gradient={stops:[],addColorStop(p,c){this.stops.push([p,c])}};calls.push(['gradient',gradient]);return gradient}}
 return {ctx,calls}
}
test('all eight real print styles are distinct in Canvas; print preview and curl share the same painter',()=>{
 for(const palette of [{ink:'#372d26',accent:'#97774e',background:'#f4e5d0'},{ink:'#f2e6cf',accent:'#dabb70',background:'#102637'}]){
  const signatures=[]
  for(const finish of ids){
   const {ctx,calls}=mock()
   paintFinishedText(ctx,'AI 代理工程',20,20,250,40,finish,palette)
   paintFinishedRule(ctx,20,76,65,3,finish,palette)
   assert.ok(calls.some(c=>c[0]==='text'));assert.ok(calls.some(c=>c[0]==='rect'))
   if(finish.endsWith('foil')||finish==='rose-gold'||finish==='spot-uv'){
    assert.equal(finishStops(finish,palette).length,5)
    assert.ok(calls.some(c=>c[0]==='strokeText'))
    assert.ok(calls.some(c=>c[0]==='gradient'&&c[1].stops.length===5))
   }
   if(finish==='emboss'||finish==='deboss')assert.equal(calls.filter(c=>c[0]==='text').length,3)
   signatures.push(JSON.stringify(calls))
   if(finish!=='ink')assert.ok(css.includes('data-text-finish="'+finish+'"'))
  }
  assert.equal(new Set(signatures).size,8)
 }
 assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/forced-colors:active/)
 const dl=fs.readFileSync(new URL('../src/download.ts',import.meta.url),'utf8')
 const curl=fs.readFileSync(new URL('../src/page-curl.ts',import.meta.url),'utf8')
 for(const s of [dl,curl])assert.match(s,/paintFinishedText/)
 assert.match(dl,/await prepareCardFonts/)
})
