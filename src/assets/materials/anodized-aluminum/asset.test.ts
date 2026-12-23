import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import anodized,{buildAnodizedMaps} from './index.ts'
test('anodized maps are deterministic, seeded and tightly bounded',()=>{
  const a=buildAnodizedMaps(9,true),b=buildAnodizedMaps(9,true),c=buildAnodizedMaps(10,true),d=buildAnodizedMaps(9,false)
  assert.deepEqual(a,b)
  assert.notDeepEqual(a.normal,c.normal)
  assert.deepEqual([a.width,a.height,d.width,d.height],[128,128,256,256])
  for(let i=0;i<a.color.length;i+=4){
    assert.ok(a.color[i]<a.color[i+1]&&a.color[i+1]<a.color[i+2])
    assert.ok(a.color[i]>=76&&a.color[i+2]<=145)
    assert.ok(a.roughness[i]>=186&&a.roughness[i]<=248)
    assert.equal(a.color[i+3],255)
    assert.equal(a.normal[i+3],255)
    assert.ok(a.normal[i+2]>238)
  }
})
test('real metal/oxide layers and mobile-budget textures, unique core-owned resources',()=>{
  const a=anodized.create({mode:'front',width:6,height:10,seed:9,mobile:true})
  const b=anodized.create({mode:'back',width:6,height:10,seed:9,mobile:true})
  assert.ok(a.surface instanceof THREE.MeshPhysicalMaterial && a.edge instanceof THREE.MeshPhysicalMaterial)
  assert.ok(a.surface.metalness>.8 && a.surface.roughness>.5 && a.surface.clearcoat>.1)
  assert.ok(a.surface.anisotropy<.3)
  assert.ok(a.surface.roughness>a.edge.roughness)
  assert.equal(a.surface.envMap,a.edge.envMap)
  assert.notEqual(a.surface.envMap,b.surface.envMap)
  assert.equal(a.surface.map?.colorSpace,THREE.SRGBColorSpace)
  assert.equal(a.surface.normalMap?.colorSpace,THREE.NoColorSpace)
  const tex=new Set([a.surface.map,a.surface.roughnessMap,a.surface.normalMap,a.surface.envMap,a.edge.envMap])
  assert.equal(tex.size,4)
  let disposed=0
  for(const t of tex){assert.ok(t);const image=t.image as {width:number;height:number};assert.ok(image.width<=128&&image.height<=128);t.addEventListener('dispose',()=>disposed++);t.dispose()}
  assert.equal(disposed,4)
  a.surface.dispose();a.edge.dispose()
  const contrast=(hex:string)=>{const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(s=>s<=.04045?s/12.92:((s+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722}
  assert.ok((contrast(a.ink)+.05)/(contrast(a.background)+.05)>7)
})
