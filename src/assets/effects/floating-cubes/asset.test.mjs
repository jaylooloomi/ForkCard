import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=o=>asset.create({mode:'front',width:10,height:6.25,mobile:true,seed:25371,bounds:front,...o})
const frame=(time,motion=true)=>({time,delta:.1,motion})
const mesh=a=>a.group.children[0]
const release=a=>a.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()})
const state=a=>Array.from(mesh(a).instanceMatrix.array)
test('closed bevelled solid cube with physical faces, outward winding and restrained material',()=>{
 const a=make({}), m=mesh(a)
 try{
  assert.equal(m.count,8); assert.ok(m.isInstancedMesh&&m.material.transparent)
  assert.equal(m.material.blending,THREE.NormalBlending);assert.equal(m.material.depthWrite,false)
  assert.equal(m.geometry.getAttribute('position').count,132)
  const p=m.geometry.getAttribute('position'), n=m.geometry.getAttribute('normal')
  const v=new THREE.Vector3(),nn=new THREE.Vector3(),edges=new Map()
  const key=v=>[v.x,v.y,v.z].map(x=>x.toFixed(5)).join(',')
  let bevel=0
  for(let i=0;i<p.count;i+=3){
   v.fromBufferAttribute(p,i);nn.fromBufferAttribute(n,i)
   assert.ok(v.dot(nn)>.45)
   if(Math.abs(nn.x)>.1&&Math.abs(nn.y)>.1)bevel++
   const points=[0,1,2].map(j=>key(new THREE.Vector3().fromBufferAttribute(p,i+j)))
   for(let j=0;j<3;j++){const e=[points[j],points[(j+1)%3]].sort().join('|');edges.set(e,(edges.get(e)||0)+1)}
  }
  assert.ok(bevel>0);assert.ok([...edges.values()].every(v=>v===2))
  assert.equal(m.geometry.getAttribute('aTint').count,8)
  assert.match(m.material.fragmentShader,/clamp\(alpha,\.0,\.92\)/)
  const d=make({mobile:false});assert.equal(mesh(d).count,14);release(d)
 }finally{release(a)}
})
test('all transformed geometry vertices remain inside the reserved region',()=>{
 const cases=[{bounds:front},{bounds:front,mobile:false},{mode:'back',bounds:back},
  {mode:'back',bounds:back,mobile:false},{bounds:{minX:0,maxX:.071,minY:.12,maxY:.198}}]
 const matrix=new THREE.Matrix4(),v=new THREE.Vector3()
 for(const c of cases){
  const a=make(c),m=mesh(a),p=m.geometry.getAttribute('position'),b=c.bounds
  try{for(let k=0;k<288;k++){
   a.update(frame(-24+k*.577))
   for(let i=0;i<m.count;i++){
    m.getMatrixAt(i,matrix)
    for(let j=0;j<p.count;j++){v.fromBufferAttribute(p,j).applyMatrix4(matrix);assert.ok(v.x>=b.minX-1e-5&&v.x<=b.maxX+1e-5&&v.y>=b.minY-1e-5&&v.y<=b.maxY+1e-5)}
   }
  }}finally{release(a)}
 }
})
test('independent smooth rotation, gentle bob and deterministic reduced motion',()=>{
 const a=make({}),b=make({}),c=make({seed:89}),d=make({mode:'back'})
 try{
  for(const x of [a,b,c,d])x.update(frame(13.8))
  assert.deepEqual(state(a),state(b));assert.notDeepEqual(state(a),state(c));assert.notDeepEqual(state(a),state(d))
  const snapshot=state(a);a.update(frame(100,false));assert.deepEqual(state(a),snapshot)
  a.update(frame(Infinity));assert.deepEqual(state(a),snapshot)
  a.update(frame(13.85));const next=state(a)
  assert.notDeepEqual(next,snapshot); assert.ok(next.every((v,i)=>Math.abs(v-snapshot[i])<.008))
  assert.notDeepEqual(next.slice(0,16),next.slice(16,32))
 }finally{for(const x of [a,b,c,d])release(x)}
})
test('invalid bounds empty; host owns and releases reachable resources once',()=>{
 for(const bounds of [{minX:1,maxX:1,minY:0,maxY:1},{minX:NaN,maxX:1,minY:0,maxY:1}])assert.equal(make({bounds}).group.children.length,0)
 const a=make({}),m=mesh(a);let disposed=0
 for(const r of [m,m.geometry,m.material])r.addEventListener('dispose',()=>disposed++)
 release(a);assert.equal(disposed,3)
})
