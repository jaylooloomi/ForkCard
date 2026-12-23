import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const create=(o={})=>asset.create({mode:'front',width:10,height:6.25,mobile:true,seed:50971,bounds:front,...o})
const frame=(time,motion=true)=>({time,delta:.1,motion})
const mesh=a=>a.group.children[0]
const uniforms=a=>mesh(a).material.uniforms
const state=a=>[uniforms(a).uTime.value,uniforms(a).uSeed.value,uniforms(a).uColumns.value,uniforms(a).uRows.value,uniforms(a).uTeal.value.toArray(),uniforms(a).uLime.value.toArray()]
const release=a=>a.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})

test('genuine bounded single-draw shader uses original geometric glyphs, sparse columns and slow fade',()=>{
  for(const mobile of [true,false]){
    const a=create({mobile}),m=mesh(a)
    try{
      assert.equal(a.group.children.length,1)
      assert.ok(m.isMesh&&m.material.isShaderMaterial)
      assert.equal(m.geometry.index.count,6)
      assert.equal(m.material.depthWrite,false)
      assert.equal(m.material.depthTest,true)
      assert.equal(m.material.forceSinglePass,true)
      assert.equal(m.material.blending,THREE.NormalBlending)
      assert.match(m.material.fragmentShader,/arcMark/)
      assert.match(m.material.fragmentShader,/dotMark/)
      assert.match(m.material.fragmentShader,/rowCoord=vUv.y\*uRows\+uTime\*speed/)
      assert.match(m.material.fragmentShader,/0\.,\.50/)
      assert.match(m.material.fragmentShader,/tail=smoothstep/)
    }finally{release(a)}
  }
})

test('1,800 sampled layout/frame positions stay strictly inside supplied safe area',()=>{
  const cases=[{bounds:front},{bounds:front,mobile:false},{mode:'back',bounds:back},
    {bounds:{minX:.04,maxX:.12,minY:.15,maxY:.24}},
    {bounds:{minX:-4,maxX:4,minY:-.15,maxY:.15}}]
  const p=new THREE.Vector3()
  for(const c of cases){
    const a=create(c),m=mesh(a),b=c.bounds
    try{
      for(let k=0;k<360;k++){
        const t=-20+k*.233
        a.update(frame(t));assert.equal(uniforms(a).uTime.value,t)
        m.updateMatrixWorld(true)
        const pos=m.geometry.getAttribute('position')
        for(let j=0;j<pos.count;j++){
          p.fromBufferAttribute(pos,j).applyMatrix4(m.matrixWorld)
          assert.ok(p.x>=b.minX-1e-6&&p.x<=b.maxX+1e-6)
          assert.ok(p.y>=b.minY-1e-6&&p.y<=b.maxY+1e-6)
          assert.ok(Number.isFinite(p.z))
        }
      }
    }finally{release(a)}
  }
})

test('speed envelope keeps descending glyphs smooth and mobile budgets bounded',()=>{
  const a=create({bounds:{minX:-10,maxX:10,minY:-10,maxY:10}})
  const b=create({mobile:false,bounds:{minX:-10,maxX:10,minY:-10,maxY:10}})
  try{
    assert.equal(uniforms(a).uColumns.value,16);assert.equal(uniforms(a).uRows.value,24)
    assert.equal(uniforms(b).uColumns.value,24);assert.equal(uniforms(b).uRows.value,36)
    const s=mesh(a).material.fragmentShader
    assert.match(s,/speed=\.70\+1\.03\*rand/)
    for(let i=1;i<=1200;i++){
      a.update(frame(i*.04))
      assert.ok(Math.abs(uniforms(a).uTime.value-(i*.04))<1e-9)
    }
  }finally{release(a);release(b)}
})

test('deterministic seed/face, reduced motion and invalid time freeze',()=>{
  const a=create(),b=create(),c=create({seed:91}),d=create({mode:'back'})
  try{
    for(const x of[a,b,c,d])x.update(frame(13.8))
    assert.deepEqual(state(a),state(b));assert.notDeepEqual(state(a),state(c));assert.notDeepEqual(state(a),state(d))
    const old=state(a);a.update(frame(500,false));assert.deepEqual(state(a),old)
    a.update(frame(Infinity));assert.deepEqual(state(a),old)
    a.update(frame(500));assert.notDeepEqual(state(a),old)
  }finally{for(const x of[a,b,c,d])release(x)}
})

test('invalid geometry returns empty group; shared host owns visible resources',()=>{
  for(const bounds of[{minX:1,maxX:1,minY:0,maxY:1},{minX:NaN,maxX:1,minY:0,maxY:1}])
    assert.equal(create({bounds}).group.children.length,0)
  const a=create(),m=mesh(a);let released=0
  for(const r of[m.geometry,m.material])r.addEventListener('dispose',()=>released++)
  release(a);assert.equal(released,2)
})

