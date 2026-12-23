import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset, { eruptionParticles } from './index.ts'

test('volcano creates deterministic particle parameters', () => {
  assert.deepEqual(eruptionParticles(42, 50, false), eruptionParticles(42, 50, false))
  assert.notDeepEqual(eruptionParticles(42, 50, false), eruptionParticles(43, 50, false))
})

test('volcano stays inside supplied bounds with bounded GPU work', () => {
  for (const mobile of [true, false]) for (const bounds of [
    { minX: 1, maxX: 2.2, minY: -4.9, maxY: -3 },
    { minX: -2, maxX: 2, minY: -3, maxY: 1.5 },
  ]) {
    const instance = asset.create({ mode: 'front', width: 5.4, height: 10.2, seed: 902, mobile, bounds })
    const meshes = instance.group.children.filter(obj => obj.isInstancedMesh)
    assert.equal(meshes.length, 2)
    assert.equal(meshes.reduce((count, mesh) => count + mesh.count, 0), mobile ? 52 : 80)
    for (let i = 0; i < 180; i++) {
      instance.update({ time: i / 20, delta: 1 / 20, motion: true })
      for (const mesh of meshes) mesh.computeBoundingBox()
      instance.group.updateMatrixWorld(true)
      const box = new THREE.Box3().setFromObject(instance.group)
      assert.ok(box.min.x >= bounds.minX - 1e-6 && box.max.x <= bounds.maxX + 1e-6)
      assert.ok(box.min.y >= bounds.minY - 1e-6 && box.max.y <= bounds.maxY + 1e-6)
    }
    instance.update({ time: 9, delta: 0, motion: false })
    assert.ok(meshes.every(mesh => !mesh.visible))
    instance.dispose?.()
    instance.dispose?.()
    instance.update({ time: 10, delta: .1, motion: true })
    assert.ok(meshes.every(mesh => !mesh.visible))
  }
})
