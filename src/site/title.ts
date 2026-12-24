/** Titles are broken by hand, as a typesetter would: "|" stands where a line
 * may end, for a space in most languages and for nothing between two kana or
 * ideographs. This is the only place that knows the mark. */
export function titleOf(marked:string){
 const lines=marked.split('|')
 return {lines,title:together(lines)}
}
const joint=(before:string)=>/[\u3000-\u9fff-]$/.test(before)?'':' '
const together=(parts:string[])=>parts.reduce((line,part)=>line+joint(line)+part)
let segmenter:Intl.Segmenter|undefined
/** An ordinary name may part between its words; Japanese does not show where that is. */
export function wordsOf(name:string){
 if(/[\u3040-\u30ff]/.test(name)&&'Segmenter' in Intl)return [...(segmenter??=new Intl.Segmenter('ja',{granularity:'word'})).segment(name)].map(({segment})=>segment).join('|').replace(/\|(?=[\u3040-\u309fー])/g,'')
 return name.replace(/ /g,'|').replace(/-(?=\p{L})/gu,'-|')
}
/** Where a text stands: a box of fixed size, the largest type it may be set in,
 * the distance of its lines and how far its characters may be spread (in em).
 * `along` is measured the way the text runs, `across` over its lines; `upright`
 * is how much of a column one standing character takes, 0 where the text lies. */
export type Place={along:number;across:number;most:number;lead:number;spread:number;upright:number}
/** The smallest type of the page, in px. */
const READABLE=13
/** Sets a text as large as its place allows. Which of the marks end a line, and
 * so how many lines there are, follows from that. Down a column ideographs
 * stand as one line, and another line has to be worth its place: Hangul parts
 * only where that makes it much larger. All of this ends where a text would
 * become too small to read. */
export function cut(marked:string,{along,across,most,lead,spread,upright}:Place,ems:(line:string)=>number){
 const {lines:parts}=titleOf(marked),ideographs=!!upright&&/[\u3000-\u9fff]/.test(marked),gain=!upright?1:/[\uac00-\ud7af]/.test(marked)?1.25:1.04
 const length=(line:string)=>{
  if(!upright)return ems(line)
  const stands=[...line].filter(char=>char>'\u2e00').length,flats=line.split('一').length-1
  return ems([...line].filter(char=>char<='\u2e00').join(''))+stands*upright-flats*.4-(line.startsWith('一')?.16:0)
 }
 const fit=(lines:string[])=>{const longest=Math.max(...lines.map(length));return {lines,longest,size:Math.min(most,along/(longest*(ideographs?1.06:1.012)),across/(lines.length*lead))}}
 let best=fit([together(parts)]);const small=best.size<READABLE
 if(!ideographs||small)for(let marks=1;marks<2**(parts.length-1);marks++){
  const lines:string[][]=[[parts[0]!]];parts.slice(1).forEach((part,i)=>{if(marks>>i&1)lines.push([part]);else lines.at(-1)!.push(part)})
  const next=fit(lines.map(together));if(next.size>best.size*(next.lines.length>best.lines.length&&!small?gain:1))best=next
 }
 const {lines,longest,size}=best,gaps=[...lines[0]!].length-.92
 return {lines,size,track:lines.length>1||!/[\u3000-\u9fff\uac00-\ud7af]/.test(marked)?0:Math.max(0,Math.min(spread,(along/size-longest)/gaps))}
}
let pen:CanvasRenderingContext2D|null=null
const widths=new Map<string,number>()
function measure(line:string,face:string){
 const key=face+line;let width=widths.get(key)
 if(width===undefined){
  pen??=document.createElement('canvas').getContext('2d')
  if(pen){pen.font=face;width=pen.measureText(line).width/100}else width=line.length*.6
  widths.set(key,width)
 }
 return width
}
/** Not every face has a height for its characters in a column; without one the browser takes a whole line. */
function standing(sample:string,face:string){
 const key=face+'|'+sample;let height=widths.get(key)
 if(height===undefined){
  const probe=document.createElement('span');probe.style.cssText='position:absolute;visibility:hidden;writing-mode:vertical-rl;white-space:nowrap';probe.style.font=face;probe.textContent=sample.repeat(4)
  document.body.append(probe);height=probe.offsetHeight/400||1;probe.remove();widths.set(key,height)
 }
 return height
}
/** 一 is one flat stroke in the middle of an empty square. In a column it is
 * moved up to its neighbours, by as much as cut() takes off the length. */
