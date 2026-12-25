import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {brotliDecompressSync} from 'node:zlib'
import {breakLines,cardLayout,COLUMN,measure} from '../src/card-layout.ts'
import {locales,type Profile} from '../src/config.ts'
import {steadyCard} from './fixtures/steady-card.ts'
const read=(path:string)=>readFileSync(new URL(path,import.meta.url),'utf8')
const demo=JSON.parse(read('./fixtures/demo-profile.json')) as Profile
/** The advance width of every character in a WOFF2 file, in ems. */
function advances(file:string){
 const f=readFileSync(new URL('../src/assets/fonts/'+file,import.meta.url)),names=['cmap','head','hhea','hmtx','maxp','name','OS/2','post','cvt ','fpgm','glyf','loca','prep','CFF ','VORG','EBDT','EBLC','gasp','hdmx','kern','LTSH','PCLT','VDMX','vhea','vmtx','BASE','GDEF','GPOS','GSUB']
 let at=48,offset=0;const tables=new Map<string,number>()
 const number=()=>{let n=0,b;do{b=f[at++]!;n=n*128+(b&127)}while(b&128);return n}
 for(let i=0;i<f.readUInt16BE(12);i++){
  const flags=f[at++]!,tag=(flags&63)===63?f.toString('latin1',at,at+=4):names[flags&63]??String(flags&63),version=flags>>6,length=number()
  const packed=(tag==='glyf'||tag==='loca'?version===0:version!==0)?number():length
  if(tag==='hmtx')assert.equal(version,0);tables.set(tag,offset);offset+=packed
 }
 const d=brotliDecompressSync(f.subarray(at,at+f.readUInt32BE(20))),em=d.readUInt16BE(tables.get('head')!+18),full=d.readUInt16BE(tables.get('hhea')!+34),cmap=tables.get('cmap')!,widths=new Map<string,number>()
 for(let i=0;i<d.readUInt16BE(cmap+2);i++){
  const t=cmap+d.readUInt32BE(cmap+8+i*8);if(d.readUInt16BE(t)!==4)continue
  const n=d.readUInt16BE(t+6)
  for(let s=0;s<n;s+=2){
   const end=d.readUInt16BE(t+14+s),start=d.readUInt16BE(t+16+n+s),delta=d.readUInt16BE(t+16+2*n+s),range=t+16+3*n+s,skip=d.readUInt16BE(range)
   for(let c=start;c<=end&&c<65535;c++){const glyph=skip?d.readUInt16BE(range+skip+2*(c-start)):c;if(glyph||!skip)widths.set(String.fromCharCode(c),d.readUInt16BE(tables.get('hmtx')!+4*Math.min((glyph+(skip&&!glyph?0:delta))&65535,full-1))/em)}
  }
 }
 return widths
}
test('text is measured as wide as the hosted fonts print it',()=>{
 for(const [face,weight,file] of [['serif',400,'letter-400'],['serif',700,'letter-700'],['sans',400,'grotesk-400'],['sans',700,'grotesk-700']] as const){
  const real=advances(file+'.woff2'),say=(text:string)=>measure(text,{face,weight,tracking:0})
  for(let c=32;c<127;c++){const char=String.fromCharCode(c);assert.ok(Math.abs(say(char)-real.get(char)!)<=.0011,`${file} ${char} ${say(char)} ${real.get(char)}`)}
  for(const char of 'ÄÖÜäöüßéèêëàâçîïôûñáíóúãõÅØøŁłÆæœ·–—’…«»')assert.ok(Math.abs(say(char)-real.get(char)!)<=.02,`${file} ${char} ${say(char)} ${real.get(char)}`)
 }
 for(const text of ['林婷璇','リンティン','린팅','（）'])assert.equal(measure(text,{face:'sans',weight:400,tracking:0}),text.length)
})
test('lines break between words and between Han, never before a closing mark, and lose nothing',()=>{
 const wide=(text:string)=>Array.from(text).length
 assert.deepEqual(breakLines('88 Weiguang Rd., Xinyi, Taipei',16,wide),['88 Weiguang Rd.,','Xinyi, Taipei'])
 assert.deepEqual(breakLines('台北市信義區，微光路',6,wide),['台北市信義','區，微光路'])
 assert.deepEqual(breakLines('技術長（CTO）',7,wide),['技術長','（CTO）'])
 assert.deepEqual(breakLines('hello@small-wonder.example',14,wide),['hello@small-','wonder.example'])
 assert.deepEqual(breakLines('멀티 에이전트 워크플로',7,wide),['멀티 에이전트','워크플로'])
 assert.deepEqual(breakLines('  ',7,wide),[])
 for(const text of ['a.very-long-unbroken-address@example.com','Donaudampfschifffahrtsgesellschaftskapitän','台北市信義區微光路八十八號，微光大樓（二樓）'])for(const room of [1,3,7,12]){
  const lines=breakLines(text,room,wide);assert.equal(lines.join('').replace(/\s/g,''),text.replace(/\s/g,''));if(room>3)assert.ok(lines.every(line=>wide(line)<=room))
 }
})
test('the demo card has the same places in all eight languages',()=>{
 const lines=steadyCard(demo)
 // One line each, at full size or close to it; only the tagline of the demo is long enough for two.
 for(const locale of locales)for(const [field,line] of Object.entries(lines[locale])){
  assert.ok(line.text.split('\n').length<=(field==='tagline'?2:1),locale+' '+field)
  assert.ok(line.size>=line.pitch*.7,`${locale} ${field} ${line.size}`)
 }
 for(const field of ['telephone','email','address'] as const)assert.ok(lines.en[field]!.size/1500*90/25.4*72>=8,'8pt on a card of 90 mm')
})
const long:Profile={
 name:'Dr. Maximiliana Alexandra von Hohenzollern-Sigmaringen',alternateName:'',title:'Senior Vice President for International Programme Development and Partnerships',company:'',material:'walnut',theme:'coffee',locale:'de',
 headline:'Interdisciplinary Climate Systems Research and Communication',tagline:'We help cities, harbours and river communities to understand what is coming, to decide together, and to build what will still stand in a hundred years.',
 expertise:['Hydrological modelling of river deltas and tidal estuaries','Participatory planning with residents, farmers and authorities','Science communication','a fourth is not printed'],
 telephone:'+49 30 901820-4711 / +49 151 23456789012',email:'maximiliana.von.hohenzollern-sigmaringen@climate-systems-institute.example.org',address:'Institut für Klimasystemforschung, Alexander-von-Humboldt-Straße 1234, Aufgang C, 14473 Potsdam',
 links:[{label:'Publications',url:'https://example.org/p'},{label:'Institute of Climate Systems',url:'https://example.org/i'},{label:'Not printed',url:'http://example.org'}],
 localized:{'zh-TW':{name:'馬克西米利安娜',alternateName:'Maximiliana von Hohenzollern-Sigmaringen',title:'國際專案發展與夥伴關係資深副總裁',company:'氣候系統跨領域研究所',tagline:'',expertise:['水文模型'],telephone:'',address:'14473 波茨坦市亞歷山大・馮・洪堡大街一二三四號氣候系統跨領域研究所Ｃ棟'},ja:{tagline:'都市・港・川沿いの地域が、これから起こることを理解し、共に決め、百年後にも残るものを築くお手伝いをします。'},ko:{title:'국제 프로그램 개발 및 파트너십 담당 수석 부사장'}}
}
test('so has a card with very long and with missing fields, and nothing leaves the column or the card',()=>{
 const lines=steadyCard(long)
 // What only Chinese has keeps its place there; what Chinese leaves out keeps it in the others.
 assert.ok(lines['zh-TW'].company&&!lines.de.company&&!lines['zh-TW'].telephone&&!lines['zh-TW'].tagline&&!lines['zh-TW'].area2)
 assert.ok(lines.de.name!.text.includes('\n')&&lines.de.email!.text.includes('\n'))
 for(const locale of locales)for(const line of Object.values(lines[locale]))assert.ok(line.size>15,'still to be read')
 assert.equal(lines.de.links!.text,'Publications Institute of Climate Systems')
 // An endless text gets smaller and smaller, and is still all there.
 steadyCard({...long,tagline:'word '.repeat(400),address:'x'.repeat(900),links:Array.from({length:40},(_,i)=>({label:'Link number '+i,url:'https://example.org/'+i}))})
})
test('a field that nobody filled in takes no room',()=>{
 const bare:Profile={name:'Sam Example',alternateName:'',title:'',company:'',material:'walnut',theme:'coffee',locale:'de'},lines=steadyCard(bare)
 assert.equal(lines.de.name!.top,300)
 assert.ok(cardLayout({...bare,email:'sam@example.org'}).lines.de.name!.top<lines.de.name!.top)
 for(const locale of locales)assert.deepEqual(Object.keys(lines[locale]),['name','headline'])
 const full=cardLayout({...bare,alternateName:'S.',title:'Baker',company:'Bakery'}),some=cardLayout({...bare,company:'Bakery'})
 // The company moves up to where the title stood, with the space that parts the two groups.
 assert.ok(some.lines.de.company!.top<full.lines.de.title!.top&&some.rules.front.top<full.rules.front.top)
 assert.equal(cardLayout(bare),cardLayout(bare),'worked out once')
})
test('the stylesheet takes its places from the layout, in the units of the saved picture',()=>{
 const css=read('../src/card-copy.css'),contact=read('../src/contact-card.css'),qr=read('../src/card-qr.css')
 assert.deepEqual([COLUMN.left/1500,COLUMN.width/1500],[.085,.54])
 assert.match(css,/--pt:calc\(1cqw \/ 15\)/)
 for(const name of ['left','top','width','height'])assert.ok(css.includes(`${name}:calc(var(--${name})*var(--pt))`),name)
 assert.match(css,/padding-top:calc\(var\(--drop\)\*var\(--pt\)\);white-space:pre/)
 assert.match(css,/font:var\(--weight\) calc\(var\(--size\)\*var\(--pt\)\)\/calc\(var\(--pitch\)\*var\(--pt\)\)/)
 // The foil and the relief are a second copy of the text: it has to lie exactly on the first.
 assert.match(css,/position:absolute;inset:0;padding:inherit/)
 for(const sheet of [css,contact,qr]){
  assert.doesNotMatch(sheet,/\[lang[^{]*\{[^}]*(font-size|line-height|width|height|margin|padding|top|left)/,'no language has a layout of its own')
  assert.doesNotMatch(sheet,/@media[^{]*(width|height|orientation)/,'nor has a window')
  assert.doesNotMatch(sheet,/overflow-wrap|hyphens:auto|data-long/)
 }
 assert.match(qr,/#qr-caption\{[^}]*white-space:pre/)
})
