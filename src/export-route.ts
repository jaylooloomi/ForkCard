import {normalizeFinish,TEXT_FINISHES,type TextFinish} from './text-finish.ts'
import {normalizeStrength} from './effect-strength.ts'
import { catalog } from './assets/catalog.ts'
import { isLocale, safeHttpsUrl, type Locale, type Profile } from './config.ts'
import { normalizeSelection, type Selections } from './settings-state.ts'

type RouteProfile=Pick<Profile,'material'|'theme'|'effect'|'locale'|'qrUrl'|'textFinish'|'effectStrength'>
const keys=[['m','material','materials'],['t','theme','themes'],['e','effect','effects']] as const
/** Default export URL is the exact current deployed directory. Only public
 * catalogue numbers and locale travel in the QR, not profile or stored data. */
export function cardDownloadUrl(href:string,selection:Selections,profile:RouteProfile,locale:Locale,finish:TextFinish=normalizeFinish(profile.textFinish),strength=normalizeStrength(profile.effectStrength)):string|null{
 try{
   const u=new URL(href)
   if(u.username||u.password||!(u.protocol==='https:'||(u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname))))return null
   u.search='';u.hash='';u.searchParams.set('view','download')
   const base=normalizeSelection(profile),selected=normalizeSelection(selection)
   for(const [key,field,axis] of keys){
     if(selected[field]===base[field])continue
     const entry=catalog[axis].find(x=>x.id===selected[field])
     if(entry)u.searchParams.set(key,String(entry.number))
   }
   if(finish!==normalizeFinish(profile.textFinish))u.searchParams.set('f',String(TEXT_FINISHES.indexOf(normalizeFinish(finish))+1))
   // How strong an effect is only matters where there is one.
   if(selected.effect!=='none'&&strength!==normalizeStrength(profile.effectStrength))u.searchParams.set('s',String(normalizeStrength(strength)))
   if(locale!==(isLocale(profile.locale)?profile.locale:'en'))u.searchParams.set('l',locale)
   return u.href
 }catch{return null}
}
/** Explicit HTTPS override is retained; blank QR now downloads both sides. */
export function cardQrTarget(href:string,selection:Selections,profile:RouteProfile,locale:Locale,finish:TextFinish=normalizeFinish(profile.textFinish),strength=normalizeStrength(profile.effectStrength)){
 return profile.qrUrl?.trim()?safeHttpsUrl(profile.qrUrl):cardDownloadUrl(href,selection,profile,locale,finish,strength)
}
/** The way back from the save and showcase pages to the same card in the same language. */
export function cardPageUrl(href:string,selection:Selections,locale:Locale,finish:TextFinish,strength=100){
 const u=new URL(href);u.search='';u.hash=''
 for(const [key,value] of [['preview','1'],['material',selection.material],['theme',selection.theme],['effect',selection.effect],['l',locale],['finish',finish],['strength',String(strength)]] as const)if(key!=='strength'||selection.effect!=='none')u.searchParams.set(key,value)
 return u.href
}
export function readExportOptions(profile:RouteProfile,query:URLSearchParams){
 const selection=normalizeSelection(profile)
 for(const [key,field,axis] of keys){
   const raw=query.get(key)
   if(raw===null||!/^[1-9]\d?$/.test(raw))continue
   const entry=catalog[axis].find(x=>x.number===Number(raw))
   if(entry)selection[field]=entry.id
 }
 const raw=query.get('l')||''
 const locale:Locale=isLocale(raw)?raw:isLocale(profile.locale)?profile.locale:'en'
 return {selection,locale}
}

export function readExportFinish(profile:RouteProfile,query:URLSearchParams):TextFinish{
 const raw=query.get('f');return raw&&/^[1-8]$/.test(raw)?TEXT_FINISHES[Number(raw)-1]:normalizeFinish(profile.textFinish)
}
export const readExportStrength=(profile:RouteProfile,query:URLSearchParams)=>normalizeStrength(query.get('s'),normalizeStrength(profile.effectStrength))
