import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const base={mode:'front',width:10,height:6.25,mobile:true,seed:2851,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},{...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},{...base,mode:'back',width:6.25,height:10,bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},{...base,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
function inspect(i){const geos=new Set(),materials=new Set(),textures=new Set();let draws=0,tris=0
i.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)}if(o.isMesh){draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)}})
return {geos,materials,textures,draws,tris}}
function release(i){const r=inspect(i);for(const x of [...r.geos,...r.materials,...r.textures])x.dispose();i.dispose?.()}
const find=(i,n)=>i.group.getObjectByName('gardening:'+n)
test('genuine hollow terracotta pots, cambered leaf meshes, bench, trowel and watering can fit reserved layouts',()=>{
for(const ctx of layouts){
 const i=asset.create(ctx);const d=inspect(i)
 try {
  assert.equal(find(i,'hollow-terracotta-planter').geometry.type,'LatheGeometry')
  const leaf=find(i,'seedling-leaf').geometry.attributes.position
  assert.ok(leaf.count>20);assert.ok(Math.max(...Array.from({length:leaf.count},(_,k)=>leaf.getZ(k)))>.05)
  assert.equal(find(i,'watering-drops').isInstancedMesh,true)
  assert.ok(d.draws<=75,'draws '+d.draws)
  assert.ok(d.tris<=(ctx.mobile?25000:80000),'tris '+d.tris)
  console.log(ctx.mode,ctx.mobile?'mobile':'desktop',d.draws,d.tris)
  let enabled=false
  for(let n=0;n<240;n++){
   i.update({time:n*.137-4,delta:.137,motion:true})
   enabled ||= find(i,'watering-drops').visible
   const b=new THREE.Box3().setFromObject(i.group,true)
   assert.ok(b.min.x>=ctx.bounds.minX-1e-5,b.min.x);assert.ok(b.max.x<=ctx.bounds.maxX+1e-5,b.max.x)
   assert.ok(b.min.y>=ctx.bounds.minY-1e-5,b.min.y);assert.ok(b.max.y<=ctx.bounds.maxY+1e-5,b.max.y)
  }
  assert.ok(enabled,'watering never enabled')
 }finally{release(i)}
}
assert.equal(inspect(asset.create({...base,bounds:{minX:0,maxX:0,minY:0,maxY:0}})).draws,0)
})
test('seeded soil texture and wind/watering cycles deterministic, reduced motion and ownership',()=>{
 const a=asset.create(base),b=asset.create(base),c=asset.create({...base,seed:512})
 try{
 const tex=i=>find(i,'seeded-soil').material.map
 assert.deepEqual(tex(a).image.data,tex(b).image.data);assert.notDeepEqual(tex(a).image.data,tex(c).image.data)
 assert.equal(tex(a).image.width,64)
 const state=i=>[find(i,'watering-can').rotation.z,find(i,'living-seedling-0').rotation.z,find(i,'seedling-leaf').rotation.z,find(i,'watering-drops').visible,...find(i,'watering-drops').instanceMatrix.array]
 a.update({time:5,delta:.2,motion:true});b.update({time:5,delta:.01,motion:true})
 assert.deepEqual(state(a),state(b));a.update({time:8.2,delta:0,motion:true});assert.notDeepEqual(state(a),state(b))
 a.update({time:7,motion:false,delta:.4});b.update({time:833,motion:false,delta:0});assert.deepEqual(state(a),state(b));assert.equal(find(a,'watering-drops').visible,false)
 a.update({time:NaN,motion:true,delta:0});assert.deepEqual(state(a),state(b))
 const r=inspect(a);let disposed=0;for(const x of [...r.geos,...r.materials,...r.textures])x.addEventListener('dispose',()=>disposed++)
 release(a);assert.equal(disposed,r.geos.size+r.materials.size+r.textures.size)
 }finally{release(b);release(c)}
})

