import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=o=>asset.create({mode:'front',width:10,height:6.25,mobile:true,seed:30189,bounds:front,...o})
const frame=(time,motion=true)=>({time,delta:.1,motion})
const mesh=a=>a.group.children[0]
const release=a=>a.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();o.material?.dispose()})
const state=a=>[Array.from(mesh(a).instanceMatrix.array),Array.from(mesh(a).geometry.getAttribute('aOpacity').array),Array.from(mesh(a).geometry.getAttribute('aTint').array)]

test('square six-pixel clusters, restrained emissive look and mobile budget',()=>{
  for(const mobile of [true,false]){
    const a=make({mobile}),m=mesh(a)
    try {
      assert.equal(a.group.children.length,1)
      assert.ok(m.isInstancedMesh&&m.material.isShaderMaterial)
      assert.equal(m.count,mobile?48:78)
      assert.equal(m.geometry.index.count,6)
      assert.equal(m.geometry.getAttribute('aTint').count,m.count)
      assert.equal(m.material.blending,THREE.NormalBlending)
      assert.equal(m.material.depthWrite,false)
      assert.equal(m.material.forceSinglePass,true)
      assert.match(m.material.fragmentShader,/min\(vUv,1.0-vUv\)/)
      assert.match(m.material.fragmentShader,/clamp\(vOpacity\*feather,0.0,.46\)/)
      assert.ok(state(a)[1].every(x=>x>=0&&x<=.46))
    }finally{release(a)}
  }
})
test('1,800 frame/layout samples: every actual rotated vertex stays safe',()=>{
  const cases=[{bounds:front},{bounds:front,mobile:false},{mode:'back',bounds:back},
    {mode:'back',bounds:back,mobile:false},{bounds:{minX:.02,maxX:.081,minY:-.04,maxY:.024}}]
  const matrix=new THREE.Matrix4(),p=new THREE.Vector3()
  for(const c of cases){
    const a=make(c),m=mesh(a),b=c.bounds,pos=m.geometry.getAttribute('position')
    try{
      for(let k=0;k<360;k++){
        a.update(frame(-24+k*.317))
        for(let i=0;i<m.count;i++){
          m.getMatrixAt(i,matrix)
          for(let j=0;j<pos.count;j++){
            p.fromBufferAttribute(pos,j).applyMatrix4(matrix)
            assert.ok(p.x>=b.minX-1e-6&&p.x<=b.maxX+1e-6)
            assert.ok(p.y>=b.minY-1e-6&&p.y<=b.maxY+1e-6)
            assert.ok(Number.isFinite(p.z))
          }
        }
      }
    }finally{release(a)}
  }
})
test('cluster actively reassembles and expands with gentle motion and opacity',()=>{
  const a=make({}),m=mesh(a)
  const matrix=new THREE.Matrix4(),v=new THREE.Vector3(),centers=[]
  let old,pulseStep=0,maxMove=0,minSpread=Infinity,maxSpread=0
  try{
    for(let k=0;k<1000;k++){
      a.update(frame(k*.04))
      for(let i=0;i<6;i++){m.getMatrixAt(i,matrix);centers[i]=new THREE.Vector3().setFromMatrixPosition(matrix)}
      const spread=Math.max(...centers.flatMap(x=>centers.map(y=>x.distanceTo(y))))
      minSpread=Math.min(minSpread,spread);maxSpread=Math.max(maxSpread,spread)
      const s=state(a)
      if(old){
        pulseStep=Math.max(pulseStep,...s[1].map((x,i)=>Math.abs(x-old[1][i])))
        for(let i=0;i<m.count;i++){
          v.set(s[0][i*16+12],s[0][i*16+13],s[0][i*16+14])
          maxMove=Math.max(maxMove,v.distanceTo(new THREE.Vector3(old[0][i*16+12],old[0][i*16+13],old[0][i*16+14])))
        }
      }
      old=s
    }
    assert.ok(maxSpread>minSpread*1.5)
    assert.ok(maxMove<.036)
    assert.ok(pulseStep<.008)
  }finally{release(a)}
})
test('seed, face variation, reduced motion, invalid time',()=>{
  const a=make({}),b=make({}),c=make({seed:1}),d=make({mode:'back'})
  try{
    for(const x of[a,b,c,d])x.update(frame(13.8))
    assert.deepEqual(state(a),state(b));assert.notDeepEqual(state(a),state(c));assert.notDeepEqual(state(a),state(d))
    const old=state(a)
    a.update(frame(500,false));assert.deepEqual(state(a),old)
    a.update(frame(Infinity));assert.deepEqual(state(a),old)
    a.update(frame(500));assert.notDeepEqual(state(a),old)
  }finally{for(const x of[a,b,c,d])release(x)}
})
test('invalid bounds empty; host disposes all reachable resources',()=>{
  for(const bounds of [{minX:1,maxX:1,minY:0,maxY:1},{minX:NaN,maxX:1,minY:0,maxY:1}])
    assert.equal(make({bounds}).group.children.length,0)
  const a=make({}),m=mesh(a);let disposed=0
  for(const r of [m,m.geometry,m.material])r.addEventListener('dispose',()=>disposed++)
  release(a);assert.equal(disposed,3)
})
