import type { Profile } from '../config'
import { cardPageUrl, readExportFinish, readExportOptions, readExportStrength } from '../export-route'
import { bootRetryLabel } from '../preview-copy'
import { siteCopy } from '../site-copy'
import { openPage } from './page'
/** The save and showcase pages arrive as a script of their own. When that does
 * not come (a weak connection, or an old page after a new deploy) this one,
 * which is already here, says so and offers to load everything again. */
export function openLostPage(mount:HTMLElement,profile:Profile,href:string){
 const query=new URL(href).searchParams,{selection,locale}=readExportOptions(profile,query)
 const kind=query.get('view')==='showcase'?'showcase':'save'
 document.title=siteCopy[locale][kind]+' | ForkCard'
 const page=openPage(mount,{kind,locale,selection,title:lang=>siteCopy[lang][kind==='save'?'saveTitle':'showTitle'],text:lang=>siteCopy[lang][kind==='save'?'saveText':'showText'],back:cardPageUrl(href,selection,locale,readExportFinish(profile,query),readExportStrength(profile,query)),links:[]})
 page.say(lang=>siteCopy[lang].failed,true)
 const again=page.link(bootRetryLabel,href,'',true)
 // Following the link could bring the same old page out of the cache; a reload asks the server.
 again.addEventListener('click',event=>{event.preventDefault();location.reload()})
 page.acts.append(again)
}
