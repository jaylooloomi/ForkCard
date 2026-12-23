import * as THREE from 'three'
import type { AssetContext, SurfaceInstance } from '../contract'
import { clamp } from './noise.ts'

/** One texel of the card. Colour is sRGB 0..1; h is relief in card units (10 = card width). */
export type Texel={r:number;g:number;b:number;h:number;rough:number;metal:number;ao:number}
export type SurfaceSpec={
 id:string
 /** Card position: x 0..10 left→right, y 0..6.25 bottom→top. Write every channel you need. */
 paint(x:number,y:number,o:Texel):void
 /** Scales relief into the normal map. 1 = physically true to h. */
 relief?:number
 material?:THREE.MeshPhysicalMaterialParameters
 edge?:THREE.MeshPhysicalMaterialParameters
 ink:string;accent:string;background:string
 /** Optional GLSL patch for structure maps cannot express (diffraction, parallax depth…).
  * Runs after the maps are read. Available: vCard (vec2, card units, centred), uTime, uLook (vec2),
  * normal, vViewPosition, diffuseColor, roughnessFactor, metalnessFactor, totalEmissiveRadiance. */
 glsl?:{head?:string;body:string}
}
type Baked={w:number;h:number;map:Uint8Array;normal:Uint8Array;orm:Uint8Array}
let last:{key:string;baked:Baked}|undefined
export function bakeSurface(spec:SurfaceSpec,mobile:boolean):Baked{
 const key=spec.id+mobile;if(last?.key===key)return last.baked
 const w=mobile?768:1152,h=mobile?480:720,n=w*h,map=new Uint8Array(n*4),normal=new Uint8Array(n*4),orm=new Uint8Array(n*4),height=new Float32Array(n)
 const o:Texel={r:.5,g:.5,b:.5,h:0,rough:.5,metal:0,ao:1},step=10/w,byte=(v:number)=>Math.round(clamp(v)*255)
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
  o.r=o.g=o.b=.5;o.h=0;o.rough=.5;o.metal=0;o.ao=1;spec.paint((x+.5)*step,(y+.5)*step,o)
  const k=i*4;map[k]=byte(o.r);map[k+1]=byte(o.g);map[k+2]=byte(o.b);map[k+3]=255;height[i]=o.h
  orm[k]=byte(o.ao);orm[k+1]=byte(o.rough);orm[k+2]=byte(o.metal);orm[k+3]=255
 }
 const q=(spec.relief??1)/(2*step)
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
  const dx=(height[y*w+Math.max(0,x-1)]!-height[y*w+Math.min(w-1,x+1)]!)*q,dy=(height[Math.max(0,y-1)*w+x]!-height[Math.min(h-1,y+1)*w+x]!)*q,l=Math.hypot(dx,dy,1),k=i*4
  normal[k]=byte(dx/l*.5+.5);normal[k+1]=byte(dy/l*.5+.5);normal[k+2]=byte(1/l*.5+.5);normal[k+3]=255
 }
 const baked={w,h,map,normal,orm};last={key,baked};return baked
}
export function dataTexture(data:Uint8Array,w:number,h:number,color=false,wrap:THREE.Wrapping=THREE.ClampToEdgeWrapping){
 const t=new THREE.DataTexture(data as Uint8Array<ArrayBuffer>,w,h,THREE.RGBAFormat);t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace
 t.wrapS=t.wrapT=wrap;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t
}
/** Bakes the full, non-repeating card face once and returns a lit physical material. */
export function surface(ctx:AssetContext,spec:SurfaceSpec):SurfaceInstance{
 const b=bakeSurface(spec,ctx.mobile),orm=dataTexture(b.orm,b.w,b.h)
 const m=new THREE.MeshPhysicalMaterial({map:dataTexture(b.map,b.w,b.h,true),normalMap:dataTexture(b.normal,b.w,b.h),roughnessMap:orm,metalnessMap:orm,aoMap:orm,roughness:1,metalness:1,...spec.material})
 m.name=spec.id
 const uniforms={uTime:{value:0},uLook:{value:new THREE.Vector2()}};m.userData.live=uniforms
 if(spec.glsl){
  const g=spec.glsl
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,uniforms)
   s.vertexShader='varying vec2 vCard;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCard=position.xy;')
   s.fragmentShader='varying vec2 vCard;uniform float uTime;uniform vec2 uLook;\n'+(g.head||'')+'\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{'+g.body+'}')
  }
  m.customProgramCacheKey=()=>'surface:'+spec.id
 }
 const edge=spec.edge?new THREE.MeshPhysicalMaterial(spec.edge):undefined
 return{surface:m,edge,ink:spec.ink,accent:spec.accent,background:spec.background}
}
