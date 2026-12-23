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
const get=(i,n)=>i.group.getObjectByName('bakery:'+n)
test('actual scored bread, laminated pastry and sliding oven tray in mobile/desktop safety bounds',()=>{
 for(const c of layouts){const i=asset.create(c),d=inspect(i)
  try{
   assert.ok(d.draws<=75,'draws '+d.draws);assert.ok(d.tris<=(c.mobile?25000:80000),'triangles '+d.tris)
   const loaf=get(i,'scored-oven-loaf'),crescent=get(i,'laminated-croissant')
   for(const p of [loaf,crescent]){
    assert.ok(p.isMesh&&p.geometry.attributes.normal.count>200)
    assert.equal(p.material.vertexColors,true)
    const cols=p.geometry.attributes.color.array;assert.ok(new Set(cols).size>100)
   }
   assert.ok(get(i,'display-glass').material.transmission>0)
   assert.ok(get(i,'flour-dusting').isInstancedMesh)
   console.log(c.mode,c.mobile?'mobile':'desktop',d.draws,d.tris)
   let min=Infinity,max=-Infinity
   for(let k=0;k<240;k++){
    i.update({time:k*.137-4,delta:.137,motion:true})
    const z=get(i,'moving-oven-tray').position.z;min=Math.min(min,z);max=Math.max(max,z)
    const b=new THREE.Box3().setFromObject(i.group,true)
    assert.ok(b.min.x>=c.bounds.minX-1e-5,b.min.x);assert.ok(b.max.x<=c.bounds.maxX+1e-5,b.max.x)
    assert.ok(b.min.y>=c.bounds.minY-1e-5,b.min.y);assert.ok(b.max.y<=c.bounds.maxY+1e-5,b.max.y)
   }
   assert.ok(max-min>.15)
  }finally{release(i)}
 }
 assert.equal(inspect(asset.create({...base,bounds:{minX:0,maxX:0,minY:0,maxY:0}})).draws,0)
})
test('seeded crust variation and tray/stand animation deterministic, reduced motion/rest and core disposal',()=>{
 const a=asset.create(base),b=asset.create(base),c=asset.create({...base,seed:677})
 try{
  const colors=i=>get(i,'laminated-croissant').geometry.attributes.color.array
  assert.deepEqual(colors(a),colors(b));assert.notDeepEqual(colors(a),colors(c))
  const state=i=>[get(i,'moving-oven-tray').position.z,get(i,'pastry-stand').rotation.y,get(i,'rolling-pin').rotation.x]
  a.update({time:1,delta:.2,motion:true});b.update({time:1,delta:.01,motion:true})
  assert.deepEqual(state(a),state(b));a.update({time:4.2,delta:.2,motion:true});assert.notDeepEqual(state(a),state(b))
  a.update({time:2,motion:false,delta:0});const rest=state(a)
  b.update({time:999,motion:false,delta:0});assert.deepEqual(rest,state(b))
  a.update({time:NaN,motion:true,delta:0});assert.deepEqual(state(a),rest)
  const s=inspect(a);let count=0;for(const o of [...s.geos,...s.materials,...s.textures])o.addEventListener('dispose',()=>count++)
  release(a);assert.equal(count,s.geos.size+s.materials.size+s.textures.size)
 }finally{release(b);release(c)}
})
