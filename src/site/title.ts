import type { Locale } from '../config.ts'
/** Chinese and Japanese titles run down the page beside the card. All other
 * languages are set in a few short lines. */
export const runsDown=(locale:Locale)=>locale==='zh-TW'||locale==='ja'
/** Titles are broken by hand, as a typesetter would: "|" stands where a line
 * may end, for a space in most languages and for nothing between two kana or
 * ideographs. This is the only place that knows the mark. */
export function titleOf(marked:string){
 const lines=marked.split('|')
 return {lines,title:lines.reduce((title,line)=>title+joint(title)+line)}
}
const joint=(before:string)=>/[\u3000-\u9fff]$/.test(before)?'':' '
const faces='"Title Latin","Title Han","Title Kana","Title Hangul",serif'
let pen:CanvasRenderingContext2D|null=null
function ems(text:string){
 pen??=document.createElement('canvas').getContext('2d')
 if(!pen)return text.length*.6
 pen.font='100px '+faces
 return pen.measureText(text).width/100
}
type Setting={text:string;locale:Locale}
const settings=new WeakMap<HTMLElement,Setting>()
const pending=new WeakMap<HTMLElement,number>()
/** 一 is one flat stroke in the middle of an empty square. In a column it is
 * moved up to its neighbours, by as much as write() takes off the length. */
function spaced(text:string){
 return text.split(/(一)/).filter(Boolean).map((piece,i)=>{
  if(piece!=='一')return piece
  const flat=document.createElement('span');flat.className=i?'flat':'flat lead';flat.textContent=piece;return flat
 })
}
function write(el:HTMLElement,{text:marked,locale}:Setting){
 const {title:text,lines:parts}=titleOf(marked),down=runsDown(locale),lines=down?[text]:parts
 const layer=(name:string)=>{
  const span=document.createElement('span');span.className=name
  lines.forEach((line,i)=>{const part=document.createElement('span');part.append(...down?spaced(line):[line]);if(i)span.append(' ');span.append(part)})
  return span
 }
 const soft=layer('soft');soft.setAttribute('aria-hidden','true')
 el.replaceChildren(layer('sharp'),soft)
 // The stylesheet sizes the title from these five numbers alone.
 const count=[...text].length,flats=text.split('一').length-1
 el.style.setProperty('--n',String(count-flats*.4-(text.startsWith('一')?.16:0)))
 el.style.setProperty('--gaps',String(count-.92))
 el.style.setProperty('--lines',String(lines.length))
 el.style.setProperty('--w',Math.max(...lines.map(ems)).toFixed(2))
 el.style.setProperty('--wide',(ems(text)*1.05).toFixed(2))
}
/** A new title comes into focus: a soft copy and a sharp copy cross over, so
 * only opacity moves. */
export function setTitle(el:HTMLElement,text:string,locale:Locale,animate=true){
 const before=settings.get(el),next={text,locale}
 if(before?.text===text&&before.locale===locale)return
 settings.set(el,next)
 window.clearTimeout(pending.get(el))
 if(!before||!animate){el.classList.remove('out');write(el,next);return}
 el.classList.add('out')
 pending.set(el,window.setTimeout(()=>{write(el,settings.get(el)!);void el.offsetWidth;el.classList.remove('out')},150))
}
/** Widths measured with a substitute font are measured again. */
export function watchTitleFonts(titles:()=>Iterable<HTMLElement>){
 const again=()=>{for(const el of titles()){const now=settings.get(el);if(now&&!el.classList.contains('out'))write(el,now)}}
 document.fonts?.addEventListener('loadingdone',again)
}
/** In a narrow column the lines of a title share a row when they fit, and part
 * only where the title may: the longest of them sets the largest size. */
export function writePhrases(el:HTMLElement,marked:string){
 const {lines}=titleOf(marked)
 el.replaceChildren(...lines.flatMap((line,i)=>{const part=document.createElement('span');part.textContent=line;return i&&joint(lines[i-1]!)?[' ',part]:[part]}))
 el.style.setProperty('--w',Math.max(...lines.map(ems)).toFixed(2))
}
