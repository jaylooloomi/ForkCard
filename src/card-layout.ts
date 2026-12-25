import {cardTypography} from './card-fonts.ts'
import {locales,profileForLocale,safeHttpsUrl,type Locale,type Profile} from './config.ts'
import {contactRows} from './contact-card.ts'
import {copy} from './locales/strings.ts'

/** Where every line of the card stands, for the live card and for the saved
 * picture alike, in the 1500 × 900 units of that picture. There is one layout
 * for all eight languages: a line that any of them has keeps its place in all
 * of them, with room for as many lines of text as the longest of them needs.
 * Another language changes the words and, where they are long, their size. */
export type Side='front'|'back'
type Letter={face:'serif'|'sans';weight:number;tracking:number}
export const CONTACTS=['telephone','email','address'] as const,AREAS=['area1','area2','area3'] as const
export type Field='name'|'alternate'|'title'|'company'|typeof CONTACTS[number]|'headline'|'tagline'|typeof AREAS[number]|'links'
/** The full size of the type, the height of a line, the space to the line above and the margin for a sign. */
const FIELDS:Record<Field,{face:Letter['face'];weight?:number;size:number;pitch:number;gap?:number;left?:number}>={
 name:{face:'serif',size:93,pitch:106},
 alternate:{face:'sans',size:42,pitch:50.4,gap:6.75},
 title:{face:'sans',weight:700,size:43.5,pitch:52.5},
 company:{face:'sans',size:37.5,pitch:47.7,gap:9.6},
 telephone:{face:'sans',size:47.25,pitch:58.1,left:54},
 email:{face:'sans',size:47.25,pitch:58.1,gap:8.1,left:54},
 address:{face:'sans',size:47.25,pitch:58.1,gap:8.1,left:54},
 headline:{face:'serif',size:67.5,pitch:78},
 tagline:{face:'sans',size:47.25,pitch:58.1},
 area1:{face:'sans',size:47.25,pitch:58.1,left:27},
 area2:{face:'sans',size:47.25,pitch:58.1,gap:7.5,left:27},
 area3:{face:'sans',size:47.25,pitch:58.1,gap:7.5,left:27},
 links:{face:'sans',size:27,pitch:35}
}
/** The text column ends where the printed picture begins. */
export const COLUMN={left:127.5,width:810}
/** Groups of lines with the space above them. The front may run down beside its picture, the back ends above it. */
const FACES:Record<Side,{top:number;bottom:number;rule:{width:number;height:number};groups:[number,...(Field|'rule')[]][]}>={
 front:{top:93.6,bottom:828,rule:{width:255,height:2.4},groups:[[0,'name','alternate'],[24.75,'title','company'],[24,'rule'],[25.5,...CONTACTS]]},
 back:{top:76.5,bottom:510,rule:{width:180,height:2.4},groups:[[0,'headline'],[16.5,'rule'],[16.5,'tagline'],[18,...AREAS],[15,'links']]}
}
export const QR={left:1027.5,top:58.5,size:405,caption:{top:457.5,pitch:27,size:21,tracking:.055}}
/** Links of the owner stand in a row, this many of their own letters apart. */
export const LINK_GAP=.75
/** A line in one language may shrink this far before all languages get a second line for it. */
const SMALLEST=.8
/** Half of what a letter stands higher above its baseline than it hangs below it, in both hosted faces. */
const RISE={serif:.3615,sans:.341}

/* Advance widths of the hosted Latin faces in thousandths of an em, two digits
   to the base of 36 each. Text is measured with these and never with the page,
   so the layout is there before any font is and does not change when one comes. */
