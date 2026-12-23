import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65},back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=(extra={})=>asset.create({mode:'front',width:10,height:6.25,seed:38,mobile:true,bounds:front,...extra})
const frame=(time,motion=true)=>({time,delta:.016,motion})
const release=a=>{const disposed=new Set();for(const m of a.group.children){for(const r of [m,m.geometry,m.material,m.material.map,m.material.emissiveMap])if(r&&!disposed.has(r)){r.dispose();disposed.add(r)}}}
test('actual curved paper geometry and wicker frame with steady warm lighting; mobile draw budget',()=>{
 const a=make(),d=make({mobile:false})
 try{
  const [m,r]=a.group.children;assert.equal(a.group.children.length,2)
  assert.equal(m.count,4);assert.equal(r.count,4);assert.equal(d.group.children[0].count,7)
  const p=m.geometry.attributes.position;assert.ok(p.count>100);assert.ok(r.geometry.attributes.position.count>100)
  assert.ok(m.geometry.boundingSphere.radius>.9)
  assert.ok(m.material.isMeshPhysicalMaterial&&m.material.transparent&&m.material.depthWrite===false)
  assert.ok(m.material.emissiveIntensity>0&&m.material.emissiveIntensity<.5)
  assert.equal(m.material.map,m.material.emissiveMap)
  assert.equal(m.material.map.image.width,64);assert.equal(d.group.children[0].material.map.image.width,96)
  assert.ok(new Set(m.material.map.image.data).size>30)
  const tri=a.group.children.reduce((n,x)=>n+x.geometry.index.count/3*x.count,0)
  assert.ok(tri<9000,`mobile triangle count ${tri}`)
 }finally{release(a);release(d)}
})
test('all actual rib and shell vertices in bounds across 1,080 layout/time samples',()=>{
 const specs=[{}, {mode:'back',bounds:back},{mobile:false},{mobile:false,mode:'back',bounds:back},
 {width:6.25,height:10,bounds:{minX:2.08,maxX:2.84,minY:-3.4,maxY:2.1}},{bounds:{minX:0,maxX:.061,minY:0,maxY:.07}}]
 const mat=new THREE.Matrix4(),v=new THREE.Vector3()
 for(const spec of specs){const a=make(spec),b=spec.bounds??front;try{for(let i=0;i<180;i++){
   a.update(frame(-10+i*.37))
   const [m,r]=a.group.children;assert.deepEqual(m.instanceMatrix.array,r.instanceMatrix.array)
   for(const x of a.group.children){const p=x.geometry.attributes.position;for(let k=0;k<x.count;k++){
     x.getMatrixAt(k,mat);for(let j=0;j<p.count;j++){v.fromBufferAttribute(p,j).applyMatrix4(mat)
       if(!(v.x>=b.minX-1e-5&&v.x<=b.maxX+1e-5&&v.y>=b.minY-1e-5&&v.y<=b.maxY+1e-5&&Number.isFinite(v.z)))assert.fail('vertex outside safe bounds')
     }
    }}
 }}finally{release(a)}}
})
test('seed/face determinism, upward rise, paired motion, low-motion freeze and constant light',()=>{
 const a=make(),b=make(),c=make({seed:1}),d=make({mode:'back'})
 try{
  for(const x of [a,b,c,d])x.update(frame(.5))
  const arr=x=>Array.from(x.group.children[0].instanceMatrix.array)
  assert.deepEqual(arr(a),arr(b));assert.notDeepEqual(arr(a),arr(c));assert.notDeepEqual(arr(a),arr(d))
  assert.deepEqual(a.group.children[0].material.map.image.data,b.group.children[0].material.map.image.data)
  const old=arr(a),emissive=a.group.children[0].material.emissiveIntensity
  a.update(frame(.9));assert.ok(arr(a)[13]>old[13])
  const next=arr(a);a.update(frame(99,false));a.update(frame(Infinity));assert.deepEqual(arr(a),next)
  assert.equal(a.group.children[0].material.emissiveIntensity,emissive)
 }finally{for(const x of [a,b,c,d])release(x)}
})
test('invalid layout and once-only reachable resource disposal',()=>{
 assert.equal(make({bounds:{minX:0,maxX:NaN,minY:0,maxY:1}}).group.children.length,0)
 const a=make(),[m,r]=a.group.children;let n=0
 for(const x of [m,r,m.geometry,r.geometry,m.material,r.material,m.material.map])x.addEventListener('dispose',()=>n++)
 release(a);assert.equal(n,7)
})
