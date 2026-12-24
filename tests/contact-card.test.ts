import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {contactRows,contactDemoLabel,contactIcons} from '../src/contact-card.ts'
import {cardLayout} from '../src/card-layout.ts'
import {drawCard,drawQrCaption} from '../src/card-print.ts'
import {copy} from '../src/locales/strings.ts'
import {profileForLocale,locales,type Profile} from '../src/config.ts'
const profile=JSON.parse(readFileSync(new URL('./fixtures/demo-profile.json',import.meta.url),'utf8')) as Profile
test('all eight locales have intentionally fictional inert contact rows and localized brand/address',()=>{
 for(const locale of locales){
  const info=profileForLocale(profile,locale), rows=contactRows(info,locale)
  assert.deepEqual(rows.map(row=>row.id),['telephone','email','address'])
  assert.equal(rows[0].value,'+1 415-555-0142')
  assert.equal(rows[1].value,'hello@small-wonder.example')
  assert.equal(info.demoContact,true);assert.ok(contactDemoLabel(locale))
  assert.equal(info.company,profile.localized?.[locale]?.company)
  assert.ok(['見微工作室','Small Wonder Studio','スモールワンダー工房','스몰원더 스튜디오'].includes(info.company))
  assert.ok(rows.every(r=>r.label&&r.value&&contactIcons[r.id]))
  assert.equal(rows[2].value,profile.localized?.[locale]?.address)
 }
})
test('optional missing contacts are absent, locale overrides and explicit blank respected',()=>{
 const real={...profile,telephone:undefined,email:undefined,address:undefined,demoContact:undefined,localized:{}}
 assert.deepEqual(contactRows(profileForLocale(real,'en'),'en'),[])
 real.email=' public@example.com ' as never
 const rows=contactRows(profileForLocale(real,'en'),'en')
 assert.equal(rows.length,1);assert.equal(rows[0].value,'public@example.com')
})
test('actual card renders safe text only and README and skill require replacing sample fields',()=>{
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8'),print=readFileSync(new URL('../src/card-print.ts',import.meta.url),'utf8')
 assert.match(main,/fillCard\(shown,locale\)/);assert.match(print,/value\.textContent=own\[row\.id\]!\.text/);assert.match(print,/contact\.hidden=rows\.length===0/)
 assert.doesNotMatch(main+print,/tel:|mailto:|innerHTML=.*(info|line|text)/);assert.match(print,/aria-description',contactDemoLabel/)
 for(const path of ['../README.md','../skills/edit-business-card/SKILL.md']){
  const text=readFileSync(new URL(path,import.meta.url),'utf8')
  assert.match(text,/demoContact/);assert.match(text,/localized addresses/)
 }
})

/** Everything a canvas is asked to write, with the type it is set in. */
function printed(draw:(ctx:CanvasRenderingContext2D)=>void){
 const paints:{text:string,x:number,y:number,font:string,letterSpacing:string}[]=[],icons:string[]=[],moves:[number,number][]=[]
 const global=globalThis as any,old=global.Path2D;global.Path2D=class{path:string;constructor(path:string){this.path=path}}
 try{
  draw({font:'',letterSpacing:'',save(){},restore(){},scale(){},fillRect(){},strokeText(){},createLinearGradient:()=>({addColorStop(){}}),
   translate(x:number,y:number){moves.push([x,y])},stroke(sign:{path:string}){icons.push(sign.path)},measureText:(text:string)=>({width:text.length*20}),
   fillText(text:string,x:number,y:number){paints.push({text,x,y,font:this.font,letterSpacing:this.letterSpacing})}} as unknown as CanvasRenderingContext2D)
 }finally{global.Path2D=old}
 return {paints,icons,moves}
}
const palette={ink:'#33291d',accent:'#a77a49',background:'#f4e5d0'}
test('the saved picture prints every line of the layout where the live card has it',()=>{
 for(const side of ['front','back'] as const){
  const places=new Set<string>()
  for(const locale of locales){
   const {paints,icons,moves}=printed(ctx=>drawCard(ctx,side,profile,locale,palette,'ink')),lines=cardLayout(profile).lines[locale]
   const own=(side==='front'?['name','alternate','title','company','telephone','email','address'] as const:['headline','tagline','area1','area2','area3'] as const).map(field=>lines[field]!)
   assert.deepEqual(paints.map(({text,x,y})=>[text,x,y]),own.flatMap(line=>line.text.split('\n').map((text,i)=>[text,line.left,line.baseline+i*line.pitch])),locale)
   for(const line of own)assert.ok(paints.some(paint=>paint.font.startsWith(`${line.weight} ${line.size}px `)&&line.text.startsWith(paint.text)),locale)
   if(side==='front'){assert.deepEqual(icons,contactRows(profileForLocale(profile,locale),locale).map(row=>contactIcons[row.id]));assert.ok(moves.every(([x])=>x===own[4].left-54))}
   assert.ok(!paints.some(paint=>paint.text===contactDemoLabel(locale)))
   places.add(JSON.stringify([own.map(line=>[line.left,line.baseline]),moves]))
  }
  assert.equal(places.size,1,side+' keeps its places in all eight languages')
 }
 for(const finish of ['gold-foil','emboss'])assert.ok(printed(ctx=>drawCard(ctx,'front',profile,'en',palette,finish)).paints.some(paint=>paint.text==='Ting-Hsuan Lin'))
})
test('the line under the QR code is one line in the middle of its square',()=>{
 const spots=locales.map(locale=>{const {paints}=printed(ctx=>drawQrCaption(ctx,locale,'#33291d'));assert.deepEqual(paints.map(paint=>paint.text),[copy[locale].qr]);return [paints[0].x,paints[0].y].join()})
 assert.equal(new Set(spots).size,1);assert.ok(spots[0].startsWith('1230,'))
})
