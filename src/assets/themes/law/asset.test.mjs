// Original rear-scene characterization retained; front heroes are tested in front-heroes-b.test.ts.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import law from './index.ts'
const base={mode:'back',width:10,height:6.25,mobile:true,seed:8047,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},{...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},{...base,width:6.25,height:10,mode:'back',bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},{...base,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
function inspect(i){const geos=new Set(),mats=new Set();let draws=0,tris=0;i.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material))mats.add(m);if(o.isMesh||o.isLine)draws++;if(o.isMesh)tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)});return {geos,mats,draws,tris}}
function release(i){const s=inspect(i);for(const g of s.geos)g.dispose();for(const m of s.mats)m.dispose();i.dispose?.()}
const beam=i=>i.group.getObjectByName('law:balance-beam')
const pans=i=>['-1','1'].map(s=>i.group.getObjectByName('law:pan:'+s))
const ribbon=i=>i.group.getObjectByName('law:bookmark')
test('law is safe in each layout, has level pans and bounds its geometry cost',()=>{
 for(const ctx of layouts){
  const i=law.create(ctx)
  try{
   const s=inspect(i);assert.ok(s.draws<=75,'draws '+s.draws);if(ctx.mobile)assert.ok(s.tris<=25000,'triangles '+s.tris)
   for(let n=0;n<240;n++){
    i.update({time:n*.083-4.1,delta:.083,motion:true})
    const b=ctx.bounds,bbox=new THREE.Box3().setFromObject(i.group,true)
    assert.ok(bbox.min.x>=b.minX-1e-5&&bbox.max.x<=b.maxX+1e-5&&bbox.min.y>=b.minY-1e-5&&bbox.max.y<=b.maxY+1e-5,JSON.stringify({bbox,b}))
    assert.ok(Math.abs(beam(i).rotation.z)<.042)
    for(const p of pans(i))assert.ok(Math.abs(p.rotation.z+beam(i).rotation.z)<1e-9)
   }
   console.log(ctx.mode,ctx.mobile?'mobile':'desktop','draws',s.draws,'triangles',s.tris)
  }finally{release(i)}
 }
 const empty=law.create({...base,bounds:{minX:0,maxX:0,minY:0,maxY:0}});assert.equal(inspect(empty).draws,0)
})
test('settling scale and bookmark are seeded, repeatable, motion-safe and disposable',()=>{
 const a=law.create(base),b=law.create(base),c=law.create({...base,seed:9121})
 try{
  a.update({time:4.43,delta:1,motion:true});b.update({time:4.43,delta:.07,motion:true});c.update({time:4.43,delta:1,motion:true})
  assert.equal(beam(a).rotation.z,beam(b).rotation.z);assert.notEqual(beam(a).rotation.z,beam(c).rotation.z)
  assert.deepEqual(ribbon(a).rotation.toArray(),ribbon(b).rotation.toArray())
  const before=beam(a).rotation.z;a.update({time:5.3,delta:.1,motion:true});assert.notEqual(beam(a).rotation.z,before)
  a.update({time:900,delta:1,motion:false});let still=ribbon(a).rotation.toArray();assert.equal(beam(a).rotation.z,0)
  a.update({time:NaN,delta:NaN,motion:true});assert.deepEqual(ribbon(a).rotation.toArray(),still);assert.equal(beam(a).rotation.z,0)
  const s=inspect(a);let disposed=0
  for(const g of s.geos)g.addEventListener('dispose',()=>disposed++)
  for(const m of s.mats)m.addEventListener('dispose',()=>disposed++)
  release(a);assert.equal(disposed,s.geos.size+s.mats.size)
 }finally{release(b);release(c)}
})
