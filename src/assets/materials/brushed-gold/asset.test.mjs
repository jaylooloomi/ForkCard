import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import gold,{buildGoldMaps} from './index.ts'
const ctx={seed:1621,mobile:true,width:10,height:6.25,mode:'front'}
const luminance=hex=>{
  const a=hex.match(/[0-9a-f]{2}/ig).map(n=>parseInt(n,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
  return .2126*a[0]+.7152*a[1]+.0722*a[2]
}
test('gold uses actual physical conductor, anisotropic finish and polished edge',()=>{
  const {surface,edge,ink,accent,background}=gold.create(ctx)
  assert.equal(gold.id,'brushed-gold')
  assert.ok(surface instanceof THREE.MeshPhysicalMaterial)
  assert.ok(edge instanceof THREE.MeshPhysicalMaterial)
  assert.equal(surface.metalness,1)
  assert.equal(edge.metalness,1)
  assert.ok(surface.anisotropy>=.8)
  assert.ok(edge.roughness<surface.roughness*.4)
  assert.equal(surface.map.colorSpace,THREE.SRGBColorSpace)
  for(const t of [surface.normalMap,surface.roughnessMap]){
    assert.equal(t.colorSpace,THREE.NoColorSpace)
    assert.equal(t.image.width,128);assert.equal(t.image.height,256)
  }
  assert.equal(surface.envMap,edge.envMap)
  assert.equal(surface.envMap.mapping,THREE.EquirectangularReflectionMapping)
  assert.ok((luminance(background)+.05)/(luminance(ink)+.05)>7)
  assert.ok((luminance(background)+.05)/(luminance(accent)+.05)>5)
  const maps=new Set([surface.map,surface.normalMap,surface.roughnessMap,surface.envMap])
  let disposed=0
  for(const map of maps){map.addEventListener('dispose',()=>disposed++);map.dispose()}
  surface.dispose();edge.dispose();assert.equal(disposed,maps.size)
})
test('seeded tileable field has limited mobile budget, luminous warm spectral color',()=>{
  const a=buildGoldMaps(81,true),b=buildGoldMaps(81,true),c=buildGoldMaps(82,true),d=buildGoldMaps(81,false)
  assert.deepEqual(a.normal,b.normal);assert.deepEqual(a.albedo,b.albedo);assert.notDeepEqual(a.normal,c.normal)
  assert.equal(a.width*a.height,128*256);assert.equal(d.width*d.height,256*512)
  for(let i=0;i<a.albedo.length;i+=4){
    assert.ok(a.albedo[i]>223&&a.albedo[i+1]>176&&a.albedo[i+2]>88)
    assert.ok(a.albedo[i]-a.albedo[i+1]>38&&a.albedo[i+1]-a.albedo[i+2]>75)
  }
})
test('hairline normals point across grooves and roughness correlates with cuts',()=>{
  const p=buildGoldMaps(27,true)
  let dx=0,dy=0,nLow=0,nHigh=0,lo=0,hi=0,nonFlat=0
  for(let i=0;i<p.channels.length;i++){
    const k=i*4,x=p.normal[k]/127.5-1,y=p.normal[k+1]/127.5-1,z=p.normal[k+2]/127.5-1
    assert.ok(Math.abs(Math.hypot(x,y,z)-1)<.012&&z>0)
    dx+=Math.abs(x);dy+=Math.abs(y)
    if(Math.hypot(x,y)>.009)nonFlat++
    if(p.channels[i]===0){nLow++;lo+=p.roughness[k]}
    if(p.channels[i]>.5){nHigh++;hi+=p.roughness[k]}
  }
  assert.ok(dy>dx*2, 'polishing direction '+dy/dx)
  assert.ok(nonFlat>p.channels.length*.3)
  assert.ok(nLow>100&&nHigh>100)
  assert.ok(hi/nHigh>lo/nLow+20)
})
