import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const createBack=ctx=>asset.create({...ctx,mode:'back'})
const base={mode:'front',width:10,height:6.25,mobile:true,seed:4362,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},{...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},{...base,mode:'back',width:6.25,height:10,bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},{...base,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
function inspect(i){const geos=new Set(),mats=new Set();let draws=0,tris=0;i.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material))mats.add(m);if(o.isMesh){draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)}});return{geos,mats,draws,tris}}
function release(i){const s=inspect(i);for(const x of [...s.geos,...s.mats])x.dispose();i.group.traverse(o=>{if(o.isInstancedMesh)o.dispose()});i.dispose?.()}
const get=(i,n)=>i.group.getObjectByName('game-development:'+n)
test('sculpted controller and geometric game level fit every reserved layout',()=>{
 for(const c of layouts){const i=createBack(c);const d=inspect(i)
 try{
  assert.ok(d.draws<=75,'draws '+d.draws);assert.ok(d.tris<(c.mobile?25000:80000),'tris '+d.tris)
  assert.equal(get(i,'controller-shell').geometry.type,'ExtrudeGeometry')
  assert.equal(get(i,'editable-terrain').count,20);assert.equal(get(i,'navmesh-route').count,7)
  assert.ok(get(i,'test-avatar').children.length>=4)
  console.log(c.mode,c.mobile?'mobile':'desktop',d.draws,d.tris)
  for(let k=0;k<240;k++){i.update({time:k*.137-4,delta:.137,motion:true});const b=new THREE.Box3().setFromObject(i.group,true)
   assert.ok(b.min.x>=c.bounds.minX-1e-5,b.min.x);assert.ok(b.max.x<=c.bounds.maxX+1e-5,b.max.x)
   assert.ok(b.min.y>=c.bounds.minY-1e-5,b.min.y);assert.ok(b.max.y<=c.bounds.maxY+1e-5,b.max.y)
  }
 }finally{release(i)}}
 assert.equal(inspect(createBack({...base,bounds:{minX:0,maxX:0,minY:1,maxY:1}})).draws,0)
})
test('seeded route playback, control motion, static mode and host-owned cleanup',()=>{
 const a=createBack(base),b=createBack(base),c=createBack({...base,seed:677})
 try{
  const sig=i=>Array.from(get(i,'editable-terrain').instanceColor.array)
  const state=i=>[...get(i,'test-avatar').position.toArray(),get(i,'analog-stick').rotation.y,get(i,'asset-preview').rotation.y]
  assert.deepEqual(sig(a),sig(b));assert.notDeepEqual(sig(a),sig(c))
  a.update({time:1,delta:.1,motion:true});b.update({time:1,delta:.01,motion:true});assert.deepEqual(state(a),state(b))
  a.update({time:5,delta:.2,motion:true});assert.notDeepEqual(state(a),state(b))
  a.update({time:1,delta:0,motion:false});const rest=state(a)
  a.update({time:99,delta:0,motion:false});assert.deepEqual(state(a),rest)
  a.update({time:NaN,delta:0,motion:false});assert.deepEqual(state(a),rest)
  const s=inspect(a);let disposed=0;for(const o of [...s.geos,...s.mats])o.addEventListener('dispose',()=>disposed++)
  release(a);assert.equal(disposed,s.geos.size+s.mats.size)
 }finally{release(b);release(c)}
})