function spaced(text:string){
 return text.split(/(一)/).filter(Boolean).map((piece,i)=>{
  if(piece!=='一')return piece
  const flat=document.createElement('span');flat.className=i?'flat':'flat lead';flat.textContent=piece;return flat
 })
}
type Setting={text:string;layers:readonly string[];place?:Place&{face:string;lang:string}}
const settings=new WeakMap<HTMLElement,Setting>()
/** The stylesheet gives a place its size, and with its own font-size and
 * line-height the largest type and the distance of the lines. */
function placeOf(el:HTMLElement,box?:ResizeObserverSize){
 const style=getComputedStyle(el),down=style.writingMode.startsWith('vertical'),most=parseFloat(style.fontSize),lang=document.documentElement.lang,face=`${style.fontWeight} 100px ${style.fontFamily}`
 const shown=el.clientWidth>0
 return {along:box?.inlineSize??(shown?parseFloat(style.inlineSize):0),across:box?.blockSize??(shown?parseFloat(style.blockSize):0),most,lead:parseFloat(style.lineHeight)/most||1.2,spread:Number(style.getPropertyValue('--spread'))||0,upright:down?standing(lang==='ko'?'한':'國',face):0,face,lang}
}
function write(el:HTMLElement){
 const now=settings.get(el)!,lang=document.documentElement.lang
 if(now.place?.lang!==lang)now.place=placeOf(el)
 const place=now.place,{lines,size,track}=cut(now.text,place,line=>measure(line,place.face))
 el.replaceChildren(...now.layers.map((name,k)=>{
  const layer=document.createElement('span');layer.className=name
  if(k)layer.setAttribute('aria-hidden','true')
  if(place.along)layer.style.cssText=`font-size:${size.toFixed(2)}px;letter-spacing:${track.toFixed(3)}em`
  // As on the spine of a book, signs and all: mixed setting would stand an apostrophe upright.
  if(place.upright&&![...now.text].some(char=>char>'\u2e00'))layer.style.textOrientation='sideways'
  lines.forEach((line,i)=>{if(i)layer.append(joint(lines[i-1]!),document.createElement('br'));layer.append(...place.upright?spaced(line):[line])})
  return layer
 }))
}
let watch:ResizeObserver|undefined
/** Writes a text into its place, and again whenever the place changes. */
export function stand(el:HTMLElement,text:string,layers:readonly string[]=['set']){
 const now=settings.get(el)
 if(now?.text===text&&now.place?.lang===document.documentElement.lang)return
 settings.set(el,{text,layers,place:now?.place})
 write(el)
 if(now)return
 if(!watch){
  watch=new ResizeObserver(entries=>{for(const {target,contentBoxSize} of entries){const el=target as HTMLElement;settings.get(el)!.place=placeOf(el,contentBoxSize[0]);write(el)}})
  // Widths measured with a substitute font are measured again.
  document.fonts?.addEventListener('loadingdone',()=>{widths.clear();for(const el of document.querySelectorAll<HTMLElement>('.place'))if(settings.has(el)){settings.get(el)!.place=undefined;write(el)}})
 }
 el.classList.add('place');watch.observe(el)
}
const pending=new WeakMap<HTMLElement,number>()
/** A new title comes into focus: a soft copy and a sharp copy cross over, so
 * only opacity moves. */
export function setTitle(el:HTMLElement,text:string,animate=true){
 const layers=['sharp','soft'],now=settings.get(el)
 window.clearTimeout(pending.get(el))
 if(!now||!animate){el.classList.remove('out');stand(el,text,layers);return}
 if(now.text===text&&now.place?.lang===document.documentElement.lang){el.classList.remove('out');return}
 el.classList.add('out')
 pending.set(el,window.setTimeout(()=>{stand(el,text,layers);void el.offsetWidth;el.classList.remove('out')},150))
}
