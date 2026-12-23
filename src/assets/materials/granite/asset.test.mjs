import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import granite,{graniteOptics} from './index.ts'

test('seeded interlocking variable mineral domains and correlated optical properties',()=>{
  const a=graniteOptics(20,true),b=graniteOptics(20,true),c=graniteOptics(21,true),d=graniteOptics(20,false)
  assert.deepEqual(a,b);assert.notDeepEqual(a.color,c.color)
  assert.equal(a.size,128);assert.equal(d.size,256)
  const counts=[0,0,0,0],sums=[0,0,0,0],rgb=[0,0,0,0],domains=new Map()
  let normalChanged=0
  for(let j=0;j<a.mineral.length;j++){
    const i=j*4,k=a.mineral[j]
    counts[k]++;sums[k]+=a.roughness[i];rgb[k]+=a.color[i]
    domains.set(a.cells[j],(domains.get(a.cells[j])||0)+1)
    if(a.normal[i]!==128||a.normal[i+1]!==128)normalChanged++
    assert.ok(a.color[i]>=89&&a.color[i]<=255)
    assert.equal(a.color[i+3],255);assert.equal(a.roughness[i+3],255);assert.equal(a.normal[i+3],255)
    assert.equal(a.roughness[i],a.roughness[i+1]);assert.equal(a.roughness[i],a.roughness[i+2])
    assert.ok(a.normal[i+2]>=249)
  }
  const total=a.mineral.length
  for(let k=0;k<4;k++)assert.ok(counts[k]>total*.04)
  assert.ok(counts[2]<total*.16)
  assert.ok(sums[2]/counts[2]<sums[1]/counts[1]-30)
  assert.ok(rgb[2]/counts[2]<rgb[1]/counts[1]-60)
  assert.ok(domains.size>400)
  const sorted=[...domains.values()].sort((a,b)=>a-b)
  assert.ok(sorted[Math.floor(sorted.length*.9)]>sorted[Math.floor(sorted.length*.1)]*1.5)
  assert.ok(normalChanged>total*.5)
})
test('real physically dielectric granite, bounded mobile maps, high contrast and shared disposal',()=>{
  const ctx={mode:'front',seed:28,width:10,height:6.25,mobile:false}
  const desktop=granite.create(ctx),mobile=granite.create({...ctx,mobile:true})
  const lum=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0)
  for(const {surface,edge,ink,accent,background,dispose} of [desktop,mobile]){
    assert.equal(granite.kind,'material');assert.equal(granite.id,'granite')
    assert.ok(surface instanceof THREE.MeshPhysicalMaterial&&edge instanceof THREE.MeshPhysicalMaterial)
    assert.equal(surface.metalness,0);assert.equal(surface.transmission,0);assert.equal(surface.ior,1.54)
    assert.ok(surface.clearcoat>0&&surface.clearcoat<.5)
    assert.equal(surface.map.colorSpace,THREE.SRGBColorSpace)
    assert.equal(surface.normalMap.colorSpace,THREE.NoColorSpace)
    assert.equal(surface.roughnessMap.colorSpace,THREE.NoColorSpace)
    assert.equal(edge.map,surface.map);assert.equal(edge.envMap,surface.envMap)
    assert.equal(surface.envMap.mapping,THREE.EquirectangularReflectionMapping)
    assert.ok(edge.roughness<surface.roughness)
    assert.ok((lum(background)+.05)/(lum(ink)+.05)>7)
    assert.ok((lum(background)+.05)/(lum(accent)+.05)>4.5)
    assert.equal(dispose,undefined)
    const resources=new Set([surface,edge,surface.map,surface.normalMap,surface.roughnessMap,surface.envMap])
    let disposed=0
    for(const r of resources)r.addEventListener('dispose',()=>disposed++)
    for(const r of resources)r.dispose()
    assert.equal(disposed,6)
  }
  assert.equal(mobile.surface.map.image.width,128);assert.equal(desktop.surface.map.image.width,256)
  assert.equal(mobile.surface.envMap.image.width,128)
})
