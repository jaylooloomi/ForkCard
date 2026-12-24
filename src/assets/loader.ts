import { catalog, canonicalAssetId, defaults, type Axis } from './catalog'
import { isSample, withPerson, type SamplePerson } from '../sample-person'
import type { Profile } from '../config'
import type { AssetKind, AssetModule, AssetSelection, MaterialAsset, ThemeAsset, EffectAsset } from './contract'

/** Vite creates chunks for discovered folders; startup imports only selected modules. */
const modules=import.meta.glob<{default:AssetModule}>('./{materials,themes,effects}/*/index.ts')
const people=import.meta.glob<SamplePerson>('./themes/*/person.json',{import:'default'})
const kinds:Record<Axis,AssetKind>={materials:'material',themes:'theme',effects:'effect'}
const path=(axis:Axis,id:string)=>`./${axis}/${id}/index.ts`
export function assetChoices(axis:Axis){
  return catalog[axis].map(entry=>({...entry,available:Boolean(entry.legacy||modules[path(axis,entry.id)])}))
}
/** The card as it is printed with a theme. On the project's own sample stands the
 * person who suits the picture; an owner's card always stays as it is. */
export async function cardFor(profile:Profile,theme:string):Promise<Profile>{
  const person=people[`./themes/${theme}/person.json`]
  if(!person||!isSample(profile))return profile
  try{return withPerson(profile,(await Promise.all([person(),import('../person-fonts.css')]))[0])}
  catch(error){console.warn('The sample person of this theme could not be loaded.',error);return profile}
}
async function load(axis:Axis,raw:unknown){
  const requested=canonicalAssetId(axis,raw)
  const entry=catalog[axis].find(e=>e.id===requested)??catalog[axis].find(e=>e.id===defaults[axis])!
  const lazy=modules[path(axis,entry.id)]
  if(lazy){
    const {default:mod}=await lazy()
    if(mod.kind!==kinds[axis]||mod.id!==entry.id||typeof mod.create!=='function')
      throw Error(`Invalid asset module ${axis}/${entry.id}`)
    return {entry,module:mod}
  }
  if(entry.legacy)return {entry,module:undefined}
  return {entry:catalog[axis].find(e=>e.id===defaults[axis])!,module:undefined}
}
export async function loadAssets(profile:{material?:unknown;theme?:unknown;effect?:unknown}){
  // One failed plugin never stops other axes or the profile itself.
  const safe=async(axis:Axis,value:unknown)=>{try{return await load(axis,value)}catch(e){console.warn('ForkCard asset loading failed',axis,e);return load(axis,defaults[axis])}}
  const [m,t,e]=await Promise.all([safe('materials',profile.material),safe('themes',profile.theme),safe('effects',profile.effect)])
  return {
    material:m.module as MaterialAsset|undefined, theme:t.module as ThemeAsset|undefined, effect:e.module as EffectAsset|undefined,
    legacyEffect:(e.entry.legacy??'none') as AssetSelection['legacyEffect'],
    materialId:m.entry.id,themeId:t.entry.id,effectId:e.entry.id,
    materialTitle:m.entry.title,themeTitle:t.entry.title,effectTitle:e.entry.title
  }
}
