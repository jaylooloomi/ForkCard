import type * as THREE from 'three'

/** The only shared module surface. New assets own their own directory, not this file. */
export type Face = 'front' | 'back'
export type AssetKind = 'material' | 'theme' | 'effect'
export type AssetContext = {
  mode: Face
  /** Width and height of the legacy artwork world, centered around origin. */
  width: number
  height: number
  seed: number
  mobile: boolean
}
export type Bounds = { minX:number; maxX:number; minY:number; maxY:number }
export type ArtworkContext = AssetContext & { bounds: Bounds }
export type AssetFrame = { time:number; delta:number; motion:boolean }
export type SurfaceInstance = {
  surface: THREE.Material
  edge?: THREE.Material
  /** CSS hex colors for accessible HTML text, trim, and fallback surface. */
  ink: string
  accent: string
  background: string
  /** Dispose resources not reachable through surface and edge. */
  dispose?():void
}
export type ArtworkInstance = {
  group: THREE.Group
  update(frame:AssetFrame):void
  /** Dispose only resources not reachable through your group. */
  dispose?():void
}
export type MaterialAsset = {kind:'material';id:string;title:string;create(ctx:AssetContext):SurfaceInstance}
export type ThemeAsset = {kind:'theme';id:string;title:string;create(ctx:ArtworkContext):ArtworkInstance}
export type EffectAsset = {kind:'effect';id:string;title:string;create(ctx:ArtworkContext):ArtworkInstance}
export type AssetModule = MaterialAsset | ThemeAsset | EffectAsset
export type AssetSelection = {material?:MaterialAsset;theme?:ThemeAsset;effect?:EffectAsset;legacyEffect:'none'|'fire'|'rain'|'particles'|'sakura'}
export type AssetCatalogEntry = { number:number; id:string; title:string; legacy?:string }
