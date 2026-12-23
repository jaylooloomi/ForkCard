import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset,{dichroicFilm} from './index.ts'

test('dichroic film is a reproducible smooth grayscale nanometre map, not a rainbow color texture',()=>{
 const a=dichroicFilm(27,true),b=dichroicFilm(27,true),c=dichroicFilm(28,true)
 assert.deepEqual(a,b);assert.notDeepEqual(a.thickness,c.thickness)
 assert.equal(a.size,64);assert.equal(dichroicFilm(27,false).size,128)
 const vals=[]
 let maxStep=0
 for(let y=0;y<a.size;y++)for(let x=0;x<a.size;x++){
   const i=4*(y*a.size+x), right=4*(y*a.size+(x+1)%a.size)
   const t=a.thickness[i]
   vals.push(t)
   maxStep=Math.max(maxStep,Math.abs(t-a.thickness[right]))
   for(const m of [a.thickness,a.rough]){
     assert.equal(m[i],m[i+1]);assert.equal(m[i],m[i+2]);assert.equal(m[i+3],255)
   }
   assert.ok(a.rough[i]>=185&&a.rough[i]<=230)
 }
 assert.ok(Math.max(...vals)-Math.min(...vals)>110)
 assert.ok(Math.min(...vals)>18&&Math.max(...vals)<237)
 assert.ok(maxStep<30)
})

test('real Three.js dielectric thin-film material, shared resource ownership, mobile limits and contrasting fallback',()=>{
 const ctx={mode:'front',width:10,height:6.25,seed:33,mobile:false}
 const d=asset.create(ctx),m=asset.create({...ctx,mobile:true})
 const L=hex=>hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((a,n,i)=>a+n*[.2126,.7152,.0722][i],0)
 for(const x of [d,m]){
   const {surface:s,edge:e}=x
   assert.ok(s instanceof THREE.MeshPhysicalMaterial&&e instanceof THREE.MeshPhysicalMaterial)
   assert.equal(s.metalness,0);assert.equal(e.metalness,0)
   assert.equal(s.iridescence,1);assert.ok(e.iridescence>0);assert.equal(s.iridescenceIOR,1.82)
   assert.deepEqual([s.iridescenceThicknessMinimum,s.iridescenceThicknessMaximum],[110,435])
   assert.equal(s.iridescenceThicknessMap.colorSpace,THREE.NoColorSpace)
   assert.equal(s.roughnessMap.colorSpace,THREE.NoColorSpace)
   assert.equal(s.envMap.mapping,THREE.EquirectangularReflectionMapping)
   assert.equal(s.envMap,e.envMap)
   assert.ok(e.roughness<s.roughness)
   assert.equal(s.map,null)
   assert.ok((L(x.background)+.05)/(L(x.ink)+.05)>7)
   assert.ok((L(x.background)+.05)/(L(x.accent)+.05)>4.5)
   const owned=new Set([s,e,s.iridescenceThicknessMap,s.roughnessMap,s.envMap,e.envMap])
   let disposed=0
   for(const thing of owned)thing.addEventListener('dispose',()=>disposed++)
   for(const thing of owned)thing.dispose()
   assert.equal(disposed,5);assert.equal(x.dispose,undefined)
 }
 assert.equal(m.surface.iridescenceThicknessMap.image.width,64)
 assert.equal(d.surface.iridescenceThicknessMap.image.width,128)
 assert.ok(m.surface.transmission<d.surface.transmission)
 assert.equal(m.edge.transmission,0)
 assert.ok(d.edge.transmission>.5)
})
