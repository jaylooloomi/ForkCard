import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { readdirSync } from 'node:fs'
import { createSurface, createArt, artworkBounds,disposeArt } from '../src/assets/runtime.ts'
const base=new URL('../src/assets/',import.meta.url)
const names=axis=>readdirSync(new URL(axis+'/',base),{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>e.name)
const modules=async axis=>Promise.all(names(axis).map(async id=>({id,mod:(await import(new URL(axis+'/'+id+'/index.ts',base))).default})))
const contexts=()=>['front','back'].flatMap(mode=>[true,false].map(mobile=>({mode,width:10,height:6.25,seed:mode==='front'?813:919,mobile})))
function reachable(root,extra=[]){
 const materials=new Set(extra), all=new Set()
 root.traverse(o=>{
   if(o instanceof THREE.Mesh ||o instanceof THREE.Line||o instanceof THREE.Points){
     if(o instanceof THREE.InstancedMesh)all.add(o)
     all.add(o.geometry)
     for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m)
   }
 })
 for(const material of materials){all.add(material);for(const value of Object.values(material))if(value instanceof THREE.Texture)all.add(value);if(material instanceof THREE.ShaderMaterial)for(const uniform of Object.values(material.uniforms))if(uniform.value instanceof THREE.Texture)all.add(uniform.value)}
 return all
}
function watch(root,extra=[]){const seen=new Map();for(const item of reachable(root,extra)){seen.set(item,0);item.addEventListener('dispose',()=>seen.set(item,seen.get(item)+1))} return seen}
function verifyDispose(seen,label){for(const [resource,count] of seen)assert.equal(count,1,label+' '+resource.type+' '+count)}
function exactBounds(root,box,id){
 root.updateMatrixWorld(true)
 const p=new THREE.Vector3(),local=new THREE.Matrix4(),world=new THREE.Matrix4()
 root.traverse(obj=>{
   if(!(obj instanceof THREE.Mesh||obj instanceof THREE.Line||obj instanceof THREE.Points))return
   const attribute=obj.geometry.getAttribute('position')
   if(!attribute)return
   for(let i=0;i<(obj instanceof THREE.InstancedMesh?obj.count:1);i++){
     if(obj instanceof THREE.InstancedMesh){obj.getMatrixAt(i,local);world.multiplyMatrices(obj.matrixWorld,local)}
     else world.copy(obj.matrixWorld)
     for(let n=0;n<attribute.count;n++){
       p.fromBufferAttribute(attribute,n).applyMatrix4(world)
       assert.ok([p.x,p.y,p.z].every(Number.isFinite),id+' nonfinite vertex')
       assert.ok(p.x>=box.minX-.001&&p.x<=box.maxX+.001&&p.y>=box.minY-.001&&p.y<=box.maxY+.001,id+' art exceeded host bounds '+p.toArray())
     }
   }
 })
}
test('actual host creates each material separately for front/back and disposes every reachable resource once',async()=>{
 for(const {id,mod} of await modules('materials')){
   const sides=[]
   for(const context of contexts()){
     const v=createSurface(mod,context), extra=[...new Set([v.surface,v.edge??v.surface])]
     const empty=new THREE.Group()
     sides.push(v.surface)
     for(const key of ['ink','accent','background']) assert.match(v[key],/^#[\da-f]{6}$/i,id)
     const observed=watch(empty,extra)
     for(const item of observed.keys())if(item instanceof THREE.Texture && context.mobile){
       const image=item.image
       if(image?.width)assert.ok(image.width<=512 && image.height<=512,id+' oversized mobile image')
     }
     v.dispose?.();disposeArt(empty,extra);verifyDispose(observed,id)
   }
   assert.equal(new Set(sides).size,sides.length,id+' material instance reused across faces')
 }
})
test('actual host creates each effect inside protected bounds in both device modes and owns all reachable resources',async()=>{
 for(const {id,mod} of await modules('effects')){
   for(const ctx of contexts()){
     const a=createArt(mod,ctx,'effect'),box=artworkBounds(ctx.mode,'effect',ctx.mobile)
     for(const time of [0,.5,1,3,15,90]){
       a.update({time,delta:.016,motion:true});exactBounds(a.group,box,id+' '+ctx.mode+' '+ctx.mobile)
     }
     a.update({time:99,delta:0,motion:false});exactBounds(a.group,box,id+' reduced motion')
     const observed=watch(a.group);a.dispose?.();disposeArt(a.group);verifyDispose(observed,id)
   }
 }
})
test('actual host owns and releases each themed scene exactly once for front/back mobile and desktop',async()=>{
 for(const {id,mod} of await modules('themes')){
   for(const ctx of contexts()){
     const a=createArt(mod,ctx,'theme'),observed=watch(a.group)
     a.update({time:1,delta:.016,motion:true});a.dispose?.();disposeArt(a.group);verifyDispose(observed,id)
   }
 }
})
