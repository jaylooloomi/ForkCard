import * as THREE from 'three'
import type { ArtworkContext, SurfaceInstance, ArtworkInstance, AssetContext, MaterialAsset, ThemeAsset, EffectAsset, Bounds } from './contract'
import { PRINT } from './print.ts'

export const ART_WIDTH=10, ART_HEIGHT=6.25
/** A theme is printed on its part of the face; an effect may use the whole face, with a soft mask over text and QR code. */
export function artworkBounds(mode:AssetContext['mode'],axis:'theme'|'effect',_mobile:boolean):Bounds{
  return axis==='theme'?PRINT[mode]:{minX:-4.98,maxX:4.98,minY:-3.1,maxY:3.1}
}
/** Effects with a source/plume must keep an art-directed emission area, rather than
 * generating a huge central fire. All other effects use the broad safe envelope. */
export function effectBounds(mode:AssetContext['mode'],id:string,mobile:boolean):Bounds{
 // All decorative effects share the full print surface, including flames.
 void id
 return artworkBounds(mode,'effect',mobile)
}
const screenMask = (mode:AssetContext['mode']) => /* glsl */ `
 varying vec2 vForkEffectNdc;
 uniform float uForkStrength;
 float forkEffectMask(){
   vec2 p=vForkEffectNdc*.5+.5;
   float copyMask=(1.0-smoothstep(.61,.72,p.x))*smoothstep(${mode==='front'?'.20,.33':'.36,.46'},p.y);
   float qrMask=${mode==='back'?'smoothstep(.68,.76,p.x)*smoothstep(.48,.60,p.y)':'0.0'};
   // The copy mask reaches down to the last printed line (front y 70 %, back
   // y 57 %): artwork stays visible behind the text, at under half strength.
   // Only the outermost sliver fades, so effects run to the card edge.
   float margin=smoothstep(.001,.012,min(p.x,1.0-p.x))*smoothstep(.001,.016,min(p.y,1.0-p.y));
   return (.96-.51*copyMask)*(1.0-.98*qrMask)*margin*uForkStrength;
 }
`
const maskDeclaration='varying vec2 vForkEffectNdc;'
const maskVertex='vForkEffectNdc=gl_Position.xy/max(abs(gl_Position.w),.00001);'
const endMain=(code:string,extra:string)=>{
 const last=code.lastIndexOf('}')
 if(last<0)throw Error('Invalid effect shader')
 return code.slice(0,last)+'\n'+extra+'\n'+code.slice(last)
}
/** Apply visual composition at the host boundary. Modules retain their own
 * textures, positions, motion, shader identities and mobile draw budgets.
 * Every material shares the one `strength` (0–1) its visitor chose. */
export function maskEffectArt(group:THREE.Group,mode:AssetContext['mode'],strength={value:1}){
 const seen=new Set<THREE.Material>()
 group.traverse(obj=>{
   if(!(obj instanceof THREE.Mesh||obj instanceof THREE.Line||obj instanceof THREE.Points))return
   obj.renderOrder+=100
   for(const material of Array.isArray(obj.material)?obj.material:[obj.material]){
     if(seen.has(material))continue;seen.add(material)
     material.transparent=true;material.depthWrite=false;material.depthTest=false
     if(material instanceof THREE.ShaderMaterial){
       // All current native shaders have gl_Position and gl_FragColor main outputs.
       material.uniforms.uForkStrength=strength
       material.vertexShader=maskDeclaration+'\n'+endMain(material.vertexShader,maskVertex)
       material.fragmentShader=screenMask(mode)+'\n'+endMain(material.fragmentShader,material.userData.premultiplied?'gl_FragColor*=forkEffectMask();':'gl_FragColor.a*=forkEffectMask();')
     }else{
       const before=material.onBeforeCompile
       const oldKey=material.customProgramCacheKey.bind(material)
       material.onBeforeCompile=function(shader:Parameters<THREE.Material["onBeforeCompile"]>[0],renderer:THREE.WebGLRenderer){
         before.call(this,shader,renderer)
         shader.uniforms.uForkStrength=strength
         shader.vertexShader=maskDeclaration+'\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n'+maskVertex)
         shader.fragmentShader=screenMask(mode)+'\n'+shader.fragmentShader.replace('#include <premultiplied_alpha_fragment>','gl_FragColor.a*=forkEffectMask();\n#include <premultiplied_alpha_fragment>')
       }
       material.customProgramCacheKey=()=>oldKey()+':forkcard-composition-'+mode
     }
     material.needsUpdate=true
   }
 })
}
const safeHex=(candidate:unknown,value:string)=>typeof candidate==='string'&&/^#[0-9a-f]{6}$/i.test(candidate)?candidate:value
export function createSurface(asset:MaterialAsset|undefined,context:AssetContext):SurfaceInstance|undefined{
  if(!asset)return
  const surface=asset.create(context)
  if(!(surface.surface instanceof THREE.Material))throw Error('Asset did not supply a Three.js material')
  return {...surface,ink:safeHex(surface.ink,'#34281f'),accent:safeHex(surface.accent,'#a67b44'),background:safeHex(surface.background,'#f4e5d0')}
}
export function createArt(asset:ThemeAsset|EffectAsset|undefined,context:AssetContext,axis:'theme'|'effect',strength?:{value:number}):ArtworkInstance|undefined{
  if(!asset)return
  const ctx:ArtworkContext={...context,bounds:axis==='effect'?effectBounds(context.mode,asset.id,context.mobile):artworkBounds(context.mode,axis,context.mobile)}
  const instance=asset.create(ctx)
  if(!(instance.group instanceof THREE.Group)||typeof instance.update!=='function')throw Error('Asset did not supply an artwork group and update')
  if(axis==='effect')maskEffectArt(instance.group,context.mode,strength)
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
