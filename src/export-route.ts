import { catalog } from './assets/catalog.ts'
import { isLocale, safeHttpsUrl, type Locale, type Profile } from './config.ts'
import { normalizeSelection, type Selections } from './settings-state.ts'

type RouteProfile=Pick<Profile,'material'|'theme'|'effect'|'locale'|'qrUrl'>
const keys=[['m','material','materials'],['t','theme','themes'],['e','effect','effects']] as const
/** Default export URL is the exact current deployed directory. Only public
 * catalogue numbers and locale travel in the QR, not profile or stored data. */
export function cardDownloadUrl(href:string,selection:Selections,profile:RouteProfile,locale:Locale):string|null{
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
   if(locale!==(isLocale(profile.locale)?profile.locale:'en'))u.searchParams.set('l',locale)
   return u.href
 }catch{return null}
}
/** Explicit HTTPS override is retained; blank QR now downloads both sides. */
export function cardQrTarget(href:string,selection:Selections,profile:RouteProfile,locale:Locale){
 return profile.qrUrl?.trim()?safeHttpsUrl(profile.qrUrl):cardDownloadUrl(href,selection,profile,locale)
}
export function readExportOptions(profile:RouteProfile,query:URLSearchParams){
 const selection=normalizeSelection(profile)
 for(const [key,field,axis] of keys){
   const raw=query.get(key)
   if(raw===null||!/^([1-9]|[1-4][0-9]|50)$/.test(raw))continue
   const entry=catalog[axis].find(x=>x.number===Number(raw))
   if(entry)selection[field]=entry.id
 }
 const raw=query.get('l')||''
 const locale:Locale=isLocale(raw)?raw:isLocale(profile.locale)?profile.locale:'en'
 return {selection,locale}
}
