import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as THREE from 'three'
import asset,{buildFrostMaps} from './index.ts'

function lum(hex){
  const nums=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
  return nums[0]*.2126+nums[1]*.7152+nums[2]*.0722
}
test('etch map is deterministic, isotropic, nonuniform and mobile bounded',()=>{
  const a=buildFrostMaps(24,true),b=buildFrostMaps(24,true),c=buildFrostMaps(25,true),d=buildFrostMaps(24,false)
  assert.deepEqual(a,b);assert.notDeepEqual(a.normal,c.normal)
  assert.equal(a.size,128);assert.equal(d.size,256)
  let sumx=0,sumy=0,sp=0,ro=0,pr=0,total=a.height.length,min=255,max=0
  for(let j=0;j<total;j++){
    const i=j*4,x=a.normal[i]/127.5-1,y=a.normal[i+1]/127.5-1,z=a.normal[i+2]/127.5-1,r=a.roughness[i]
    assert.ok(Math.abs(Math.hypot(x,y,z)-1)<.012)
    assert.ok(z>0&&r>=194&&r<=254)
    sumx+=x*x;sumy+=y*y
    sp+=a.height[j];ro+=r;pr+=a.height[j]*r;min=Math.min(min,r);max=Math.max(max,r)
  }
  assert.ok(sumx/sumy>.80&&sumx/sumy<1.25)
  assert.ok(max-min>20)
  assert.ok(pr/total-sp/total*ro/total<-.1,'deep pits correlate with rough finish')
})
test('frosted dielectric is matte, partly transmissive, and edge is polished',()=>{
  const ctx={mode:'front',width:10,height:6.25,seed:49,mobile:true}
  const a=asset.create(ctx),b=asset.create({...ctx,mobile:false})
  for(const {surface,edge,ink,accent,background} of [a,b]){
    assert.equal(asset.id,'frosted-glass')
    assert.ok(surface instanceof THREE.MeshPhysicalMaterial&&edge instanceof THREE.MeshPhysicalMaterial)
    assert.equal(surface.metalness,0);assert.equal(edge.metalness,0)
    assert.ok(surface.roughness>.85&&edge.roughness<.12)
    assert.ok(surface.roughnessMap instanceof THREE.DataTexture&&surface.normalMap instanceof THREE.DataTexture)
    assert.equal(surface.roughnessMap.colorSpace,THREE.NoColorSpace)
    assert.equal(surface.normalMap.colorSpace,THREE.NoColorSpace)
    assert.ok(surface.ior>1.4&&surface.ior<1.5&&edge.ior===surface.ior)
    assert.ok(surface.thickness>.10&&surface.thickness<.25)
    assert.ok(surface.transmission>0&&surface.transmission<.6)
    assert.ok((lum(background)+.05)/(lum(ink)+.05)>7)
    assert.ok((lum(background)+.05)/(lum(accent)+.05)>4.5)
    const resources=new Set([surface,edge,surface.normalMap,surface.roughnessMap])
    let disposed=0
    for(const t of resources)t.addEventListener('dispose',()=>disposed++)
    for(const t of resources)t.dispose()
    assert.equal(disposed,4)
  }
  assert.ok(a.surface.transmission<b.surface.transmission)
  assert.equal(a.edge.transmission,0)
  assert.ok(b.edge.transmission>0)
  assert.equal(a.dispose,undefined)
  assert.equal(a.surface.normalMap.image.width,128)
  assert.equal(b.surface.normalMap.image.width,256)
})
