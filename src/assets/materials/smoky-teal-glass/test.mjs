import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import glass, { buildGlassRoughness } from './index.ts'

test('smoked glass has bounded, deterministic manufacturing haze', () => {
  const a = buildGlassRoughness(15, true), b = buildGlassRoughness(15, true)
  const c = buildGlassRoughness(48, true), d = buildGlassRoughness(15, false)
  assert.deepEqual(a, b)
  assert.notDeepEqual(a.rgba, c.rgba)
  assert.equal(a.size, 64)
  assert.equal(d.size, 128)
  assert.equal(a.rgba.length, 64 * 64 * 4)
  for (let i=0; i<a.rgba.length; i+=4) {
    assert.ok(a.rgba[i] >= 163 && a.rgba[i] <= 235)
    assert.equal(a.rgba[i], a.rgba[i+1])
    assert.equal(a.rgba[i], a.rgba[i+2])
    assert.equal(a.rgba[i+3], 255)
  }
})

test('real Three dielectric with absorbing body, polished edge and mobile cap', () => {
  const ctx = { mode:'front', width: 6, height: 10, seed: 42, mobile: true }
  const mobile = glass.create(ctx)
  const desktop = glass.create({ ...ctx, mobile: false })
  for (const instance of [mobile, desktop]) {
    const { surface, edge, ink, accent, background } = instance
    assert.ok(surface instanceof THREE.MeshPhysicalMaterial)
    assert.ok(edge instanceof THREE.MeshPhysicalMaterial)
    assert.equal(surface.metalness, 0)
    assert.equal(surface.ior, 1.49)
    assert.ok(surface.thickness > 0 && surface.attenuationDistance > 0)
    assert.notEqual(surface.attenuationColor.getHex(), 0xffffff)
    assert.ok(surface.roughness > edge.roughness)
    assert.ok(surface.transmission > 0 && surface.transmission < 1)
    assert.equal(surface.roughnessMap.colorSpace, THREE.NoColorSpace)
    assert.equal(surface.envMap.mapping, THREE.EquirectangularReflectionMapping)
    assert.equal(surface.envMap, edge.envMap)
    const luminance = hex => {
      const rgb = hex.slice(1).match(/../g).map(ch => parseInt(ch,16)/255)
      return rgb.map(n => n<=.04045 ? n/12.92 : ((n+.055)/1.055)**2.4)
        .reduce((sum,n,i) => sum+n*[.2126,.7152,.0722][i],0)
    }
    assert.ok((luminance(ink)+.05)/(luminance(background)+.05) >= 7)
    assert.ok((luminance(accent)+.05)/(luminance(background)+.05) >= 4.5)
    // Default scene ownership: one disposal per unique material or texture.
    const resources = new Set([surface, edge, surface.roughnessMap, surface.envMap, edge.envMap])
    let count = 0
    for(const r of resources) r.addEventListener('dispose', () => count++)
    for(const r of resources) r.dispose()
    assert.equal(count, 4)
    assert.equal(instance.dispose, undefined)
  }
  assert.ok(mobile.surface.transmission < desktop.surface.transmission)
  assert.equal(mobile.edge.transmission, 0)
  assert.ok(desktop.edge.transmission > 0)
})
