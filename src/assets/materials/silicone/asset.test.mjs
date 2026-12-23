import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as THREE from 'three'
import asset,{siliconeMaps} from './index.ts'

function luminance(...c){
  return c.map(n=>n/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    .reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0)
}
function hexLum(h){ return luminance(...h.slice(1).match(/../g).map(x=>parseInt(x,16))) }

test('seeded pastel silicone microstructure is bounded, smooth and legible',()=>{
  const a=siliconeMaps(73,true),b=siliconeMaps(73,true),c=siliconeMaps(74,true),d=siliconeMaps(73,false)
  assert.deepEqual(a,b);assert.notDeepEqual(a.body,c.body)
  assert.equal(a.size,128);assert.equal(d.size,256)
  const ink=hexLum('#30243b')
  let min=Infinity,max=-Infinity,minPig=255,maxPig=0,maxDeviation=0
  for(let i=0;i<a.height.length;i++){
    const p=i*4,r=a.body[p],g=a.body[p+1],b=a.body[p+2]
    const x=a.normal[p]/127.5-1,y=a.normal[p+1]/127.5-1,z=a.normal[p+2]/127.5-1
    assert.ok(Math.abs(Math.hypot(x,y,z)-1)<.012&&z>.98)
    maxDeviation=Math.max(maxDeviation,Math.hypot(x,y))
    min=Math.min(min,a.rough[p]);max=Math.max(max,a.rough[p])
    minPig=Math.min(minPig,r);maxPig=Math.max(maxPig,r)
    assert.ok(r>g&&b>r&&a.rough[p]>=174&&a.rough[p]<=197)
    assert.ok((luminance(r,g,b)+.05)/(ink+.05)>7)
  }
  assert.ok(max-min>=5&&maxPig-minPig>=2)
  assert.ok(maxDeviation>.01&&maxDeviation<.11)
  assert.equal(a.body.byteLength+a.rough.byteLength+a.normal.byteLength,196608)
})

test('matte volume dielectric has a smooth tinted cut edge, mobile cap and core disposal',()=>{
  const ctx={mode:'front',width:10,height:6.25,seed:49,mobile:true}
  const a=asset.create(ctx),b=asset.create({...ctx,mobile:false})
  for(const item of [a,b]){
    const {surface,edge,ink,accent,background}=item
    assert.ok(surface instanceof THREE.MeshPhysicalMaterial&&edge instanceof THREE.MeshPhysicalMaterial)
    assert.equal(asset.id,'silicone');assert.equal(asset.kind,'material')
    for(const m of [surface,edge]){
      assert.equal(m.ior,1.41);assert.equal(m.metalness,0)
      assert.equal(m.clearcoat,0);assert.ok(m.specularIntensity<.6)
      assert.ok(m.attenuationDistance>0&&m.thickness>0)
    }
    assert.ok(surface.roughness>.8&&edge.roughness<.5)
    assert.equal(surface.map.colorSpace,THREE.SRGBColorSpace)
    assert.equal(surface.normalMap.colorSpace,THREE.NoColorSpace)
    assert.equal(surface.roughnessMap.colorSpace,THREE.NoColorSpace)
    assert.ok((hexLum(background)+.05)/(hexLum(ink)+.05)>7)
    assert.ok((hexLum(background)+.05)/(hexLum(accent)+.05)>4.5)
    assert.equal(item.dispose,undefined)
    const resources=new Set([surface,edge,surface.map,surface.normalMap,surface.roughnessMap])
    let disposed=0
    for(const t of resources)t.addEventListener('dispose',()=>disposed++)
    for(const t of resources)t.dispose()
    assert.equal(disposed,5)
  }
  assert.ok(a.surface.transmission>0&&a.surface.transmission<b.surface.transmission)
  assert.equal(a.edge.transmission,0);assert.ok(b.edge.transmission>b.surface.transmission)
  assert.equal(a.surface.map.image.width,128);assert.equal(b.surface.map.image.width,256)
})
