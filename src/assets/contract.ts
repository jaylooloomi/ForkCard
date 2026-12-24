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
  /** Representative card colour (#rrggbb) so effects can compose for pale or dark stock. */
  backdrop?: string
  /** Relief of the bare card face, so ink can follow the grain it is printed on. */
  stock?: THREE.Texture
}
export type Bounds = { minX:number; maxX:number; minY:number; maxY:number }
export type ArtworkContext = AssetContext & { bounds: Bounds }
export type AssetFrame = { time:number; delta:number; motion:boolean; /** Smoothed pointer parallax, −1..1 */ look?:{x:number;y:number} }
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
  /** Start compiling off-screen programs without waiting for them. */
  compile?(renderer:THREE.WebGLRenderer):void
  /** The GPU context came back empty: rebuild whatever is rendered only once. */
  restore?():void
  /** Optional off-screen pass (portal worlds) before the card itself is drawn. */
  prerender?(renderer:THREE.WebGLRenderer,pixelsPerUnit:number):void
  /** Off-screen scene and buffers, exposed for budget and lifecycle checks. */
  inner?:THREE.Scene
  buffers?:THREE.WebGLRenderTarget[]
  /** Dispose only resources not reachable through your group. */
  dispose?():void
}
export type MaterialAsset = {kind:'material';id:string;title:string;create(ctx:AssetContext):SurfaceInstance}
export type ThemeAsset = {kind:'theme';id:string;title:string;create(ctx:ArtworkContext):ArtworkInstance}
export type EffectAsset = {kind:'effect';id:string;title:string;create(ctx:ArtworkContext):ArtworkInstance}
export type AssetModule = MaterialAsset | ThemeAsset | EffectAsset
export type AssetSelection = {material?:MaterialAsset;theme?:ThemeAsset;effect?:EffectAsset;legacyEffect:'none'|'fire'|'rain'|'particles'|'sakura';/** 0–1, how strongly the effect is shown */effectStrength?:number}
export type AssetCatalogEntry = { number:number; id:string; title:string; legacy?:string }
