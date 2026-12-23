import { catalog, canonicalAssetId, defaults, type Axis } from './catalog'
import type { AssetKind, AssetModule, AssetSelection, MaterialAsset, ThemeAsset, EffectAsset } from './contract'

/** Vite creates chunks for discovered folders; startup imports only selected modules. */
const modules=import.meta.glob<{default:AssetModule}>('./{materials,themes,effects}/*/index.ts')
const kinds:Record<Axis,AssetKind>={materials:'material',themes:'theme',effects:'effect'}
const path=(axis:Axis,id:string)=>`./${axis}/${id}/index.ts`
export function assetChoices(axis:Axis){
  return catalog[axis].map(entry=>({...entry,available:Boolean(entry.legacy||modules[path(axis,entry.id)])}))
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
