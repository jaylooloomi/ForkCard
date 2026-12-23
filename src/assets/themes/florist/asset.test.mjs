import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const base={mode:'front',width:10,height:6.25,mobile:true,seed:4362,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},{...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},{...base,mode:'back',width:6.25,height:10,bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},{...base,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
function inspect(i){const geos=new Set(),materials=new Set();let draws=0,tris=0
 i.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material))materials.add(m);if(o.isMesh){draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)}})
 return {geos,materials,draws,tris}}
function release(i){const d=inspect(i);for(const o of [...d.geos,...d.materials])o.dispose();i.dispose?.()}
const get=(i,n)=>i.group.getObjectByName('florist:'+n)
test('real sculpted double petal blooms, hollow ceramic vase and scissors fit all layouts',()=>{
 for(const c of layouts){const i=asset.create(c);const d=inspect(i)
  try{
   assert.ok(d.draws<=100,'draws '+d.draws)
   if(c.mobile)assert.ok(d.tris<=26000,'triangles '+d.tris)
   else assert.ok(d.tris<90000,'triangles '+d.tris)
   assert.equal(get(i,'hollow-ceramic-vase').geometry.type,'LatheGeometry')
   for(let k=0;k<5;k++){const branch=get(i,'branch-'+k);assert.ok(branch);const petals=branch.getObjectByName('florist:petal-layer-0');assert.ok(petals.isInstancedMesh);assert.ok(petals.count>=8);assert.ok(branch.getObjectByName('florist:petal-layer-1').count>=5)}
   assert.equal(get(i,'scissors').children.filter(x=>x.isGroup).length,2)
   console.log(c.mode,c.mobile?'mobile':'desktop',d.draws,d.tris)
   for(let k=0;k<240;k++){i.update({time:k*.137-4,delta:.137,motion:true});const b=new THREE.Box3().setFromObject(i.group,true)
    assert.ok(b.min.x>=c.bounds.minX-1e-5,b.min.x);assert.ok(b.max.x<=c.bounds.maxX+1e-5,b.max.x)
    assert.ok(b.min.y>=c.bounds.minY-1e-5,b.min.y);assert.ok(b.max.y<=c.bounds.maxY+1e-5,b.max.y)
   }
  }finally{release(i)}
 }
 assert.equal(inspect(asset.create({...base,bounds:{minX:0,maxX:0,minY:1,maxY:1}})).draws,0)
})
test('seeded bouquet and sway, reduced motion, actual resource lifecycle',()=>{
 const a=asset.create(base),b=asset.create(base),c=asset.create({...base,seed:677})
 const vals=i=>get(i,'branch-1').rotation.toArray()
 try{
  a.update({time:1,delta:.2,motion:true});b.update({time:1,delta:.01,motion:true});c.update({time:1,delta:.01,motion:true})
  assert.deepEqual(vals(a),vals(b));assert.notDeepEqual(vals(a),vals(c))
  const initial=vals(a);a.update({time:6,delta:.1,motion:true});assert.notDeepEqual(vals(a),initial)
  a.update({time:1,motion:false,delta:0});const rest=vals(a)
  a.update({time:999,motion:false,delta:0});assert.deepEqual(vals(a),rest)
  a.update({time:NaN,motion:true,delta:0});assert.deepEqual(vals(a),rest)
  const s=inspect(a);let count=0;for(const o of [...s.geos,...s.materials])o.addEventListener('dispose',()=>count++)
  release(a);assert.equal(count,s.geos.size+s.materials.size)
 }finally{release(b);release(c)}
})
