import * as THREE from 'three'
import type { ArtworkContext, SurfaceInstance, ArtworkInstance, AssetContext, MaterialAsset, ThemeAsset, EffectAsset, Bounds } from './contract'

/** Legacy artwork remains 10 × 6.25 units; mobile paints only the lower vignette. */
export const ART_WIDTH=10, ART_HEIGHT=6.25
export function artworkBounds(mode:AssetContext['mode'],axis:'theme'|'effect',mobile:boolean):Bounds{
  // Keep decorative effects away from text, links and QR. A theme occupies center stage only.
  return axis==='theme'
    ? (mobile?{minX:-4.35,maxX:3.25,minY:-2.85,maxY:.48}:mode==='front'?{minX:.9,maxX:3.25,minY:-2.85,maxY:-.48}:{minX:-4.35,maxX:3.25,minY:-2.85,maxY:-.7})
    : {minX:3.45,maxX:4.72,minY:mode==='front'?-1.65:-2.75,maxY:mode==='front'?1.65:-.75}
}
const safeHex=(candidate:unknown,value:string)=>typeof candidate==='string'&&/^#[0-9a-f]{6}$/i.test(candidate)?candidate:value
export function createSurface(asset:MaterialAsset|undefined,context:AssetContext):SurfaceInstance|undefined{
  if(!asset)return
  const surface=asset.create(context)
  if(!(surface.surface instanceof THREE.Material))throw Error('Asset did not supply a Three.js material')
  return {...surface,ink:safeHex(surface.ink,'#34281f'),accent:safeHex(surface.accent,'#a67b44'),background:safeHex(surface.background,'#f4e5d0')}
}
export function createArt(asset:ThemeAsset|EffectAsset|undefined,context:AssetContext,axis:'theme'|'effect'):ArtworkInstance|undefined{
  if(!asset)return
  const ctx:ArtworkContext={...context,bounds:artworkBounds(context.mode,axis,context.mobile)}
  const instance=asset.create(ctx)
  if(!(instance.group instanceof THREE.Group)||typeof instance.update!=='function')throw Error('Asset did not supply an artwork group and update')
  return instance
}
/** Traverse any reachable material/texture/geometry exactly once; handles dynamic assets. */
export function disposeArt(root:THREE.Object3D,extra:THREE.Material[]=[]){
  const mats=new Set<THREE.Material>(extra),geos=new Set<THREE.BufferGeometry>(),textures=new Set<THREE.Texture>()
  root.traverse(o=>{
    if(o instanceof THREE.Mesh||o instanceof THREE.Line||o instanceof THREE.Points){
      if(o instanceof THREE.InstancedMesh)o.dispose()
      geos.add(o.geometry)
      for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m)
    }
  })
  for(const material of mats){
    for(const v of Object.values(material))if(v instanceof THREE.Texture)textures.add(v)
    if(material instanceof THREE.ShaderMaterial)for(const uniform of Object.values(material.uniforms))if(uniform.value instanceof THREE.Texture)textures.add(uniform.value)
  }
  for(const g of geos)g.dispose()
  for(const m of mats)m.dispose()
  for(const t of textures)t.dispose()
}
