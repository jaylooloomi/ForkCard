import { canonicalAssetId, defaults } from './assets/catalog.ts'
export type Selections = { material:string; theme:string; effect:string }
export type InputSelection = {material?:unknown;theme?:unknown;effect?:unknown}
export function normalizeSelection(raw:InputSelection):Selections{
  return {material:canonicalAssetId('materials',raw.material)??defaults.materials,
          theme:canonicalAssetId('themes',raw.theme)??defaults.themes,
          effect:canonicalAssetId('effects',raw.effect)??defaults.effects}
}
type StorageLike = Pick<Storage,'getItem'|'setItem'|'removeItem'>
export function initialSelection(profile:InputSelection,query:URLSearchParams,storage?:StorageLike,key='forkcard:preferences:v1'):Selections {
  const baseline=normalizeSelection(profile)
  if(query.get('preview')==='1')return normalizeSelection({
    material:canonicalAssetId('materials',query.get('material'))??baseline.material,
    theme:canonicalAssetId('themes',query.get('theme'))??baseline.theme,
    effect:canonicalAssetId('effects',query.get('effect'))??baseline.effect})
  try{
    const saved=storage?.getItem(key)
    if(saved){
      const data=JSON.parse(saved) as InputSelection
      return normalizeSelection({material:canonicalAssetId('materials',data.material)??baseline.material,theme:canonicalAssetId('themes',data.theme)??baseline.theme,effect:canonicalAssetId('effects',data.effect)??baseline.effect})
    }
  }catch{}
  return baseline
}
