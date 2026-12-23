import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=o=>asset.create({mode:'front',width:10,height:6.25,seed:2829,mobile:true,bounds:front,...o})
const frame=(time,motion=true)=>({time,delta:.1,motion})
const release=a=>a.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()})
test('bounded two-triangle microfacets are one normal-blended procedural draw',()=>{
  for(const mobile of [true,false]){
    const a=make({mobile}),m=a.group.children[0]
    try{
      assert.equal(a.group.children.length,1)
      assert.ok(m.isInstancedMesh&&m.material.isShaderMaterial&&m.material.transparent)
      assert.equal(m.material.blending,THREE.NormalBlending)
      assert.equal(m.material.depthWrite,false);assert.equal(m.material.depthTest,true)
      assert.equal(m.count,mobile?36:58);assert.equal(m.geometry.index.count,6)
      assert.equal(m.geometry.getAttribute('position').count,4)
      assert.match(m.material.fragmentShader,/clamp\(body\+diffraction\+glow\+edge\*\.05\*reflectance,0\.0,\.46\)/)
      assert.ok(m.geometry.getAttribute('aTint').array.every(v=>v>=0&&v<=1))
    }finally{release(a)}
  }
})
test('every vertex stays in the reserved safe region throughout motion',()=>{
  const cases=[{bounds:front},{bounds:front,mobile:false},{mode:'back',bounds:back},{mode:'back',bounds:back,mobile:false},{bounds:{minX:0,maxX:.075,minY:0,maxY:.083}}]
  const p=new THREE.Vector3(),matrix=new THREE.Matrix4()
  for(const c of cases){
    const a=make(c),m=a.group.children[0],b=c.bounds
    try{for(let k=0;k<288;k++){
      a.update(frame(-29+k*.41))
      for(let i=0;i<m.count;i++){
        m.getMatrixAt(i,matrix)
        for(const x of [-1,1])for(const y of [-1,1]){
          p.set(x,y,0).applyMatrix4(matrix)
          assert.ok(p.x>=b.minX-1e-5&&p.x<=b.maxX+1e-5)
          assert.ok(p.y>=b.minY-1e-5&&p.y<=b.maxY+1e-5)
        }
      }
    }}finally{release(a)}
  }
})
test('smooth subdued independently phased reflections, not synchronized flashes',()=>{
  const a=make({}),attr=a.group.children[0].geometry.getAttribute('aReflectance')
  try{
    let prev=null,maxDiff=0
    const history=Array.from({length:attr.count},()=>[])
    for(let j=0;j<600;j++){
      a.update(frame(.05*j));const x=Array.from(attr.array)
      assert.ok(x.every(v=>Number.isFinite(v)&&v>=.099&&v<=1.001))
      if(prev)for(let i=0;i<x.length;i++)maxDiff=Math.max(maxDiff,Math.abs(x[i]-prev[i]))
      x.forEach((v,i)=>history[i].push(v));prev=x
    }
    assert.ok(maxDiff<.045)
    assert.ok(history.filter(h=>Math.max(...h)-Math.min(...h)>.08).length>=30)
    assert.notDeepEqual(history[0],history[1])
  }finally{release(a)}
})
test('determinism, seed/face variation, reduced motion freeze and nonfinite time',()=>{
  const a=make({}),b=make({}),c=make({seed:938}),d=make({mode:'back'})
  const data=x=>[Array.from(x.group.children[0].instanceMatrix.array),Array.from(x.group.children[0].geometry.getAttribute('aReflectance').array)]
  try{
    for(const x of [a,b,c,d])x.update(frame(13.8))
    assert.deepEqual(data(a),data(b));assert.notDeepEqual(data(a),data(c));assert.notDeepEqual(data(a),data(d))
    const snapshot=data(a);a.update(frame(100,false));assert.deepEqual(data(a),snapshot)
    a.update(frame(Infinity));assert.deepEqual(data(a),snapshot)
    a.update(frame(100));assert.notDeepEqual(data(a),snapshot)
  }finally{for(const x of [a,b,c,d])release(x)}
})
test('invalid bounds create no meshes; all reachable resources dispose once',()=>{
  for(const bounds of [{minX:1,maxX:1,minY:0,maxY:1},{minX:NaN,maxX:1,minY:0,maxY:1}])assert.equal(make({bounds}).group.children.length,0)
  const a=make({}),m=a.group.children[0];let disposed=0
  for(const r of [m,m.geometry,m.material])r.addEventListener('dispose',()=>disposed++)
  release(a);assert.equal(disposed,3)
})

