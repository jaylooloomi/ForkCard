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
function inspect(i){
 const geos=new Set(), mats=new Set();let draws=0,triangles=0
 i.group.traverse(o=>{
  if(o.geometry)geos.add(o.geometry)
  if(o.material)for(const m of [].concat(o.material))mats.add(m)
  if(o.isMesh||o.isLine)draws++
  if(o.isMesh)triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)
 })
 return{geos,mats,draws,triangles}
}
function release(i){const s=inspect(i);for(const g of s.geos)g.dispose();for(const m of s.mats)m.dispose();i.dispose?.()}
const pose=i=>['sailing:boat'].map(n=>{
 const o=i.group.getObjectByName(n);assert.ok(o,n);return [...o.rotation.toArray().slice(0,3),...o.position.toArray()]})
test('sailing: true geometry, 5 safe layouts, budget and animated motion',()=>{
 assert.equal(asset.id,'sailing');assert.equal(asset.kind,'theme')
 for(const ctx of layouts){const i=createBack(ctx)
  try{const s=inspect(i);assert.ok(s.draws<=75,s.draws);if(ctx.mobile)assert.ok(s.triangles<=25000,s.triangles)
   let prev=pose(i),changed=false
   for(let n=0;n<240;n++){
    i.update({time:n*.087-5,delta:.087,motion:true})
    const bbox=new THREE.Box3().setFromObject(i.group,true),b=ctx.bounds
    assert.ok(bbox.min.x>=b.minX-1e-5&&bbox.max.x<=b.maxX+1e-5&&bbox.min.y>=b.minY-1e-5&&bbox.max.y<=b.maxY+1e-5,JSON.stringify({bbox,b}))
    const p=pose(i);assert.ok(p.flat().every(Number.isFinite));if(JSON.stringify(p)!==JSON.stringify(prev))changed=true
   }
   assert.ok(changed)
   console.log(ctx.mode,ctx.mobile?'mobile':'desktop','draws',s.draws,'triangles',s.triangles)
  }finally{release(i)}
 }
 assert.equal(inspect(createBack({...base,bounds:{minX:1,maxX:1,minY:1,maxY:1}})).draws,0)
})
test('sailing: seeded poses, reduced motion, nonfinite timers and disposal',()=>{
 const a=createBack(base),b=createBack(base),c=createBack({...base,seed:921})
 try{
  a.update({time:3.2,delta:.02,motion:true});b.update({time:3.2,delta:99,motion:true});c.update({time:3.2,delta:.02,motion:true})
  assert.deepEqual(pose(a),pose(b));assert.notDeepEqual(pose(a),pose(c))
  a.update({time:18,delta:1,motion:false});const still=pose(a)
  a.update({time:27,delta:2,motion:false});assert.deepEqual(pose(a),still)
  a.update({time:NaN,delta:NaN,motion:true});assert.deepEqual(pose(a),still)
  const s=inspect(a);let disposed=0
  for(const g of s.geos)g.addEventListener('dispose',()=>disposed++)
  for(const m of s.mats)m.addEventListener('dispose',()=>disposed++)
  release(a);assert.equal(disposed,s.geos.size+s.mats.size)
 }finally{release(b);release(c)}
})
test('sailing: modeled hull normals and fixed sail corners with deforming actual cloth',()=>{
 const i=createBack(base)
 try{
  const h=i.group.getObjectByName('sailing:hull').geometry
  const s=i.group.getObjectByName('sailing:main-sail').geometry
  const j=i.group.getObjectByName('sailing:jib').geometry
  assert.ok(h.attributes.position.count>200)
  const hNormals=h.attributes.normal.array
  // First longitudinal mid-station's positive-Z section points outward.
  const station=12*13
  assert.ok(hNormals[station*3+2]>.4)
  function read(g){return Array.from(g.attributes.position.array)}
  i.update({time:0,delta:0,motion:true});const a=read(s),b=read(j)
  i.update({time:2.3,delta:.016,motion:true});const c=read(s),d=read(j)
  assert.notDeepEqual(a,c);assert.notDeepEqual(b,d)
  for(const k of [0,14,119]){
    assert.deepEqual(a.slice(k*3,k*3+3),c.slice(k*3,k*3+3))
    assert.deepEqual(b.slice(k*3,k*3+3),d.slice(k*3,k*3+3))
  }
  assert.ok(s.attributes.normal.array.every(Number.isFinite))
  assert.ok(j.attributes.normal.array.every(Number.isFinite))
 }finally{release(i)}
})
