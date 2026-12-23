import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset,{iceOptics} from './index.ts'

test('ice has reproducible seeded internal fractures and inclusions, sparse frosted exterior and bounded maps',()=>{
 const a=iceOptics(14,true),b=iceOptics(14,true),c=iceOptics(15,true)
 assert.deepEqual(a,b);assert.notDeepEqual(a.body,c.body);assert.equal(a.size,128)
 assert.equal(iceOptics(13,false).size,256)
 assert.ok(a.fracture.some(x=>x>45));assert.ok(a.bubbleMask.some(x=>x>30))
 assert.ok(a.fracture.filter(x=>x>45).length<a.size*a.size*.3)
 assert.ok(a.bubbleMask.filter(x=>x>30).length<a.size*a.size*.2)
 let outer=0,inner=0,count=0
 for(let i=0;i<a.size;i++){
   outer+=a.rough[i*4];inner+=a.rough[(64*a.size+i)*4];count++
 }
 assert.ok((outer-inner)/count>20)
 for(let i=0;i<a.rough.length;i+=4){
   assert.equal(a.body[i+3],255);assert.equal(a.depth[i+3],255)
   assert.equal(a.rough[i],a.rough[i+1]);assert.equal(a.rough[i],a.rough[i+2])
 }
})

test('real physical frozen bulk, mobile budgets, contrast and ownership',()=>{
 const ctx={mode:'front',width:10,height:6.25,mobile:false,seed:81}
 const d=asset.create(ctx),m=asset.create({...ctx,mobile:true})
 const lum=hex=>hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((a,n,i)=>a+n*[.2126,.7152,.0722][i],0)
 for(const o of [d,m]){
   const {surface:s,edge:e}=o
   assert.ok(s instanceof THREE.MeshPhysicalMaterial&&e instanceof THREE.MeshPhysicalMaterial)
   assert.equal(s.metalness,0);assert.equal(e.metalness,0)
   assert.equal(s.ior,1.31);assert.equal(e.ior,1.31);assert.ok(s.roughness>e.roughness)
   assert.equal(s.map.colorSpace,THREE.SRGBColorSpace)
   assert.equal(s.thicknessMap.colorSpace,THREE.NoColorSpace)
   assert.equal(s.roughnessMap.colorSpace,THREE.NoColorSpace)
   assert.ok((lum(o.background)+.05)/(lum(o.ink)+.05)>7)
   assert.ok((lum(o.background)+.05)/(lum(o.accent)+.05)>4.5)
   const owned=new Set([s,e,s.map,s.thicknessMap,s.roughnessMap])
   let disposed=0;for(const t of owned)t.addEventListener('dispose',()=>disposed++)
   for(const t of owned)t.dispose()
   assert.equal(disposed,5);assert.equal(o.dispose,undefined)
 }
 assert.ok(m.surface.transmission<d.surface.transmission)
 assert.equal(m.edge.transmission,0)
 assert.ok(d.edge.transmission>.5)
 assert.equal(m.surface.map.image.data.byteLength*3,196608)
})
