import type { Locale } from './config.ts'
import { catalog, type Axis } from './assets/catalog.ts'
import { titleOf } from './site/title.ts'

/** Every option has a title, as a curator would label a small painting, and
 * the ordinary word for what it is. The title leads on screen; the plain word
 * sits beside it, drives search and is what a screen reader hears second.
 * `marked` is the title with its line ends, for whoever sets it in large type. */
export type WorkName={title:string;plain:string;marked:string}
export type WorkBook=Record<Axis,Record<string,readonly [string,string]|string[]>>
const sources:Record<Locale,()=>Promise<{default:WorkBook}>>={
 'zh-TW':()=>import('./locales/works/zh-TW.json'),
 en:()=>import('./locales/works/en.json'),
 ja:()=>import('./locales/works/ja.json'),
 ko:()=>import('./locales/works/ko.json'),
 de:()=>import('./locales/works/de.json'),
 fr:()=>import('./locales/works/fr.json'),
 es:()=>import('./locales/works/es.json'),
 pt:()=>import('./locales/works/pt.json')
}
const books=new Map<Locale,WorkBook>()
/** One small file per language, fetched when that language is first shown. */
export async function loadWorkNames(locale:Locale){
 let book=books.get(locale)
 if(!book){book=(await sources[locale]()).default;books.set(locale,book)}
 return book
}
/** Until the file arrives, or if it cannot, the catalogue's English word. */
export function nameFrom(book:WorkBook|undefined,axis:Axis,id:string):WorkName{
 const entry=book?.[axis]?.[id]
 if(entry)return {title:titleOf(entry[0]).title,plain:entry[1],marked:entry[0]}
 const plain=catalog[axis].find(work=>work.id===id)?.title??id
 return {title:plain,plain,marked:plain}
}
export const workName=(axis:Axis,id:string,locale:Locale)=>nameFrom(books.get(locale),axis,id)
/** Search answers to the title, the plain word, the English word and the number. */
export function matchesWork(name:Pick<WorkName,'title'|'plain'>,entry:{id:string;number:number;title:string},query:string){
 const fold=(text:string)=>text.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase()
 const words=fold(query).split(/\s+/).filter(Boolean)
 if(!words.length)return true
 const text=fold([name.title,name.plain,entry.title,entry.id.replaceAll('-',' ')].join(' '))
 return words.every(word=>/^\d+$/.test(word)?String(entry.number)===String(Number(word)):text.includes(word))
}
