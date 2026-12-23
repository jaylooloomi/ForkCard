import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const createBack=ctx=>asset.create({...ctx,mode:'back'})
const base={mode:'front',width:10,height:6.25,mobile:true,seed:4507,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},{...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},{...base,mode:'back',width:6.25,height:10,bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},{...base,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
const find=(i,n)=>i.group.getObjectByName('space-station:'+n)
function inspect(i){
 const geos=new Set(),mats=new Set(),textures=new Set();let draws=0,tris=0
 i.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)}if(o.isMesh){draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)}})
 return{geos,mats,textures,draws,tris}
}
function release(i){const r=inspect(i);for(const x of [...r.geos,...r.mats,...r.textures])x.dispose();i.dispose?.()}
test('civilian miniature geometry and moving artwork fit reserved safe zone',()=>{
 for(const ctx of layouts){
  const i=createBack(ctx),d=inspect(i)
  try {
   assert.ok(find(i,'main-module').geometry instanceof THREE.CylinderGeometry)
   assert.ok(find(i,'civil-orbital-laboratory'));assert.ok(find(i,'radial-dock'));assert.ok(find(i,'communications-dish'))
   assert.equal(find(i,'observation-windows').count,5)
   assert.ok(find(i,'diagonal-truss').count>=60)
   assert.equal(find(i,'radiator-louvres').count,22)
   assert.equal(find(i,'photovoltaic-cells').count,ctx.mobile?30:50)
   assert.ok(find(i,'earth-globe').geometry.attributes.color)
   assert.ok(d.draws<=80,'draws '+d.draws);assert.ok(d.tris<=(ctx.mobile?25000:80000),'tris '+d.tris)
   console.log(ctx.mode,ctx.mobile?'mobile':'desktop',d.draws,d.tris)
   for(let n=0;n<240;n++){
    i.update({time:n*.137-4,delta:.137,motion:true})
    const b=new THREE.Box3().setFromObject(i.group,true)
    assert.ok(b.min.x>=ctx.bounds.minX-1e-5,'min x '+b.min.x);assert.ok(b.max.x<=ctx.bounds.maxX+1e-5,'max x '+b.max.x)
    assert.ok(b.min.y>=ctx.bounds.minY-1e-5,'min y '+b.min.y);assert.ok(b.max.y<=ctx.bounds.maxY+1e-5,'max y '+b.max.y)
   }
  } finally {release(i)}
 }
 assert.equal(inspect(createBack({...base,bounds:{minX:0,maxX:0,minY:0,maxY:0}})).draws,0)
})
test('actual orbit, solar articulation and globe rotation are deterministic and low-motion safe; all geometry is host-owned',()=>{
 const a=createBack(base),b=createBack(base),c=createBack({...base,seed:11})
 const state=i=>[find(i,'civil-orbital-laboratory').rotation.y,find(i,'civil-orbital-laboratory').rotation.z,find(i,'solar-hinge').rotation.x,find(i,'earth-pivot').rotation.y]
 try{
  a.update({time:5,delta:.2,motion:true});b.update({time:5,delta:.01,motion:true});c.update({time:5,delta:.2,motion:true})
  assert.deepEqual(state(a),state(b));assert.notDeepEqual(state(a),state(c))
  a.update({time:8.2,delta:0,motion:true});assert.notDeepEqual(state(a),state(b))
  a.update({time:7,motion:false,delta:.4});b.update({time:833,motion:false,delta:0});assert.deepEqual(state(a),state(b))
  a.update({time:NaN,motion:true,delta:0});assert.deepEqual(state(a),state(b))
  const r=inspect(a);let count=0;for(const x of [...r.geos,...r.mats,...r.textures])x.addEventListener('dispose',()=>count++)
  release(a);assert.equal(count,r.geos.size+r.mats.size+r.textures.size)
 }finally{release(b);release(c)}
})

