import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {brotliDecompressSync} from 'node:zlib'
import {catalog} from '../src/assets/catalog.ts'
import {locales} from '../src/config.ts'
import {siteCopy} from '../src/site-copy.ts'
import {cut,titleOf,wordsOf,type Place} from '../src/site/title.ts'
import {lay} from '../src/site/words.ts'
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
const works=(locale:string,axis?:string,column=0)=>(Object.entries(json(`locales/works/${locale}.json`)) as [string,Record<string,string[]>][]).filter(([name])=>!axis||name===axis).flatMap(([,book])=>Object.values(book).map(pair=>pair[column]!))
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
  if(locale==='zh-TW'||locale==='ja')continue
  // Beside the card the longest line sets the size, so a long title must not stay on one.
  for(const marked of [...works(locale,'themes'),...headings]){
   const lines=titleOf(marked).lines.map(width)
   assert.ok(lines.length<=3&&(lines.length>1||lines[0]!<=7.5),marked+' is one long line')
   assert.ok(lines.at(-1)!>=.28*Math.max(...lines),marked+' ends on a scrap')
  }
 }
})
/** Near enough to Marcellus: half an em a letter, less for a space. */
const ems=(line:string)=>[...line].reduce((sum,char)=>sum+(char>'\u2e00'?1:char===' '?.27:/[il,’'.!|-]/.test(char)?.28:/[A-ZMWmw]/.test(char)?.75:.5),0)
test('a title is set as large as its place allows, in as many lines as that takes, and never leaves the place',()=>{
 const column:Place={along:555,across:210,most:139,lead:1.06,spread:.42,upright:1},row:Place={along:275,across:80,most:48,lead:1.12,spread:0,upright:0}
 const poster=cut('Ein Keimling|leuchtet',column,ems);assert.deepEqual(poster.lines,['Ein Keimling','leuchtet']);assert.ok(poster.size>85,'large like a poster')
 assert.deepEqual(cut('Two|at the Window',{...column,across:90},ems).lines,['Two at the Window'],'a narrow column holds one line')
 // Ideographs stand as one column and spread over its height; the marks of a Japanese title join without a space.
 const inscription=cut('一盞新芽',column,ems);assert.deepEqual(inscription.lines,['一盞新芽']);assert.ok(inscription.size>120&&inscription.track>0)
 assert.deepEqual(cut('ひと筆|アンパサンド',column,ems).lines,['ひと筆アンパサンド'])
 for(const locale of locales)for(const marked of works(locale))for(const place of [column,row,{...column,along:180,across:120},{...row,along:290,across:37,most:31,lead:1.2}]){
  const {lines,size,track}=cut(marked,place,ems)
  assert.equal(lines.join('').replaceAll(' ',''),titleOf(marked).title.replaceAll(' ',''),'nothing is lost')
  assert.ok(size<=place.most&&size*lines.length*place.lead<=place.across+1e-6,`${marked} fits across`)
  for(const line of lines)assert.ok((ems(line)-(place.upright?(line.split('一').length-1)*.56:0))*size+track*size*([...line].length-.92)<=place.along+1e-6,`${marked} fits along`)
 }
 // Of the names under the frames, which stand on two lines, those of a phone have the least room.
 for(const locale of locales)for(const plain of works(locale,undefined,1))assert.ok(cut(wordsOf(plain),{...row,along:106,across:32.4,most:13.5,lead:1.2},ems).size>=12.4,`${locale} ${plain}`)
 assert.deepEqual(cut(wordsOf('活版コットンペーパー'),{...column,along:121,across:37.8,most:14,lead:1.35,spread:.09},ems).lines.length,2,'even ideographs part before they become too small to read')
 assert.equal(wordsOf('グラフィックデザイン').replaceAll('|',''),'グラフィックデザイン');assert.doesNotMatch(wordsOf('ヘアライン仕上げのチタン'),/\|[ぁ-んー]/,'no line begins with a particle')
 assert.deepEqual(cut(wordsOf('Letterpress-Baumwollpapier'),{...row,along:120,across:32,most:13.5,lead:1.2},ems).lines,['Letterpress-','Baumwollpapier'],'an ordinary name may part at its hyphen')
})
/** Just enough of an element for words that lie on one another. */
class Layer{
 lang='';textContent='';children:Layer[]=[];names=new Set<string>();attributes=new Map<string,string>()
 classList={add:(name:string)=>{this.names.add(name)},toggle:(name:string,on:boolean)=>{if(on)this.names.add(name);else this.names.delete(name)}}
 get childElementCount(){return this.children.length}
 setAttribute(name:string,value:string){this.attributes.set(name,value)}removeAttribute(name:string){this.attributes.delete(name)}
 replaceChildren(...layers:Layer[]){this.children=layers}
}
test('all translations of a label lie in one place in every state, and one of them is seen and read out',()=>{
 (globalThis as unknown as Record<string,unknown>).document={createElement:()=>new Layer()}
 const place=new Layer(),el=place as unknown as HTMLElement,say=(lang:typeof locales[number])=>[siteCopy[lang].pause,siteCopy[lang].play]
 const seen=()=>place.children.filter(layer=>layer.names.has('on')).map(layer=>[layer.lang,layer.textContent])
 lay(el,say,'de');const layers=place.children
 assert.equal(layers.length,16);assert.deepEqual(seen(),[['de',siteCopy.de.pause]]);assert.equal(layers.filter(layer=>!layer.attributes.has('aria-hidden')).length,1)
 lay(el,say,'pt',1);assert.deepEqual(seen(),[['pt',siteCopy.pt.play]]);assert.equal(place.children,layers,'a change of language builds nothing')
 lay(el,lang=>siteCopy[lang].failed,'fr');assert.equal(place.children.length,8);assert.deepEqual(seen(),[['fr',siteCopy.fr.failed]])
 delete (globalThis as unknown as Record<string,unknown>).document
})
test('the language decides faces and words, never sizes or places, and no label is much longer than the others',()=>{
 const css=text('site.css').replace(/\/\*[\s\S]*?\*\//g,'')
 assert.doesNotMatch(css,/:lang\(|data-title/)
 for(const [rule] of css.matchAll(/[^{}]*\[lang(?:=[\w-]+)?\][^{}]*\{[^}]*\}/g))assert.doesNotMatch(rule,/font-size|width|height|margin|line-height/,rule)
 // Every button is as wide as its longest translation in all eight languages.
 const long=(word:string)=>[...word].reduce((sum,char)=>sum+(char>'\u2e00'?2:1),0)
 for(const locale of locales)for(const key of ['customise','done','reset','spread','gather','seeBack','seeFront','pause','play','save','showcase','toCard','download','share'] as const)assert.ok(long(siteCopy[locale][key])<=15,`${locale} ${key}`)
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
test('all sixty frames can be reached on the strip, the reel and the wall, and none leaves the page',()=>{
 for(const [tile,width] of [[96,1286],[157,1345],[200,1744]] as const)for(const open of [0,1,29,58,59]){
  const frames=strip(60,open,tile,width)
  assert.equal(frames.length,60)
  frames.forEach((frame,k)=>{
   if(k)assert.ok(frame.x-frames[k-1]!.x>=4,'a visible slice of each')
   assert.ok(frame.x-tile*frame.s/2>=-1&&frame.x+tile*frame.s/2<=width+1,`${open}/${k} inside`)
   assert.ok(frame.s<=FOCAL+1e-9&&frame.s<=frames[open]!.s+1e-9,'the open one is the largest')
  })
 }
 const row=strip(8,3,157,1345);row.forEach((frame,k)=>{if(k)assert.ok(frame.x-row[k-1]!.x>=157*frame.s,'eight print finishes do not overlap')})
 const middle=reel(60,20,240,390)[20]!;assert.equal(middle.x,195)
 for(const [tile,width,height,compact,head] of [[157,1345,480,false,0],[96,1286,400,false,0],[200,1744,760,false,0],[230,390,450,true,0],[230,360,300,true,24],[330,820,700,true,0]] as const){
  const count=head?8:60,grid=wall(count,tile,width,height,compact,head),frames=wallFrames(count,grid,tile,0),w=tile*grid.s,h=w*7/9
  assert.ok(grid.columns*grid.rows>=count)
  frames.forEach((a,i)=>{
   assert.ok(a.x-w/2>=-1&&a.x+w/2<=width+1,'inside the page')
   if(!compact)assert.ok(a.y<=height+1&&a.y-h>=-1,'the wall fits without scrolling')
   for(const b of frames.slice(i+1))assert.ok(Math.abs(a.x-b.x)>=w||Math.abs(a.y-b.y)>=h+head,'frames do not cover each other')
  })
 }
})
test('the light of each room and the edge of each stock match the works themselves',()=>{
 const rooms=json('assets/site/rooms.json'),stocks=json('assets/site/stocks.json')
 assert.deepEqual(Object.keys(rooms),catalog.themes.map(({id})=>id))
 assert.deepEqual(Object.keys(stocks).sort(),catalog.materials.map(({id})=>id).sort())
 for(const stock of Object.values(stocks) as {light:number;edge:string}[]){assert.ok(stock.light>=0&&stock.light<=1);assert.match(stock.edge,/^#[0-9a-f]{6}$/)}
 const y=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i]!,0)
 const contrast=(a:string,b:string)=>{const [high,low]=[y(a),y(b)].sort((m,n)=>n-m);return (high!+.05)/(low!+.05)}
 // Titles and solid buttons use exactly these pairs.
 for(const [id,{lamp,ink,shade}] of Object.entries(rooms) as [string,{lamp:string;ink:string;shade:string}][]){assert.ok(contrast(lamp,shade)>=7,id+' lamp');assert.ok(contrast(ink,shade)>=10,id+' ink')}
})
test('rooms, prints and fonts are complete, small and licensed',()=>{
 const folder=(name:string)=>readdirSync(at(`assets/site/${name}/`)).map(file=>({file,size:statSync(at(`assets/site/${name}/${file}`)).size}))
 const themes=catalog.themes.map(({id})=>id),names=(name:string)=>folder(name).map(({file})=>file).sort()
 assert.deepEqual(names('rooms'),themes.map(id=>id+'.webp').sort())
 assert.deepEqual(names('prints'),themes.flatMap(id=>[id+'.webp',id+'-soft.webp']).sort())
 for(const {file,size} of folder('rooms'))assert.ok(size>1000&&size<40_000,file+' '+size)
 for(const {file,size} of folder('prints'))assert.ok(size>200&&size<65_000,file+' '+size)
 const fonts=folder('fonts');assert.ok(fonts.filter(({file})=>file.endsWith('.woff2')).reduce((sum,{size})=>sum+size,0)<300_000)
 for(const [,url] of text('site-fonts.css').matchAll(/url\('\.\/assets\/site\/fonts\/([^']+)'\)/g))assert.ok(fonts.some(({file})=>file===url),url)
 for(const face of ['Marcellus','CactusClassicalSerif','ShipporiMincho','GowunBatang','WDXLLubrifont'])assert.match(text(`assets/site/fonts/OFL-${face}.txt`),/SIL OPEN FONT LICENSE/)
})
