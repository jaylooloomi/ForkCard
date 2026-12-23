import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {catalog} from '../src/assets/catalog.ts'
import {locales} from '../src/config.ts'
import {siteCopy} from '../src/site-copy.ts'
import {archedThemes} from '../src/site/arched.ts'
import {breakTitle,runsDown} from '../src/site/title.ts'
import {FOCAL,strip,reel,wall,wallFrames} from '../src/site/film-layout.ts'
const at=(path:string)=>new URL('../src/'+path,import.meta.url)
const text=(path:string)=>readFileSync(at(path),'utf8')
const json=(path:string)=>JSON.parse(text(path))
test('the page speaks all eight languages, with nothing missing and nothing left in English',()=>{
 const keys=Object.keys(siteCopy.en).sort()
 for(const locale of locales){
  const words=siteCopy[locale] as unknown as Record<string,string>
  assert.deepEqual(Object.keys(words).sort(),keys,locale)
  for(const key of keys){assert.ok(words[key]!.trim(),locale+' '+key);assert.doesNotMatch(words[key]!,/[<>]/)}
  if(locale!=='en')for(const key of ['customise','save','seeBack','saveTitle','saveText','showText','failed'])assert.notEqual(words[key],(siteCopy.en as unknown as Record<string,string>)[key],locale+' '+key)
 }
})
test('a title breaks like a typesetter would break it, and never loses a word',()=>{
 assert.deepEqual(breakTitle('The Late Pour'),['The Late','Pour'])
 assert.deepEqual(breakTitle('Pearl'),['Pearl'])
 assert.deepEqual(breakTitle('An Unhurried Turtle'),['An Unhurried','Turtle'])
 for(const locale of locales){
  if(runsDown(locale))continue
  for(const works of Object.values(json(`locales/works/${locale}.json`)) as Record<string,string[]>[])for(const [title] of Object.values(works)){
   const lines=breakTitle(title!),longest=Math.max(11,...title!.split(' ').map(word=>word.length))
   assert.equal(lines.join(' '),title);assert.ok(lines.length<=5,title)
   for(const line of lines)assert.ok(line.length<=longest+4,line)
  }
 }
})
test('every title character is in the title fonts, so no name falls back to another face',()=>{
 const css=text('site-fonts.css')
 const covered=(family:string)=>{
  const set=new Set<number>()
  for(const [,name,range] of css.matchAll(/font-family:'([^']+)'[^}]*?unicode-range:([^;}]+)/g))if(name===family)for(const part of range!.split(',')){
   const [from,to]=part.trim().slice(2).split('-').map(hex=>parseInt(hex,16));for(let n=from!;n<=(to??from!);n++)set.add(n)
  }
  return set
 }
 for(const [locale,family] of [['zh-TW','Title Han'],['ja','Title Kana']] as const){
  const set=covered(family),missing=new Set<string>()
  assert.ok(set.size>200)
  const words=[siteCopy[locale].saveTitle,siteCopy[locale].showTitle,...(Object.values(json(`locales/works/${locale}.json`)) as Record<string,string[]>[]).flatMap(works=>Object.values(works).map(pair=>pair[0]!))]
  for(const char of words.join(''))if(char.codePointAt(0)!>0x2fff&&!set.has(char.codePointAt(0)!))missing.add(char)
  assert.deepEqual([...missing],[],locale)
 }
})
test('all fifty frames can be reached on the strip, the reel and the wall, and none leaves the page',()=>{
 for(const [tile,width] of [[96,1286],[157,1345],[200,1744]] as const)for(const open of [0,1,24,48,49]){
  const frames=strip(50,open,tile,width)
  assert.equal(frames.length,50)
  frames.forEach((frame,k)=>{
   if(k)assert.ok(frame.x-frames[k-1]!.x>=4,'a visible slice of each')
   assert.ok(frame.x-tile*frame.s/2>=-1&&frame.x+tile*frame.s/2<=width+1,`${open}/${k} inside`)
   assert.ok(frame.s<=FOCAL+1e-9&&frame.s<=frames[open]!.s+1e-9,'the open one is the largest')
  })
 }
 const row=strip(8,3,157,1345);row.forEach((frame,k)=>{if(k)assert.ok(frame.x-row[k-1]!.x>=157*frame.s,'eight print finishes do not overlap')})
 const middle=reel(50,20,240,390)[20]!;assert.equal(middle.x,195)
 for(const [tile,width,height,compact,head] of [[157,1345,480,false,0],[96,1286,400,false,0],[200,1744,760,false,0],[230,390,450,true,0],[230,360,300,true,24],[330,820,700,true,0]] as const){
  const count=head?8:50,grid=wall(count,tile,width,height,compact,head),frames=wallFrames(count,grid,tile,0),w=tile*grid.s,h=w*7/9
  assert.ok(grid.columns*grid.rows>=count)
  frames.forEach((a,i)=>{
   assert.ok(a.x-w/2>=-1&&a.x+w/2<=width+1,'inside the page')
   if(!compact)assert.ok(a.y<=height+1&&a.y-h>=-1,'the wall fits without scrolling')
   for(const b of frames.slice(i+1))assert.ok(Math.abs(a.x-b.x)>=w||Math.abs(a.y-b.y)>=h+head,'frames do not cover each other')
  })
 }
})
test('the arch list, the light of each room and the edge of each stock match the works themselves',()=>{
 const arched=catalog.themes.map(({id})=>id).filter(id=>readdirSync(at(`assets/themes/${id}/`)).some(file=>file.endsWith('.ts')&&/shape:'arch'/.test(text(`assets/themes/${id}/${file}`))))
 assert.deepEqual([...archedThemes].sort(),arched.sort())
 const rooms=json('assets/site/rooms.json'),stocks=json('assets/site/stocks.json')
 assert.deepEqual(Object.keys(rooms),catalog.themes.map(({id})=>id))
 assert.deepEqual(Object.keys(stocks).sort(),catalog.materials.map(({id})=>id).sort())
 for(const stock of Object.values(stocks) as {light:number;edge:string}[]){assert.ok(stock.light>=0&&stock.light<=1);assert.match(stock.edge,/^#[0-9a-f]{6}$/)}
 const y=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i]!,0)
 const contrast=(a:string,b:string)=>{const [high,low]=[y(a),y(b)].sort((m,n)=>n-m);return (high!+.05)/(low!+.05)}
 // Titles and solid buttons use exactly these pairs.
 for(const [id,{lamp,ink,shade}] of Object.entries(rooms) as [string,{lamp:string;ink:string;shade:string}][]){assert.ok(contrast(lamp,shade)>=7,id+' lamp');assert.ok(contrast(ink,shade)>=10,id+' ink')}
})
test('rooms, windows and fonts are complete, small and licensed',()=>{
 const folder=(name:string)=>readdirSync(at(`assets/site/${name}/`)).map(file=>({file,size:statSync(at(`assets/site/${name}/${file}`)).size}))
 const themes=catalog.themes.map(({id})=>id),names=(name:string)=>folder(name).map(({file})=>file).sort()
 assert.deepEqual(names('rooms'),themes.map(id=>id+'.webp').sort())
 assert.deepEqual(names('windows'),themes.flatMap(id=>[id+'.webp',id+'-soft.webp']).sort())
 for(const {file,size} of folder('rooms'))assert.ok(size>1000&&size<40_000,file+' '+size)
 for(const {file,size} of folder('windows'))assert.ok(size>200&&size<30_000,file+' '+size)
 const fonts=folder('fonts');assert.ok(fonts.filter(({file})=>file.endsWith('.woff2')).reduce((sum,{size})=>sum+size,0)<300_000)
 for(const [,url] of text('site-fonts.css').matchAll(/url\('\.\/assets\/site\/fonts\/([^']+)'\)/g))assert.ok(fonts.some(({file})=>file===url),url)
 for(const face of ['Marcellus','CactusClassicalSerif','ShipporiMincho','GowunBatang','WDXLLubrifont'])assert.match(text(`assets/site/fonts/OFL-${face}.txt`),/SIL OPEN FONT LICENSE/)
})
