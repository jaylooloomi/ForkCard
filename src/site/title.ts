import type { Locale } from '../config.ts'
/** Chinese and Japanese titles run down the page beside the card. All other
 * languages are set in a few short lines. */
export const runsDown=(locale:Locale)=>locale==='zh-TW'||locale==='ja'
/** Short words lean on the word after them, as a typesetter would break a
 * title: "The Late / Pour", "Der Nachmittag / nimmt Platz". */
export function breakTitle(text:string){
 const words=text.split(' ').filter(Boolean),longest=Math.max(11,...words.map(word=>word.length)),lines:string[]=[]
 let held=''
 words.forEach((word,i)=>{
  const joined=held?held+' '+word:word
  if(word.length<=3&&i<words.length-1&&joined.length<9){held=joined;return}
  if(joined.length<=longest+(held?3:0))lines.push(joined);else lines.push(held,word)
  held=''
 })
 for(let i=0;i<lines.length-1;i++)if((lines[i]+lines[i+1]).length<=7)lines.splice(i,2,lines[i]+' '+lines[i+1])
 return lines
}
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
function write(el:HTMLElement,{text,locale}:Setting){
 const lines=runsDown(locale)?[text]:breakTitle(text)
 const layer=(name:string)=>{
  const span=document.createElement('span');span.className=name
  lines.forEach((line,i)=>{const part=document.createElement('span');part.textContent=line;if(i)span.append(' ');span.append(part)})
  return span
 }
 const soft=layer('soft');soft.setAttribute('aria-hidden','true')
 el.replaceChildren(layer('sharp'),soft)
 // The stylesheet sizes the title from these four numbers alone.
 el.style.setProperty('--n',String([...text].length))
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
