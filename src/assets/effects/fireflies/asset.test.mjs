import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=overrides=>asset.create({mode:'front',width:10,height:6.25,seed:2661,mobile:true,bounds:front,...overrides})
const frame=(time,motion=true)=>({time,delta:0.12,motion})
const release=instance=>instance.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()})
test('fireflies are an original shader swarm in one instanced draw',()=>{
  const a=make({}),b=make({mobile:false})
  try{for(const [i,count] of [[a,14],[b,22]]){
    assert.equal(i.group.children.length,1)
    const m=i.group.children[0]
    assert.ok(m.isInstancedMesh&&m.material.isShaderMaterial&&m.material.transparent)
    assert.equal(m.material.depthWrite,false);assert.equal(m.material.depthTest,true)
    assert.equal(m.count,count);assert.equal(m.geometry.getAttribute('position').count,4)
    assert.equal(m.geometry.index.count,6)
    for(const attr of ['aPulse','aTemperature','aFlutter']){
      const v=m.geometry.getAttribute(attr);assert.equal(v.count,count)
      assert.ok(v.array.every(x=>Number.isFinite(x)&&x>=0&&x<=1))
    }
  }}finally{release(a);release(b)}
})
test('all corners remain in text/QR safe strip in both faces and device modes',()=>{
  const cases=[{mode:'front',mobile:true,bounds:front},{mode:'front',mobile:false,bounds:front},
    {mode:'back',mobile:true,bounds:back},{mode:'back',mobile:false,bounds:back},
    {mode:'front',mobile:false,bounds:{minX:0,maxX:.071,minY:0,maxY:.088}}]
  const matrix=new THREE.Matrix4(),point=new THREE.Vector3()
  for(const spec of cases){
    const a=make(spec),m=a.group.children[0],b=spec.bounds
    try{for(let k=0;k<288;k++){
      a.update(frame(-30+k*.47))
      for(let j=0;j<m.count;j++){
        m.getMatrixAt(j,matrix)
        for(const x of [-1,1])for(const y of [-1,1]){
          point.set(x,y,0).applyMatrix4(matrix)
          assert.ok(point.x>=b.minX-1e-5&&point.x<=b.maxX+1e-5)
          assert.ok(point.y>=b.minY-1e-5&&point.y<=b.maxY+1e-5)
        }
      }
      assert.ok(m.geometry.getAttribute('aPulse').array.every(x=>Number.isFinite(x)&&x>=.054&&x<=1.001))
    }}finally{release(a)}
  }
})
test('pulses are staggered, smooth and independent, not a uniform flock flash',()=>{
  const a=make({}),m=a.group.children[0],attr=m.geometry.getAttribute('aPulse')
  try{
    const histories=Array.from({length:m.count},()=>[])
    let mixed=0
    for(let j=0;j<480;j++){
      a.update(frame(j*.05));const v=Array.from(attr.array)
      if(v.some(x=>x>.78)&&v.some(x=>x<.12))mixed++
      v.forEach((x,k)=>histories[k].push(x))
    }
    assert.ok(mixed>100)
    for(const h of histories){
      assert.ok(Math.max(...h)>.94);assert.ok(Math.min(...h)<.1)
      assert.ok(h.every((x,i)=>i===0||Math.abs(x-h[i-1])<.5))
    }
    assert.notDeepEqual(histories[0],histories[1])
  }finally{release(a)}
})
test('same seed and face are deterministic; motion-off and nonfinite times freeze',()=>{
  const a=make({}),b=make({}),c=make({seed:19}),d=make({mode:'back'})
  const read=i=>Array.from(i.group.children[0].instanceMatrix.array)
  const light=i=>Array.from(i.group.children[0].geometry.getAttribute('aPulse').array)
  try{
    for(const i of [a,b,c,d])i.update(frame(6.1))
    assert.deepEqual(read(a),read(b));assert.deepEqual(light(a),light(b))
    assert.notDeepEqual(read(a),read(c));assert.notDeepEqual(read(a),read(d))
    const pose=read(a),brightness=light(a)
    a.update(frame(70,false));assert.deepEqual(read(a),pose);assert.deepEqual(light(a),brightness)
    a.update(frame(Infinity));assert.deepEqual(read(a),pose)
    a.update(frame(70));assert.notDeepEqual(read(a),pose)
  }finally{for(const i of [a,b,c,d])release(i)}
})
test('invalid bounds produce no objects; resources can be disposed once',()=>{
  assert.equal(make({bounds:{minX:0,maxX:0,minY:0,maxY:1}}).group.children.length,0)
  assert.equal(make({bounds:{minX:NaN,maxX:1,minY:0,maxY:1}}).group.children.length,0)
  const a=make({}),m=a.group.children[0];let disposed=0
  for(const r of [m,m.geometry,m.material])r.addEventListener('dispose',()=>disposed++)
  release(a);assert.equal(disposed,3)
})
