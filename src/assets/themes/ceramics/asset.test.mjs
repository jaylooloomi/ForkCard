import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const base={mode:'front',width:10,height:6.25,mobile:true,seed:4362,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},{...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},{...base,mode:'back',width:6.25,height:10,bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},{...base,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
function inspect(i){const geos=new Set(),materials=new Set(),textures=new Set();let draws=0,tris=0
 i.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)}if(o.isMesh){draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)}})
 return {geos,materials,textures,draws,tris}}
function release(i){const d=inspect(i);for(const o of [...d.geos,...d.materials,...d.textures])o.dispose();i.dispose?.()}
const get=(i,n)=>i.group.getObjectByName('ceramics:'+n)
test('original hollow vase, glaze dish and real pottery wheel fit five reserved card layouts',()=>{
 for(const c of layouts){const i=asset.create(c);const d=inspect(i)
  try{
   assert.ok(d.draws<=75,'draws '+d.draws)
   if(c.mobile)assert.ok(d.tris<=25000,'triangles '+d.tris)
   else assert.ok(d.tris<80000,'triangles '+d.tris)
   assert.ok(get(i,'hollow-thrown-vessel').geometry.isBufferGeometry)
   assert.equal(get(i,'hollow-thrown-vessel').geometry.type,'LatheGeometry')
   assert.ok(get(i,'hollow-thrown-vessel').geometry.parameters.points.length>40)
   assert.ok(get(i,'translucent-glaze-dish').material.transmission>0)
   assert.equal(get(i,'finished-bowl').geometry.type,'LatheGeometry')
   assert.equal(get(i,'rotating-wheel').children.length>10,true)
   console.log(c.mode,c.mobile?'mobile':'desktop',d.draws,d.tris)
   for(let k=0;k<240;k++){i.update({time:k*.137-4,delta:.137,motion:true});const b=new THREE.Box3().setFromObject(i.group,true)
    assert.ok(b.min.x>=c.bounds.minX-1e-5,b.min.x)
    assert.ok(b.max.x<=c.bounds.maxX+1e-5,b.max.x)
    assert.ok(b.min.y>=c.bounds.minY-1e-5,b.min.y)
    assert.ok(b.max.y<=c.bounds.maxY+1e-5,b.max.y)
   }
  }finally{release(i)}
 }
 assert.equal(inspect(asset.create({...base,bounds:{minX:0,maxX:0,minY:1,maxY:1}})).draws,0)
})
test('seeded glaze, rotating tooling and shaping freeze, bounded resource ownership',()=>{
 const a=asset.create(base),b=asset.create(base),c=asset.create({...base,seed:677})
 try{
  const tex=i=>[...inspect(i).textures][0]
  assert.equal(tex(a).image.width,128);assert.deepEqual(tex(a).image.data,tex(b).image.data);assert.notDeepEqual(tex(a).image.data,tex(c).image.data)
  const phase=i=>get(i,'rotating-wheel').rotation.y
  const pos=i=>get(i,'trimming-tool').position.y
  const shape=i=>get(i,'hollow-thrown-vessel').scale.x
  a.update({time:1,delta:.2,motion:true});b.update({time:1,delta:.01,motion:true})
  assert.equal(phase(a),phase(b));assert.equal(pos(a),pos(b));assert.equal(shape(a),shape(b))
  a.update({time:9,delta:.2,motion:true});assert.notEqual(phase(a),phase(b));assert.notEqual(pos(a),pos(b));assert.notEqual(shape(a),shape(b))
  a.update({time:2,motion:false,delta:0});const rest=[phase(a),pos(a),shape(a)]
  a.update({time:999,motion:false,delta:0});assert.deepEqual([phase(a),pos(a),shape(a)],rest)
  a.update({time:NaN,motion:true,delta:0});assert.deepEqual([phase(a),pos(a),shape(a)],rest)
  const s=inspect(a);let count=0;for(const o of [...s.geos,...s.materials,...s.textures])o.addEventListener('dispose',()=>count++)
  release(a);assert.equal(count,s.geos.size+s.materials.size+s.textures.size)
 }finally{release(b);release(c)}
})
