import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { disposeArt } from '../../runtime.ts'
import titanium, { buildTitaniumPixels } from './index.ts'
test('titanium generates deterministic, seeded, bounded maps', () => {
  const a=buildTitaniumPixels(12,true), b=buildTitaniumPixels(12,true), c=buildTitaniumPixels(31,true), d=buildTitaniumPixels(12,false)
  assert.deepEqual(a,b)
  assert.notDeepEqual(a.albedo,c.albedo)
  assert.deepEqual([a.width,a.height,d.width,d.height],[128,256,256,512])
  assert.equal(a.normal.byteLength,128*256*4)
  let horizontal=0, vertical=0
  for(let y=1;y<a.height;y++) for(let x=1;x<a.width;x++){
    const i=(y*a.width+x)*4
    horizontal+=Math.abs(a.albedo[i]-a.albedo[i-4])
    vertical+=Math.abs(a.albedo[i]-a.albedo[i-a.width*4])
  }
  assert.ok(vertical>horizontal*2, 'machining marks should run horizontally')
})
test('titanium has real physical response and explicit resource disposal', () => {
  const {surface,edge}=titanium.create({mode:'front',width:6,height:10,seed:12,mobile:true})
  assert.equal(surface.type,'MeshPhysicalMaterial')
  assert.equal(surface.anisotropy,.72)
  assert.ok(surface.metalness>.9)
  assert.ok(surface.map && surface.normalMap && surface.roughnessMap && surface.envMap)
  assert.equal(surface.map.colorSpace,'srgb')
  assert.equal(surface.normalMap.colorSpace,'')
  assert.equal(surface.map.generateMipmaps,true)
  assert.equal(edge.envMap,surface.envMap)
  let n=0
  for(const texture of [surface.map,surface.roughnessMap,surface.normalMap,surface.envMap]) texture.addEventListener('dispose',()=>n++)
  disposeArt(new THREE.Group(),[surface,edge!]); assert.equal(n,4)
})
