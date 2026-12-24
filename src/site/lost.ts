import type { Profile } from '../config'
import { cardPageUrl, readExportFinish, readExportOptions } from '../export-route'
import { bootRetryLabel } from '../preview-copy'
import { siteCopy } from '../site-copy'
import { openPage, solidLink } from './page'
/** The save and showcase pages arrive as a script of their own. When that does
 * not come (a weak connection, or an old page after a new deploy) this one,
 * which is already here, says so and offers to load everything again. */
export function openLostPage(mount:HTMLElement,profile:Profile,href:string){
 const query=new URL(href).searchParams,{selection,locale}=readExportOptions(profile,query),words=siteCopy[locale]
 const kind=query.get('view')==='showcase'?'showcase':'save'
 document.title=words[kind]+' | ForkCard'
 const page=openPage(mount,{kind,locale,selection,title:kind==='save'?words.saveTitle:words.showTitle,text:lang=>kind==='save'?siteCopy[lang].saveText:siteCopy[lang].showText,back:cardPageUrl(href,selection,locale,readExportFinish(profile,query)),links:[]})
 page.say(lang=>siteCopy[lang].failed,true)
 const again=solidLink(bootRetryLabel,locale);again.href=href
 // Following the link could bring the same old page out of the cache; a reload asks the server.
 again.addEventListener('click',event=>{event.preventDefault();location.reload()})
 page.acts.append(again)
}
