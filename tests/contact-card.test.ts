import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {contactRows,contactDemoLabel,contactIcons,CONTACT_LAYOUT,wrapContactText,drawContactBlock} from '../src/contact-card.ts'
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
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8')
 assert.match(main,/value\.textContent=row\.value/);assert.match(main,/contact\.hidden=rows\.length===0/)
 assert.doesNotMatch(main,/tel:|mailto:/);assert.doesNotMatch(main,/className='contact-demo'/);assert.match(main,/aria-description',contactDemoLabel/)
 for(const path of ['../README.md','../skills/edit-business-card/SKILL.md']){
  const text=readFileSync(new URL(path,import.meta.url),'utf8')
  assert.match(text,/demoContact/);assert.match(text,/localized addresses/)
 }
})

test('contact sizing gives a minimum 8pt print-equivalent and safe horizontal extent',()=>{
 const l=CONTACT_LAYOUT
 assert.ok(l.fontSize/1500*90/25.4*72>=8)
 assert.ok(128+l.maxWidth<1500*.61)
 const css=readFileSync(new URL('../src/contact-card.css',import.meta.url),'utf8')
 assert.match(css,/3\.15cqw\/1\.23/);assert.match(css,/max-width:88%/)
 assert.match(css,/2\.5cqw minmax\(0,1fr\)/)
 const exportSource=readFileSync(new URL('../src/download.ts',import.meta.url),'utf8')
 assert.match(exportSource,/y\+CONTACT_LAYOUT.margin,CONTACT_LAYOUT.maxWidth/)
})
test('long mixed-script contact wraps without dropping letters or changing font size',()=>{
 const measure=(s:string)=>Array.from(s).length*26
 for(const text of ['a.very-long-unbroken-address@example.com','台北市信用區舟光路88號','台北市信義区舟光路88番地','C/ Zhouguang 88, Xinyi, Taipéi']){
  const lines=wrapContactText(text,185,measure)
  assert.equal(lines.join('').replace(/\s/g,''),text.replace(/\s/g,''))
  assert.ok(lines.every(s=>measure(s)<=185))
 }
})
test('actual Canvas compositor retains every row at 47.25px with uniform icon gutter',()=>{
 const paints:{text:string,x:number,y:number,font:string}[]=[]
 const global=globalThis as any,old=global.Path2D
 global.Path2D=class{constructor(_path:string){}}
 try{
  const ctx:any={font:'',letterSpacing:'',save(){},restore(){},translate(){},scale(){},stroke(){},
   measureText(s:string){return {width:Array.from(s).reduce((n,c)=>n+(/[^\x00-\x7f]/.test(c)?47.25:23),0)}},
   fillText(text:string,x:number,y:number){paints.push({text,x,y,font:ctx.font})}}
  for(const locale of locales){
   paints.length=0;const info=profileForLocale(profile,locale)
   drawContactBlock(ctx,info,locale,128,455,CONTACT_LAYOUT.maxWidth,'#33291d','#a77a49','sans-serif')
   assert.ok(!paints.some(p=>p.text===contactDemoLabel(locale)))
   assert.ok(paints.every(p=>p.x===128+CONTACT_LAYOUT.gutter&&p.font.includes('47.25px')))
   assert.ok(paints.at(-1)!.y+CONTACT_LAYOUT.fontSize*CONTACT_LAYOUT.lineHeight<900*.92)
   assert.equal(paints.map(p=>p.text).join('').replace(/\s/g,''),contactRows(info,locale).map(r=>r.value).join('').replace(/\s/g,''))
  }
 }finally{global.Path2D=old}
})

test('front typography establishes print groups and matching Canvas rule',()=>{
 const css=readFileSync(new URL('../src/card-copy.css',import.meta.url),'utf8'),exp=readFileSync(new URL('../src/download.ts',import.meta.url),'utf8')
 assert.match(css,/\.front-copy #company\{order:4\}/);assert.match(css,/\.front-copy \.foil-divider\{order:5\}/)
 assert.match(css,/\.front-copy \.contact-card\{order:6\}/);assert.match(css,/width:17cqw;height:\.16cqw/)
 assert.match(exp,/paintFinishedRule\(ctx,x,y,255,2.4/)
 assert.ok(exp.indexOf('y+=6.75+fitLine(ctx,info.company')<exp.indexOf('y+=24;paintFinishedRule(ctx,x,y,255'))
})

test('back tagline and expertise are contact-sized, wrapped rather than shrunk',()=>{
 const css=readFileSync(new URL('../src/card-copy.css',import.meta.url),'utf8'),exp=readFileSync(new URL('../src/download.ts',import.meta.url),'utf8')
 assert.match(css,/#tagline\[data-long=true\]\{font-size:3\.15cqw\}/)
 assert.match(css,/\.expertise p\{\s*font-family:var\(--card-sans\);font-size:3\.15cqw/)
 assert.match(exp,/ctx.font='400 '\+CONTACT_LAYOUT.fontSize/)
 assert.match(exp,/printBody\(ctx,info.tagline/)
 assert.match(exp,/printBody\(ctx,area/)
})
