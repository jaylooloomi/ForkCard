import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const layouts=[
 {minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65},
 {minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75},
 {minX:-2.75,maxX:-.8,minY:-3.4,maxY:-2.05},
 {minX:-.5,maxX:.72,minY:-2.2,maxY:2.3},
 {minX:-1.7,maxX:1.5,minY:-2.1,maxY:-.8}
]
const make=(options={})=>asset.create({mode:'front',width:10,height:6.25,seed:199,mobile:true,bounds:layouts[0],...options})
const frame=(time,motion=true)=>({time,delta:.16,motion})
const mesh=i=>i.group.children[0]
const un=i=>mesh(i).material.uniforms
const state=i=>[...un(i).uDiscs.value,...un(i).uLens.value].map(x=>x.toArray())
const dispose=i=>i.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
test('one physical-aspect shader plane with a bounded optical aperture count and normal alpha',()=>{
 const a=make(), b=make({mobile:false})
 try{
  for(const [i,n] of [[a,10],[b,16]]){
   const m=mesh(i)
   assert.equal(i.group.children.length,1)
   assert.ok(m.isMesh&&m.material.isShaderMaterial)
   assert.equal(m.geometry.index.count,6)
   assert.equal(m.material.defines.DISC_COUNT,n)
   assert.equal(un(i).uDiscs.value.length,n)
   assert.equal(un(i).uTints.value.length,n)
   assert.equal(un(i).uLens.value.length,n)
   const s=un(i).uScale.value
   assert.ok(s.x>=1&&s.y>=1&&Math.abs(Math.min(s.x,s.y)-1)<1e-10)
   for(const x of un(i).uLens.value)assert.ok(x.x>=6&&x.x<=8&&Number.isInteger(x.x))
   assert.equal(m.material.transparent,true)
   assert.equal(m.material.depthWrite,false)
   assert.equal(m.material.blending,THREE.NormalBlending)
   assert.match(m.material.fragmentShader,/min\(coverage,\.38\)/)
   assert.match(m.material.fragmentShader,/rounded iris/)
   assert.match(m.material.fragmentShader,/float rim=/)
   assert.match(m.material.fragmentShader,/smoothstep\(1\.-blur,1\.,aperture\)/)
  }
 }finally{dispose(a);dispose(b)}
})
test('all actual plane vertices and complete changing aperture discs stay inside five safe rectangles on both device classes for 180 time samples',()=>{
 for(const bounds of layouts)for(const mobile of [true,false]){
  const i=make({bounds,mobile,mode:bounds===layouts[1]?'back':'front'})
  try{
   const m=mesh(i), v=m.geometry.attributes.position
   const s=un(i).uScale.value
   for(let k=0;k<180;k++){
    i.update(frame(k*.61-10))
    m.updateMatrix()
    for(let j=0;j<v.count;j++){
     const p=new THREE.Vector3().fromBufferAttribute(v,j).applyMatrix4(m.matrix)
     assert.ok(p.x>=bounds.minX-1e-6&&p.x<=bounds.maxX+1e-6)
     assert.ok(p.y>=bounds.minY-1e-6&&p.y<=bounds.maxY+1e-6)
    }
    for(const d of un(i).uDiscs.value){
     assert.ok(d.z>0&&d.w>0&&d.w<1)
     assert.ok(d.x-d.z>=0&&d.x+d.z<=s.x&&d.y-d.z>=0&&d.y+d.z<=s.y)
    }
   }
  }finally{dispose(i)}
 }
})
test('depth-dependent disc/iris variation, smooth seeded drift, gentle scale change, periodic and reduced motion',()=>{
 const a=make(),b=make(),c=make({seed:11}),d=make({mode:'back'})
 try{
  const initial=state(a)
  assert.ok(new Set(un(a).uDiscs.value.map(x=>x.z.toFixed(6))).size>4)
  assert.ok(new Set(un(a).uDiscs.value.map(x=>x.w.toFixed(6))).size>4)
  for(const i of [a,b,c,d])i.update(frame(26.75))
  assert.deepEqual(state(a),state(b))
  assert.notDeepEqual(state(a),state(c))
  assert.notDeepEqual(state(a),state(d))
  assert.notDeepEqual(initial,state(a))
  const first=state(a)
  b.update(frame(26.75+96*4))
  for(let j=0;j<first.length;j++)for(let k=0;k<first[j].length;k++)assert.ok(Math.abs(first[j][k]-state(b)[j][k])<1e-10)
  a.update(frame(95.999));b.update(frame(.001))
  for(let j=0;j<state(a).length;j++)for(let k=0;k<state(a)[j].length;k++)assert.ok(Math.abs(state(a)[j][k]-state(b)[j][k])<.001)
  const frozen=state(a)
  a.update(frame(34,false));assert.deepEqual(state(a),frozen)
  a.update(frame(Infinity));assert.deepEqual(state(a),frozen)
 }finally{for(const i of [a,b,c,d])dispose(i)}
})
test('empty invalid safe bounds and exact once-only host disposals',()=>{
 assert.equal(make({bounds:{minX:0,maxX:0,minY:0,maxY:1}}).group.children.length,0)
 assert.equal(make({bounds:{minX:NaN,maxX:1,minY:0,maxY:1}}).group.children.length,0)
 const a=make(), m=mesh(a);let count=0
 for(const r of [m.geometry,m.material])r.addEventListener('dispose',()=>count++)
 dispose(a);assert.equal(count,2);assert.equal(a.dispose,undefined)
})
