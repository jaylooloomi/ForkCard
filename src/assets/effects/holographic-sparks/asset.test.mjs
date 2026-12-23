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
const state=a=>[Array.from(mesh(a).instanceMatrix.array),Array.from(mesh(a).geometry.getAttribute('aPhase').array)]
test('real fractured three-facet triangle film, normal blending, mobile budget',()=>{
  for(const mobile of [true,false]){
    const a=make({mobile}),m=mesh(a)
    try {
      assert.equal(a.group.children.length,1)
      assert.ok(m.isInstancedMesh&&m.material.isShaderMaterial&&m.material.transparent)
      assert.equal(m.count,mobile?12:20)
      assert.ok(m.material.forceSinglePass)
      assert.equal(m.material.depthWrite,false)
      assert.equal(m.material.depthTest,true)
      assert.equal(m.material.blending,THREE.NormalBlending)
      assert.equal(m.geometry.getAttribute('position').count,9)
      assert.equal(m.geometry.getAttribute('aBarycentric').count,9)
      const v=m.geometry.getAttribute('normal')
      assert.ok(Math.abs(v.getX(0)-v.getX(3))>.01)
      assert.match(m.material.fragmentShader,/clamp\(\.095 \+ \.12\*facing \+ \.11\*panel \+ \.14\*edge,0\.0,\.465\)/)
    }finally{release(a)}
  }
})
test('all actual vertices remain safely inside reserved effect region',()=>{
  const cases=[{bounds:front},{bounds:front,mobile:false},{mode:'back',bounds:back},
    {mode:'back',bounds:back,mobile:false},{bounds:{minX:0,maxX:.071,minY:.12,maxY:.198}}]
  const matrix=new THREE.Matrix4(),v=new THREE.Vector3()
  for(const c of cases){
    const a=make(c),m=mesh(a),positions=m.geometry.getAttribute('position'),b=c.bounds
    try{
      for(let k=0;k<288;k++){
        a.update(frame(-24+k*.577))
        for(let i=0;i<m.count;i++){
          m.getMatrixAt(i,matrix)
          for(let j=0;j<positions.count;j++){
            v.fromBufferAttribute(positions,j).applyMatrix4(matrix)
            assert.ok(v.x>=b.minX-1e-5&&v.x<=b.maxX+1e-5&&v.y>=b.minY-1e-5&&v.y<=b.maxY+1e-5)
          }
        }
      }
    }finally{release(a)}
  }
})
test('slow continuous film phase and smooth orientation',()=>{
  const a=make({}),m=mesh(a),attr=m.geometry.getAttribute('aPhase')
  let prev=null,maxStep=0
  const traces=Array.from({length:attr.count},()=>[])
  try{
    for(let j=0;j<800;j++){
      a.update(frame(j*.05))
      const x=Array.from(attr.array)
      assert.ok(x.every(v=>v>=0&&v<=1&&Number.isFinite(v)))
      if(prev)x.forEach((v,i)=>{maxStep=Math.max(maxStep,Math.abs(v-prev[i]))})
      x.forEach((v,i)=>traces[i].push(v));prev=x
    }
    assert.ok(maxStep<.017)
    assert.ok(traces.every(h=>Math.max(...h)-Math.min(...h)>.98))
    assert.notDeepEqual(traces[0],traces[1])
  }finally{release(a)}
})
test('seed, front/back variation, reduced-motion freeze and invalid time',()=>{
  const a=make({}),b=make({}),c=make({seed:89}),d=make({mode:'back'})
  try{
    for(const x of [a,b,c,d])x.update(frame(13.8))
    assert.deepEqual(state(a),state(b));assert.notDeepEqual(state(a),state(c));assert.notDeepEqual(state(a),state(d))
    const snapshot=state(a);a.update(frame(100,false));assert.deepEqual(state(a),snapshot)
    a.update(frame(Infinity));assert.deepEqual(state(a),snapshot)
    a.update(frame(100));assert.notDeepEqual(state(a),snapshot)
  }finally{for(const x of [a,b,c,d])release(x)}
})
test('invalid bounds empty; host disposes instance, geometry and material',()=>{
  for(const bounds of [{minX:1,maxX:1,minY:0,maxY:1},{minX:NaN,maxX:1,minY:0,maxY:1}])
    assert.equal(make({bounds}).group.children.length,0)
  const a=make({}),m=mesh(a);let disposed=0
  for(const r of [m,m.geometry,m.material])r.addEventListener('dispose',()=>disposed++)
  release(a);assert.equal(disposed,3)
})
