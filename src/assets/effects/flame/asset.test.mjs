import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'

const ctx = {
  mode:'front', width:10, height:6.25, seed:414, mobile:true,
  bounds:{minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
}

const make = overrides => asset.create({...ctx,...overrides})
function free(instance) {
  const assets = new Set()
  instance.group.traverse(o => {
    if (o.geometry) assets.add(o.geometry)
    if (o.material) for(const m of Array.isArray(o.material) ? o.material : [o.material]) assets.add(m)
  })
  instance.dispose?.()
  for(const a of assets) a.dispose()
}
function assertSafe(instance,b) {
  const box = new THREE.Box3().setFromObject(instance.group)
  for (const [v,lo,hi] of [[box.min.x,b.minX,b.maxX],[box.max.x,b.minX,b.maxX],[box.min.y,b.minY,b.maxY],[box.max.y,b.minY,b.maxY]]) {
    assert.ok(v >= lo-1e-6 && v <= hi+1e-6, JSON.stringify({v,lo,hi}))
  }
}

test('flame always fits safe front and back decorative bounds, with one full-field draw', () => {
  const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-0.75}
  for (const mode of ['front','back']) for (const mobile of [true,false]) {
    const bounds=mode==='back'?back:ctx.bounds
    const a=make({mode,mobile,bounds})
    try {
      assert.equal(a.group.children.length,1)
      for (const mesh of a.group.children) {
        assert.equal(mesh.geometry.index.count,6)
        assert.match(mesh.material.fragmentShader,/float fbm\(/);assert.match(mesh.material.fragmentShader,/float filament=/);assert.match(mesh.material.fragmentShader,/float smoke=/);assert.match(mesh.material.fragmentShader,/float skirt=/);assert.match(mesh.material.fragmentShader,/float haze=/);assert.match(mesh.material.fragmentShader,/float spark=/)
        assert.equal(mesh.material.transparent,true)
        assert.equal(mesh.material.depthWrite,false)
        assert.equal(mesh.material.depthTest,false)
      }
      for(let t=-3;t<180;t+=.17) {
        a.update({time:t,delta:.17,motion:true})
        assertSafe(a,bounds)
        assert.equal(a.group.children[0].material.uniforms.uTime.value,t)
      }
    } finally {free(a)}
  }
})

test('flame produces seeded, continuous motion and freezes in reduced-motion', () => {
  const a=make({mobile:false}),b=make({mobile:false}),c=make({seed:999,mobile:false})
  try {
    const phase = x=>x.group.children.map(m=>m.material.uniforms.uPhase.value)
    assert.deepEqual(phase(a),phase(b))
    assert.notDeepEqual(phase(a),phase(c))
    a.update({time:12,delta:.3,motion:true})
    assert.ok(a.group.children.every(mesh=>mesh.material.uniforms.uTime.value===12))
    a.update({time:55,delta:.3,motion:false})
    assert.ok(a.group.children.every(mesh=>mesh.material.uniforms.uTime.value===0))
    a.update({time:NaN,delta:.3,motion:true})
    assert.ok(a.group.children.every(mesh=>Number.isFinite(mesh.material.uniforms.uTime.value)))
    a.update({time:12,delta:.3,motion:true})
    assert.ok(a.group.children.every(mesh=>mesh.material.uniforms.uTime.value===12))
  } finally {free(a);free(b);free(c)}
})

test('malformed and tiny zones never draw; actual geometry/material cleanup belongs to host', () => {
  for(const bounds of [
    {minX:0,maxX:0,minY:-1,maxY:1},
    {minX:NaN,maxX:1,minY:-1,maxY:1},
    {minX:0,maxX:.015,minY:0,maxY:.08}
  ]) assert.equal(make({bounds}).group.children.length,0)
  const a=make({mobile:false}),seen=new Set(),disposed=new Set()
  for(const mesh of a.group.children) for(const obj of [mesh.material,mesh.geometry]){
    if(!seen.has(obj)){seen.add(obj);obj.addEventListener('dispose',()=>disposed.add(obj))}
  }
  assert.equal(seen.size,2)
  free(a)
  assert.deepEqual(disposed,seen)
})

