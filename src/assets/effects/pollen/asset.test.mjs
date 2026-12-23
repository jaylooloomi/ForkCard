import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=(extra={})=>asset.create({mode:'front',width:10,height:6.25,seed:8926,mobile:true,bounds:front,...extra})
const frame=(time,motion=true)=>({time,delta:.016,motion})
const release=a=>a.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()})
const read=a=>Array.from(a.group.children[0].instanceMatrix.array)
test('pollen uses original ridged spherical grain shader, single instanced draw and bounded opacity',()=>{
  const mobile=make(), desktop=make({mobile:false})
  try{for(const [a,count] of [[mobile,24],[desktop,40]]){
    assert.equal(a.group.children.length,1)
    const m=a.group.children[0]
    assert.ok(m.isInstancedMesh&&m.material.isShaderMaterial)
    assert.equal(m.count,count)
    assert.equal(m.geometry.getAttribute('position').count,4);assert.equal(m.geometry.index.count,6)
    assert.equal(m.material.blending,THREE.NormalBlending)
    assert.ok(m.material.transparent&&m.material.depthTest&&!m.material.depthWrite)
    assert.match(m.material.fragmentShader,/ridge/)
    assert.match(m.material.fragmentShader,/grooves/)
    assert.match(m.material.fragmentShader,/0\.,\.72/)
    for(const key of ['grainSeed','grainDepth','grainFade']){
      const attr=m.geometry.getAttribute(key)
      assert.equal(attr.count,count)
      assert.ok(attr.array.every(x=>Number.isFinite(x)&&x>=0&&x<=1))
    }
  }}finally{release(mobile);release(desktop)}
})
test('full quad remains inside reserved strip, including rotated corners for both faces and devices',()=>{
  const cases=[{mode:'front',mobile:true,bounds:front},{mode:'front',mobile:false,bounds:front},
    {mode:'back',mobile:true,bounds:back},{mode:'back',mobile:false,bounds:back},
    {mode:'front',mobile:true,bounds:{minX:0,maxX:.08,minY:0,maxY:.10}}]
  const mat=new THREE.Matrix4(),point=new THREE.Vector3()
  for(const spec of cases){
    const a=make(spec),m=a.group.children[0],b=spec.bounds
    try{for(let j=0;j<240;j++){
      a.update(frame(-55+j*.375))
      for(let i=0;i<m.count;i++){
        m.getMatrixAt(i,mat)
        for(const x of [-1,1])for(const y of [-1,1]){
          point.set(x,y,0).applyMatrix4(mat)
          assert.ok(point.x>=b.minX-1e-5&&point.x<=b.maxX+1e-5)
          assert.ok(point.y>=b.minY-1e-5&&point.y<=b.maxY+1e-5)
        }
      }
    }}finally{release(a)}
  }
})
test('gentle seeded continuous drift and reduced motion',()=>{
  const a=make(),b=make(),c=make({seed:1}),m=a.group.children[0]
  try{
    for(const i of [a,b,c])i.update(frame(4))
    assert.deepEqual(read(a),read(b));assert.notDeepEqual(read(a),read(c))
    const old=read(a)
    a.update(frame(4.1))
    const next=read(a)
    assert.notDeepEqual(next,old)
    assert.ok(next.every((x,i)=>Number.isFinite(x)&&Math.abs(x-old[i])<.015))
    a.update(frame(90,false));assert.deepEqual(read(a),next)
    a.update(frame(NaN));assert.deepEqual(read(a),next)
    assert.ok(m.geometry.getAttribute('grainFade').array.every(x=>x>=.55&&x<=1))
  }finally{release(a);release(b);release(c)}
})
test('no objects on invalid bounds; host can discard all three owned resources',()=>{
  assert.equal(make({bounds:{minX:2,maxX:2,minY:0,maxY:1}}).group.children.length,0)
  assert.equal(make({bounds:{minX:0,maxX:Infinity,minY:0,maxY:1}}).group.children.length,0)
  const a=make(),m=a.group.children[0];let disposed=0
  for(const obj of [m,m.geometry,m.material])obj.addEventListener('dispose',()=>disposed++)
  release(a);assert.equal(disposed,3)
})
