import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=overrides=>asset.create({mode:'front',width:10,height:6.25,seed:2771,mobile:true,bounds:front,...overrides})
const frame=(time,motion=true)=>({time,delta:.08,motion})
const release=instance=>instance.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()})
test('meteor shower is a single instanced draw and within mobile/desktop budget',()=>{
  const a=make({}),b=make({mobile:false})
  try{for(const [instance,count] of [[a,10],[b,16]]){
    assert.equal(instance.group.children.length,1)
    const m=instance.group.children[0]
    assert.ok(m.isInstancedMesh&&m.material.isShaderMaterial&&m.material.transparent)
    assert.equal(m.material.depthWrite,false);assert.equal(m.material.depthTest,true)
    assert.equal(m.count,count);assert.equal(m.geometry.getAttribute('position').count,4)
    assert.equal(m.geometry.index.count,6)
    for(const attr of ['aLight','aTint']){
      const v=m.geometry.getAttribute(attr);assert.equal(v.count,count)
      assert.ok(v.array.every(x=>Number.isFinite(x)&&x>=0&&x<=1))
    }
  }}finally{release(a);release(b)}
})
test('every rotating streak corner stays in its safe strip throughout cycles',()=>{
  const cases=[{mode:'front',mobile:true,bounds:front},{mode:'front',mobile:false,bounds:front},
    {mode:'back',mobile:true,bounds:back},{mode:'back',mobile:false,bounds:back},
    {mode:'front',mobile:true,bounds:{minX:-.03,maxX:.039,minY:0,maxY:.081}}]
  const matrix=new THREE.Matrix4(),point=new THREE.Vector3()
  for(const spec of cases){
    const a=make(spec),m=a.group.children[0],b=spec.bounds
    try{for(let k=0;k<288;k++){
      a.update(frame(-70+k*.53))
      for(let j=0;j<m.count;j++){
        m.getMatrixAt(j,matrix)
        for(const x of [-1,1])for(const y of [-1,1]){
          point.set(x,y,0).applyMatrix4(matrix)
          assert.ok(point.x>=b.minX-1e-5&&point.x<=b.maxX+1e-5)
          assert.ok(point.y>=b.minY-1e-5&&point.y<=b.maxY+1e-5)
          assert.ok(point.z>=.71&&point.z<=.91)
        }
      }
      assert.ok(m.geometry.getAttribute('aLight').array.every(x=>Number.isFinite(x)&&x>=0&&x<=.95))
    }}finally{release(a)}
  }
})
test('lit meteors travel diagonally toward lower left, then fade before respawn',()=>{
  const a=make({}),m=a.group.children[0],matrix=new THREE.Matrix4()
  const prev=Array.from({length:m.count},()=>null),history=Array.from({length:m.count},()=>[])
  let moving=0, mixed=0
  try{
    for(let k=0;k<600;k++){
      a.update(frame(k*.035))
      const light=m.geometry.getAttribute('aLight').array
      if(light.some(x=>x>.4)&&light.some(x=>x<.001))mixed++
      for(let j=0;j<m.count;j++){
        m.getMatrixAt(j,matrix)
        const e=matrix.elements,current=[e[12],e[13],light[j]]
        assert.ok(e[0]<0&&e[1]<0,'head must point toward lower left')
        if(prev[j]&&prev[j][2]>.05&&light[j]>.05){
          assert.ok(current[0]<prev[j][0]&&current[1]<prev[j][1]);moving++
        }
        prev[j]=current;history[j].push(light[j])
      }
    }
    assert.ok(mixed>200&&moving>300)
    for(const h of history){
      assert.ok(Math.max(...h)>.5);assert.ok(Math.min(...h)<.001)
      assert.ok(h.every((v,i)=>i===0||Math.abs(v-h[i-1])<.5),'no strobe-like discontinuity')
    }
    assert.notDeepEqual(history[0],history[1])
  }finally{release(a)}
})
test('seed and face are deterministic; reduced-motion and nonfinite time freeze',()=>{
  const a=make({}),b=make({}),c=make({seed:14}),d=make({mode:'back'})
  const read=i=>Array.from(i.group.children[0].instanceMatrix.array)
  const light=i=>Array.from(i.group.children[0].geometry.getAttribute('aLight').array)
  try{
    for(const i of [a,b,c,d])i.update(frame(7.1))
    assert.deepEqual(read(a),read(b));assert.deepEqual(light(a),light(b))
    assert.notDeepEqual(read(a),read(c));assert.notDeepEqual(read(a),read(d))
    const pose=read(a),brightness=light(a)
    a.update(frame(55,false));assert.deepEqual(read(a),pose);assert.deepEqual(light(a),brightness)
    a.update(frame(NaN));assert.deepEqual(read(a),pose)
    a.update(frame(55));assert.notDeepEqual(read(a),pose)
  }finally{for(const i of [a,b,c,d])release(i)}
})
test('invalid safe bounds are inert; host disposal releases each reachable resource',()=>{
  assert.equal(make({bounds:{minX:0,maxX:0,minY:0,maxY:1}}).group.children.length,0)
  assert.equal(make({bounds:{minX:NaN,maxX:1,minY:0,maxY:1}}).group.children.length,0)
  const a=make({}),m=a.group.children[0];let disposed=0
  for(const r of [m,m.geometry,m.material])r.addEventListener('dispose',()=>disposed++)
  release(a);assert.equal(disposed,3)
})

