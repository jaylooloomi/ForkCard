import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import obsidian,{obsidianOptics} from './index.ts'

test('original deterministic curved shell microstructure, sparse minerals and bounded maps',()=>{
  const a=obsidianOptics(77,true),b=obsidianOptics(77,true),c=obsidianOptics(78,true),d=obsidianOptics(77,false)
  assert.deepEqual(a,b);assert.notDeepEqual(a.body,c.body)
  assert.equal(a.size,128);assert.equal(d.size,256)
  const n=a.size*a.size
  let flowCount=0,specks=0,minR=255,maxR=0,sum=0,sumFlow=0,cov=0,normalChanged=0
  for(let j=0;j<n;j++){
    const i=j*4,r=a.rough[i],f=a.flows[j]
    assert.ok(a.body[i]>=30&&a.body[i]<90)
    assert.equal(a.body[i+3],255);assert.equal(a.rough[i+3],255);assert.equal(a.normal[i+3],255)
    assert.equal(a.rough[i+1],r);assert.equal(a.rough[i+2],r)
    assert.ok(a.normal[i+2]>=252)
    if(a.normal[i]!==128||a.normal[i+1]!==128)normalChanged++
    if(f>.08)flowCount++;specks+=a.specs[j]
    minR=Math.min(r,minR);maxR=Math.max(r,maxR)
    sum+=r;sumFlow+=f;cov+=r*f
  }
  assert.ok(flowCount>n*.01&&flowCount<n*.45,{flowCount})
  assert.ok(specks>0&&specks<n*.008,{specks})
  assert.ok(maxR-minR>7)
  assert.ok(cov/n-(sum/n)*(sumFlow/n)>.1)
  assert.ok(normalChanged>0)
})
test('real nonmetal glass response, high contrast, mobile cap and unique texture ownership',()=>{
  const ctx={mode:'front',width:10,height:6.25,mobile:false,seed:23}
  const d=obsidian.create(ctx),m=obsidian.create({...ctx,mobile:true})
  const lum=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0)
  for(const {surface,edge,ink,background,accent,dispose} of [d,m]){
    assert.equal(obsidian.id,'obsidian');assert.equal(obsidian.kind,'material')
    assert.ok(surface instanceof THREE.MeshPhysicalMaterial&&edge instanceof THREE.MeshPhysicalMaterial)
    assert.equal(surface.metalness,0);assert.equal(edge.metalness,0)
    assert.equal(surface.metalnessMap,null);assert.equal(surface.ior,1.5)
    assert.ok(surface.attenuationDistance<.3&&surface.thickness>.6)
    assert.ok(surface.roughness<.4&&edge.roughness<surface.roughness)
    assert.equal(surface.envMap,edge.envMap);assert.equal(surface.envMap.mapping,THREE.EquirectangularReflectionMapping)
    assert.equal(surface.map.colorSpace,THREE.SRGBColorSpace)
    assert.equal(surface.roughnessMap.colorSpace,THREE.NoColorSpace)
    assert.equal(surface.normalMap.colorSpace,THREE.NoColorSpace)
    assert.ok((lum(ink)+.05)/(lum(background)+.05)>7)
    assert.ok((lum(accent)+.05)/(lum(background)+.05)>4.5)
    assert.equal(dispose,undefined)
    const resources=new Set([surface,edge,surface.map,surface.normalMap,surface.roughnessMap,surface.envMap])
    let disposed=0
    for(const r of resources)r.addEventListener('dispose',()=>disposed++)
    for(const r of resources)r.dispose()
    assert.equal(disposed,6)
  }
  assert.equal(m.surface.map.image.width,128);assert.equal(d.surface.map.image.width,256)
  assert.ok(m.surface.transmission===0&&d.surface.transmission>0)
  assert.ok(m.edge.transmission===0&&d.edge.transmission>0)
})
