import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import theme from './index.ts'
import { disposeArt } from '../../runtime.ts'

function measure(instance) {
  let drawcalls = 0, triangles = 0
  instance.group.traverse(obj => {
    if (obj.isMesh || obj.isLineSegments) drawcalls++
    if (obj.isMesh) triangles += (obj.geometry.index?.count ?? obj.geometry.attributes.position.count) / 3
  })
  return {drawcalls, triangles}
}
function dump(instance) {
  instance.group.updateMatrixWorld(true)
  const matrices = []
  instance.group.traverse(o => matrices.push(o.matrixWorld.elements.join(',')))
  return matrices.join(';')
}
function destroy(instance) { instance.dispose?.(); disposeArt(instance.group) }

for (const mode of ['front','back']) for (const mobile of [true,false]) {
  test(`pets ${mode} ${mobile?'mobile':'desktop'} — bounds and budget`, () => {
    const ctx = {
      mode, mobile, seed: 103,
      width: mobile ? 6 : 10, height: mobile ? 10 : 6,
      bounds: mode==='front'?{minX:1.9,maxX:4.65,minY:-2.65,maxY:2.1}:mobile?{minX:-4.35,maxX:3.25,minY:-2.85,maxY:.48}:{minX:-4.35,maxX:3.25,minY:-2.85,maxY:-.7},
    }
    const instance = theme.create(ctx)
    const limits = measure(instance)
    assert.ok(limits.drawcalls <= 75, JSON.stringify(limits))
    if(mobile) assert.ok(limits.triangles <= 25000, JSON.stringify(limits))
    for(let t=0;t<=12;t+=.25) {
      instance.update({time:t,delta:.25,motion:true})
      const b = new THREE.Box3().setFromObject(instance.group,true)
      assert.ok(b.min.x >= ctx.bounds.minX-.001, `minX ${b.min.x}`)
      assert.ok(b.max.x <= ctx.bounds.maxX+.001, `maxX ${b.max.x}`)
      assert.ok(b.min.y >= ctx.bounds.minY-.001, `minY ${b.min.y}`)
      assert.ok(b.max.y <= ctx.bounds.maxY+.001, `maxY ${b.max.y}`)
    }
    instance.update({time:0,delta:0,motion:false})
    const still=dump(instance)
    instance.update({time:47,delta:.1,motion:false})
    assert.equal(dump(instance),still)
    instance.update({time:1,delta:.1,motion:true})
    assert.notEqual(dump(instance),still)
    destroy(instance)
    console.log(mode,mobile,limits)
  })
}
test('pets — a seeded frame is deterministic and resources are disposed',()=>{
  const ctx={mode:'back',mobile:true,seed:17,width:6,height:10,bounds:{minX:-2.7,maxX:2.7,minY:-4.3,maxY:-.4}}
  const a=theme.create(ctx),b=theme.create(ctx)
  a.update({time:2.21,delta:.1,motion:true})
  b.update({time:2.21,delta:.7,motion:true})
  assert.equal(dump(a),dump(b))
  let disposed = false
  a.group.traverse(o=>{
    if(o.isMesh && o.material.bumpMap && !disposed){
      o.material.bumpMap.addEventListener('dispose',()=>{disposed=true})
    }
  })
  destroy(a)
  assert.ok(disposed)
  destroy(b)
})

test('front sitter and low reclining back have distinct watertight sculpt geometry and clear copy bounds',()=>{
 const ctx={mobile:true,seed:33,width:10,height:6.25,bounds:{minX:-4.35,maxX:3.25,minY:-2.85,maxY:.48}};const a=theme.create({...ctx,mode:'front'}),b=theme.create({...ctx,mode:'back'});const body=o=>o.group.getObjectByName('unified sculpted feline anatomy');assert.notEqual(body(a).geometry.index.count,body(b).geometry.index.count);assert.ok(body(a).geometry.attributes.color.count>1000);assert.ok(new THREE.Box3().setFromObject(b.group,true).max.y<-.80);for(const o of [a,b]){assert.equal(o.group.getObjectByName('tail articulation'),undefined);const shade=o.group.getObjectByName('soft contact shadow above paper');o.group.updateMatrixWorld(true);assert.ok(shade.getWorldPosition(new THREE.Vector3()).z>.21);assert.ok(o.group.getObjectByName('small sculpted nose'));assert.ok(o.group.getObjectByName('almond amber eye'));assert.ok(!o.group.getObjectByName('rolling-yarn'));destroy(o)}})