const GLYPHS=String.fromCharCode(...Array.from({length:95},(_,i)=>32+i))+'·«»ßÆæŒœØøıŁłĐđÐðÞþ–—‘’“”„•…°'
const ADVANCES={
 serif400:'688k9ci0gekiqo4d9m9mhcfg70bk6qdoi0cggiezgifpgge1g5gk6w77e8fge8dqokjsiujclphygjl1n0ald2l2h2oylkm2igm2jugeirknjgsok3iyho92do96ddd86ef2gge3gsega6fih48c8cgi8gpwh4g7guggckcya4gufamieqfed6as7cashp7lfefei8r2mwrgoxm2g38eh58glogqlog8ikgmebmq5v5tbgbzbya4niaz',
 serif700:'5u98beioh4mwrm5iamamhbfq8mb88adyjidlhugfiegyhyfai6hz8c8oejfqejftqgl4kkjsmoishkliocc2ffn0i0qjlgm8kcm8lyhgk1l2kiu9kmjgi4a7dxaed8e17jg4hgezhsf6bsgkie9a9ahq9araidgwhwhie1e6bii2funwfzgce6bj8hbjhr8mhihikgsangsypcm8go98i19amohmmoh0kihefco27a7aegemeocgr4b0',
 sans400:'7e6y83mcg4luke4fadaddcfa52f15iawj08og0gfgvgyhgeugwhg5m6bfafafaekrxiggrjxj4fpevl2ix6idxg8enndj7lig4ligig4fli7ilqwgrg4f18qaw8qhaic5xf4hefwhffs9gfifz6o6re067orfyghhehfaadyawfxenl7dsfgcqbv6ibvfa5ickckibpcpeuyr7lkgl67fd6zjpirjph7g4heilo95u5ua7a79oa0fq9j',
 sans700:'6j8la7ntgsp2lp5hb9b9e9g36ug070bvjka4g1gri2hahmexhlhn727qg3g3g3eyt2jphqkijng7fglmju7kf1i5fiomk9lsh2lshjgsglj1jmsaimhng1ahbvahitk56jgai7gvi7gqabgkh67m7mg27fq5h5gyi7i7bdesc1h4fpmsfvgsdmd27kd2g370eaeajrq9q8uir4llgi7fg787jzj1jzhsh2i7jcpi7373clclcmarj3a3'
}
const HAN='\\u2e80-\\u9fff\\uf900-\\ufaff\\ufe30-\\ufe4f\\uff00-\\uff60\\u{20000}-\\u{3ffff}',HANGUL='\\u1100-\\u11ff\\uac00-\\ud7af'
const OPEN='（「『【〔《〈［｛',CLOSE='）」』】〕》〉］｝、。，．・：；！？ー～々ぁぃぅぇぉっゃゅょァィゥェォッャュョ'
const square=new RegExp(`[${HAN}${HANGUL}]|\\p{Extended_Pictographic}`,'u'),mark=/\p{M}/u
/** Words, and single Han and kana, with the marks that may not begin or end a line. */
const words=new RegExp(`[${OPEN}]*(?:[${HAN}]|[^\\s${HAN}]+)[${CLOSE}]*\\s*`,'gu')
const known=new Map<string,number>()
function advance(char:string,face:keyof typeof ADVANCES){
 const seen=known.get(face+char);if(seen!==undefined)return seen
 // A letter with an accent is as wide as without it.
 const at=GLYPHS.indexOf(GLYPHS.includes(char)?char:char.normalize('NFD')[0]!)
 const width=at>=0?parseInt(ADVANCES[face].slice(2*at,2*at+2),36)/1000:mark.test(char)?0:square.test(char)?1:.64
 known.set(face+char,width);return width
}
/** The width of a text in ems. */
export function measure(text:string,{face,weight,tracking}:Letter){
 const table=`${face}${weight===700?700:400}` as const
 let sum=0;for(const char of text)sum+=advance(char,table)+tracking
 return sum
}
/** Breaks a text at spaces and between Han or kana; a word that fills more than
 * a line, such as an address on the net, after its signs, and failing that
 * anywhere. The widths of two pieces of text have to add up. */
export function breakLines(text:string,room:number,wide:(text:string)=>number):string[]{
 if(wide(text.trimEnd())<=room)return text.trim()?[text.trim()]:[]
 const lines:string[]=[];let line='',full=0
 const put=(piece:string)=>{
  if(line&&full+wide(piece.trimEnd())>room){lines.push(line.trimEnd());line='';full=0}
  line+=piece;full+=wide(piece)
 }
 for(const word of text.match(words)??[]){
  if(wide(word.trimEnd())<=room)put(word)
  else for(const part of word.match(/[^-@._/]+[-@._/]*|[-@._/]+/g)!)if(wide(part.trimEnd())<=room)put(part);else part.match(/\P{M}\p{M}*/gu)?.forEach(char=>put(char))
 }
 if(line.trim())lines.push(line.trimEnd())
 return lines
}
type Text={text:string;letter:Letter}
const linesOf=({text,letter}:Text,room:number)=>breakLines(text,room,part=>measure(part,letter))
/** The largest type, up to `size`, with which these texts take no more than `lines` lines. */
function fit(texts:readonly Text[],size:number,width:number,lines=1){
 while(size>1&&texts.some(text=>linesOf(text,width/size).length>lines))size*=.99
 return size
}
/** Lines of one length read better than a full one and a leftover word. */
function even(text:Text,room:number){
 const lines=linesOf(text,room);if(lines.length<2)return lines
 let least=room/2
 for(let i=0;i<9;i++){const mid=(least+room)/2;if(linesOf(text,mid).length>lines.length)least=mid;else room=mid}
 return linesOf(text,room)
}

