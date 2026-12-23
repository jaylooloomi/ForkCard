import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import acrylic,{acrylicPolish} from './index.ts'

test('clear PMMA polish is reproducible, sparse, correlated and bounded',()=>{
 const a=acrylicPolish(8,true),b=acrylicPolish(8,true),c=acrylicPolish(9,true),d=acrylicPolish(8,false)
 assert.deepEqual(a,b);assert.notDeepEqual(a.rough,c.rough)
 assert.equal(a.size,128);assert.equal(d.size,256)
 let marked=0
 for(let i=0;i<a.rough.length;i+=4){
   assert.ok(a.rough[i]>=166&&a.rough[i]<=237)
   assert.ok(a.bump[i]>=86&&a.bump[i]<=128)
   if(a.rough[i]>166){marked++;assert.ok(a.bump[i]<=128)}
   for(const map of [a.rough,a.bump]){
     assert.equal(map[i],map[i+1]);assert.equal(map[i],map[i+2]);assert.equal(map[i+3],255)
   }
 }
 assert.ok(marked>15&&marked/(a.size*a.size)<.09,{marked})
})

test('actual Three.js physical material, transmission budget, optical edge and accessibility',()=>{
 const ctx={mode:'front',width:10,height:6.25,seed:133,mobile:false}
 const desktop=acrylic.create(ctx), mobile=acrylic.create({...ctx,mobile:true})
 const L=hex=>hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((a,n,i)=>a+n*[.2126,.7152,.0722][i],0)
 for(const v of [desktop,mobile]){
   const {surface,edge,ink,accent,background}=v
   for(const mat of [surface,edge]){
     assert.ok(mat instanceof THREE.MeshPhysicalMaterial)
     assert.equal(mat.ior,1.49);assert.equal(mat.metalness,0);assert.ok(mat.thickness>0)
     assert.equal(mat.envMap.mapping,THREE.EquirectangularReflectionMapping)
   }
   assert.equal(surface.envMap,edge.envMap)
   assert.ok(surface.roughness<=.085&&edge.roughness<surface.roughness*.4)
   assert.equal(surface.roughnessMap.colorSpace,THREE.NoColorSpace)
   assert.equal(surface.bumpMap.colorSpace,THREE.NoColorSpace)
   assert.ok(surface.bumpScale<.004&&surface.bumpScale>0)
   assert.ok((L(background)+.05)/(L(ink)+.05)>7)
   assert.ok((L(background)+.05)/(L(accent)+.05)>4.5)
   const resources=new Set([surface,edge,surface.roughnessMap,surface.bumpMap,surface.envMap,edge.envMap])
   let released=0
   for(const r of resources)r.addEventListener('dispose',()=>released++)
   for(const r of resources)r.dispose()
   assert.equal(released,5)
   assert.equal(v.dispose,undefined)
 }
 assert.ok(desktop.surface.transmission>.9&&mobile.surface.transmission>.6&&mobile.surface.transmission<.7)
 assert.equal(mobile.edge.transmission,0);assert.ok(desktop.edge.transmission>.9)
 assert.equal(mobile.surface.bumpMap.image.width,128);assert.equal(desktop.surface.bumpMap.image.width,256)
})
