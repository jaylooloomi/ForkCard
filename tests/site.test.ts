import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {brotliDecompressSync} from 'node:zlib'
import {catalog} from '../src/assets/catalog.ts'
import {locales} from '../src/config.ts'
import {siteCopy} from '../src/site-copy.ts'
import {archedThemes} from '../src/site/arched.ts'
import {runsDown,titleOf} from '../src/site/title.ts'
import {finishLabels} from '../src/text-finish.ts'
import {previewMessage} from '../src/preview-copy.ts'
import {showcaseCopy} from '../src/showcase-copy.ts'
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
const works=(locale:string,axis?:string)=>(Object.entries(json(`locales/works/${locale}.json`)) as [string,Record<string,string[]>][]).filter(([name])=>!axis||name===axis).flatMap(([,book])=>Object.values(book).map(pair=>pair[0]!))
test('a size is never torn apart, and French signs keep the space before them',()=>{
 for(const locale of locales){
  const said=[...Object.values(siteCopy[locale]),...finishLabels(locale).options,...Object.values(showcaseCopy[locale].presets),...(['loading','fallback','failed'] as const).map(phase=>previewMessage(locale,phase,true))]
  for(const line of said){assert.doesNotMatch(line,/ ×|× /,line);if(locale==='fr')assert.doesNotMatch(line,/ [:;!?»]|« /,line)}
  assert.equal(said.filter(line=>/\d\u00a0×\u00a0\d/.test(line)).length,2,locale)
 }
})
/** Words that lean on what follows them. A line that ends on one reads as a mistake. */
const leaning={
 en:'a an the of on in at to by for from with under past through into and or behind',
 de:'der die das den dem des ein eine einen einem einer im in ins am an auf aus bis zum zur beim vom von mit nach vor unter unterm hinter und durchs ohne',
 fr:'le la les un une des du de au aux en dans sur sous par pour et à sans avec après avant',
 es:'el la los las un una de del al en con sin por para y bajo tras entre sobre hasta a se su',
 pt:'o a os as um uma de do da dos das ao aos à às no na nos nas num numa em com sem por para e sob sobre entre até'
}
test('titles are broken where a reader would pause, and no line is left alone',()=>{
 assert.deepEqual(titleOf('Two|at the Window'),{lines:['Two','at the Window'],title:'Two at the Window'})
 assert.deepEqual(titleOf('ひと筆|アンパサンド'),{lines:['ひと筆','アンパサンド'],title:'ひと筆アンパサンド'})
 assert.deepEqual(titleOf('쓸고 나면|또 단풍').title,'쓸고 나면 또 단풍')
 const width=(line:string)=>[...line].reduce((sum,char)=>sum+(char.codePointAt(0)!>0x2e00?1:.5),0)
 for(const locale of locales){
  const headings=[siteCopy[locale].saveTitle,siteCopy[locale].showTitle]
  for(const marked of [...works(locale),...headings]){
   const {lines}=titleOf(marked)
   for(const line of lines)assert.ok(line&&line===line.trim(),marked)
   // "Und" is the noun here: the sign itself.
   if(marked!=='Ein Und|in einem Schwung')for(const line of lines.slice(0,-1))assert.ok(!(leaning[locale as keyof typeof leaning]??'').split(' ').includes(line.split(' ').at(-1)!.toLowerCase()),marked)
  }
  if(runsDown(locale))continue
  // Beside the card the longest line sets the size, so a long title must not stay on one.
  for(const marked of [...works(locale,'themes'),...headings]){
   const lines=titleOf(marked).lines.map(width)
   assert.ok(lines.length<=3&&(lines.length>1||lines[0]!<=7.5),marked+' is one long line')
   assert.ok(lines.at(-1)!>=.28*Math.max(...lines),marked+' ends on a scrap')
  }
 }
})
/** The characters a WOFF2 file can draw, read from its own table. */
function drawable(file:string){
 const data=readFileSync(at('assets/site/fonts/'+file)),tables=data.readUInt16BE(12);let p=48,offset=0,start=-1
 const number=()=>{let value=0;for(;;){const byte=data[p++]!;value=value*128+(byte&127);if(!(byte&128))return value}}
 for(let i=0;i<tables;i++){
  const flags=data[p++]!,tag=flags&63,version=flags>>6;if(tag===63)p+=4
  let size=number();if(tag===10||tag===11?version!==3:version!==0)size=number()
  if(tag===0)start=offset
  offset+=size
 }
 const cmap=brotliDecompressSync(data.subarray(p,p+data.readUInt32BE(20))).subarray(start),found=new Set<number>()
 for(let i=0;i<cmap.readUInt16BE(2);i++){
  const at=cmap.readUInt32BE(8+i*8),format=cmap.readUInt16BE(at)
  if(format===12)for(let k=0;k<cmap.readUInt32BE(at+12);k++)for(let c=cmap.readUInt32BE(at+16+k*12);c<=cmap.readUInt32BE(at+20+k*12);c++)found.add(c)
  if(format===4){const n=cmap.readUInt16BE(at+6);for(let k=0;k<n;k+=2)for(let c=cmap.readUInt16BE(at+16+n+k);c<=cmap.readUInt16BE(at+14+k)&&c<0xffff;c++)found.add(c)}
 }
 return found
}
test('a title, a language name and a sample of print are each drawn in one face',()=>{
 const css=text('site-fonts.css'),faces=new Map<string,Set<number>>()
 for(const [,family,file,range] of css.matchAll(/font-family:'([^']+)';src:url\('[^']*\/([^']+)'\)[^}]*?(?:unicode-range:([^;}]+))?\}/g)){
  const glyphs=drawable(file!),set=faces.get(family!)??new Set<number>()
  // A range that promises more than its file holds would call the file for nothing.
  if(range)for(const part of range.split(',')){const c=parseInt(part.slice(2),16);assert.ok(glyphs.has(c),file+' lacks '+String.fromCodePoint(c));set.add(c)}
  else for(const c of glyphs)set.add(c)
  faces.set(family!,set)
 }
 const latin=faces.get('Title Latin')!,own={'zh-TW':'Title Han',ja:'Title Kana',ko:'Title Hangul'} as Partial<Record<string,string>>
 const samples={'zh-TW':['方寸','繁體中文'],ja:['方寸','日本語'],ko:['명함','한국어'],de:['Deutsch','Aa'],fr:['Français'],es:['Español'],pt:['Português']} as Partial<Record<string,string[]>>
 for(const locale of locales){
  const face=own[locale]?faces.get(own[locale]!)!:latin
  for(const marked of [...works(locale),siteCopy[locale].saveTitle,siteCopy[locale].showTitle,...finishLabels(locale).options,...samples[locale]??[]])for(const char of titleOf(marked).title.replaceAll('\u00ad','')){
   const c=char.codePointAt(0)!;assert.ok((c>0x2e00?face:latin).has(c),`${locale} ${marked}: ${char}`)
  }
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