/** What is printed in one language. A field that is left out is not there. */
function wordsOf(profile:Profile,locale:Locale):Partial<Record<Field,string>>{
 const info=profileForLocale(profile,locale),areas=(info.expertise??[]).filter(area=>typeof area==='string'&&area.trim())
 const given={
  name:info.name,alternate:info.alternateName===info.name?'':info.alternateName,title:info.title,company:info.company,
  ...Object.fromEntries(contactRows(info,locale).map(row=>[row.id,row.value])),
  headline:info.headline||copy[locale].profile,tagline:info.tagline,area1:areas[0],area2:areas[1],area3:areas[2],
  links:cardLinks(profile).map(link=>link.label).join(' ')
 }
 return Object.fromEntries(Object.entries(given).map(([field,text])=>[field,(text??'').replace(/\s+/g,' ').trim()]).filter(([,text])=>text))
}
export const cardLinks=(profile:Profile)=>(profile.links??[]).filter(link=>link.label&&safeHttpsUrl(link.url))
function letterOf(field:Field,locale:Locale):Letter{
 const {face,weight=400}=FIELDS[field],type=cardTypography(locale)
 return face==='serif'?{face,weight:field==='name'?type.headingWeight:type.headlineWeight,tracking:type.headingTracking}:{face,weight,tracking:0}
}
/** A place on the card; the same in every language. */
export type Place={left:number;top:number;width:number;height:number;pitch:number;baseline:number}
/** The words in that place: `\n` parts their lines, `drop` keeps smaller type on the same baseline. */
export type Line=Place&Letter&{text:string;size:number;drop:number}
export type Rule={left:number;top:number;width:number;height:number}
export type CardLayout={rules:Record<Side,Rule>;lines:Record<Locale,Partial<Record<Field,Line>>>}

const isOf=(list:readonly Field[],field:Field)=>list.includes(field)
const layouts=new WeakMap<Profile,CardLayout>()
export function cardLayout(profile:Profile):CardLayout{
 const done=layouts.get(profile);if(done)return done
 const said=Object.fromEntries(locales.map(locale=>[locale,wordsOf(profile,locale)])) as Record<Locale,Partial<Record<Field,string>>>
 const width=(field:Field)=>COLUMN.width-(FIELDS[field].left??0)
 const textsOf=(field:Field,of:readonly Locale[]=locales)=>of.flatMap(locale=>{const text=said[locale][field];return text?[{text,letter:letterOf(field,locale)}]:[]})
 const rules={} as Record<Side,Rule>,lines=Object.fromEntries(locales.map(locale=>[locale,{}])) as CardLayout['lines']
 for(const side of ['front','back'] as const){
  const {top,bottom,rule,groups}=FACES[side],room=new Map<Field,{top:number;lines:number}>()
  let scale=1
  const stack=()=>{
   let y=top
   for(const [space,...fields] of groups){
    for(const [i,field] of fields.filter(field=>field==='rule'||textsOf(field).length).entries()){
     y+=(i&&field!=='rule'?FIELDS[field].gap??0:space)*scale
     if(field==='rule'){rules[side]={left:COLUMN.left,top:y,...rule};y+=rule.height;continue}
     const {size,pitch}=FIELDS[field],count=field==='links'?1:Math.max(...textsOf(field).map(text=>linesOf(text,width(field)/(size*scale*SMALLEST)).length))
     room.set(field,{top:y,lines:count});y+=count*pitch*scale
    }
   }
   return y
  }
  // A card with more to say than it holds is set smaller as a whole, until all of it is on the card.
  let end=stack()
  while(end>bottom){scale*=.98;end=stack()}
  // Without contact lines the name block stands alone. Move the whole block,
  // including the foil rule, down toward the centre without moving it past the top third.
  if(side==='front'&&room.has('name')&&!CONTACTS.some(field=>room.has(field))){
   const offset=Math.min(900/3-top,(bottom-end)/2)
   for(const place of room.values())place.top+=offset
   rules.front.top+=offset
  }
  const full=(field:Field)=>FIELDS[field].size*scale
  const together=(fields:readonly Field[],of:readonly Locale[])=>Math.min(...fields.filter(field=>room.has(field)).map(field=>fit(textsOf(field,of),full(field),width(field),room.get(field)!.lines)))
  const contacts=side==='front'?together(CONTACTS,locales):0
  for(const [field,{top,lines:count}] of room){
   const {face,pitch,left=0}=FIELDS[field]
   const place:Place={left:COLUMN.left+left,top,width:width(field),height:count*pitch*scale,pitch:pitch*scale,baseline:top+pitch*scale/2+RISE[face]*full(field)}
   for(const locale of locales){
    const [text]=textsOf(field,[locale]);if(!text)continue
    // The lines of a list are of one size. A number or an address on the net is the same in every language, so its size is too.
    const own=field==='links'?Math.min(full(field),place.width/(measure(text.text,text.letter)+LINK_GAP*(cardLinks(profile).length-1)))
     :isOf(CONTACTS,field)?contacts:together(isOf(AREAS,field)?AREAS:[field],[locale])
    lines[locale][field]={...place,...text.letter,size:own,drop:RISE[face]*(full(field)-own),text:field==='links'?text.text:even(text,place.width/own).join('\n')}
   }
  }
 }
 const layout={rules,lines};layouts.set(profile,layout);return layout
}
/** The line under the QR code, as wide as the code at most. */
export function qrCaption(locale:Locale){
 const {size,tracking}=QR.caption,text=copy[locale].qr
 return {text,size:Math.min(size,QR.size/measure(text,{face:'sans',weight:400,tracking}))}
}
