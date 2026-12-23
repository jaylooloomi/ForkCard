import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const createBack=ctx=>asset.create({...ctx,mode:'back'})
const base={mode:'front',width:10,height:6.25,mobile:true,seed:237,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},
 {...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},
 {...base,width:6.25,height:10,mode:'back',bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},
 {...base,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
function stats(i){const geos=new Set(),mats=new Set();let draws=0,triangles=0
 i.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material))mats.add(m);if(o.isMesh||o.isLine)draws++;if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)})
 return {geos,mats,draws,triangles}}
function release(i){const s=stats(i);for(const g of s.geos)g.dispose();for(const m of s.mats)m.dispose();i.dispose?.()}
const pose=i=>['astronomy:telescope-tilt','astronomy:planet-0','astronomy:planet-1','astronomy:planet-2'].map(name=>{
 const o=i.group.getObjectByName(name);assert.ok(o,name);return o.rotation.toArray().slice(0,3)})
test('astronomy geometry, budget, five layouts and time-derived tilt/orbit',()=>{
 assert.equal(asset.id,'astronomy')
 for(const ctx of layouts){const i=createBack(ctx);try{
  const s=stats(i);assert.ok(s.draws<=75,s.draws);if(ctx.mobile)assert.ok(s.triangles<=25000,s.triangles)
  const lens=i.group.getObjectByName('astronomy:objective-lens')
  assert.ok(lens.material.isMeshPhysicalMaterial && lens.geometry.attributes.position.count>20)
  let first=pose(i);let changed=false
  for(let n=0;n<240;n++){
   i.update({time:n*.087-5,delta:.087,motion:true})
   const bb=new THREE.Box3().setFromObject(i.group,true),b=ctx.bounds
   assert.ok(bb.min.x>=b.minX-1e-5&&bb.max.x<=b.maxX+1e-5&&bb.min.y>=b.minY-1e-5&&bb.max.y<=b.maxY+1e-5,JSON.stringify({bb,b}))
   const p=pose(i);assert.ok(p.flat().every(Number.isFinite));if(JSON.stringify(p)!==JSON.stringify(first))changed=true
  }
  assert.ok(changed);console.log(ctx.mode,ctx.mobile?'mobile':'desktop',s.draws,s.triangles)
 }finally{release(i)}}
 assert.equal(stats(createBack({...base,bounds:{minX:0,maxX:0,minY:1,maxY:1}})).draws,0)
})
test('astronomy determinism, reduced motion, invalid time and host disposal',()=>{
 const a=createBack(base),b=createBack(base),c=createBack({...base,seed:987})
 try{
  for(const i of [a,b,c])i.update({time:2.6,delta:.2,motion:true})
  assert.deepEqual(pose(a),pose(b));assert.notDeepEqual(pose(a),pose(c));assert.notEqual(pose(a)[1][1],pose(a)[2][1])
  a.update({time:9,delta:1,motion:false});const still=pose(a)
  a.update({time:99,delta:2,motion:false});assert.deepEqual(pose(a),still)
  a.update({time:NaN,delta:NaN,motion:true});assert.deepEqual(pose(a),still)
  const s=stats(a);let disposed=0
  for(const g of s.geos)g.addEventListener('dispose',()=>disposed++)
  for(const m of s.mats)m.addEventListener('dispose',()=>disposed++)
  release(a);assert.equal(disposed,s.geos.size+s.mats.size)
 }finally{release(b);release(c)}
})
