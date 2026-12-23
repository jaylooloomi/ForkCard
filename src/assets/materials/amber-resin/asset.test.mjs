import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import amber,{amberOptics} from './index.ts'

test('deterministic resin optical flow, sparse trapped inclusions and compact correlated maps',()=>{
  const a=amberOptics(12,true),b=amberOptics(12,true),c=amberOptics(13,true),d=amberOptics(12,false)
  assert.deepEqual(a,b);assert.notDeepEqual(a.body,c.body)
  assert.equal(a.size,128);assert.equal(d.size,256)
  let seen=0,lo=255,hi=0,avg=0,avgF=0,cov=0,nb=0
  for(let j=0;j<a.size*a.size;j++){
    const i=j*4,r=a.body[i],g=a.body[i+1],bl=a.body[i+2],o=a.optical[i]
    assert.ok(r>g&&g>bl,'warm amber body');assert.equal(a.body[i+3],255)
    assert.ok(o>=55&&o<=225);assert.equal(a.optical[i+1],o);assert.equal(a.optical[i+2],o);assert.equal(a.optical[i+3],255)
    if(a.bubbleMask[j]>10)seen++
    lo=Math.min(lo,o);hi=Math.max(hi,o);avg+=o;avgF+=a.flowField[j];cov+=o*a.flowField[j]; nb++
  }
  assert.ok(seen>200&&seen<nb*.15,{seen})
  assert.ok(hi-lo>90);assert.ok(cov/nb-avg/nb*avgF/nb>1)
})

test('actual physical polymer optics, readable palette, mobile budget, and core disposal',()=>{
  const ctx={mode:'front',width:10,height:6.25,seed:12,mobile:false}
  const desktop=amber.create(ctx),mobile=amber.create({...ctx,mobile:true})
  const l=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0)
  for(const {surface,edge,ink,accent,background,dispose} of [desktop,mobile]){
    assert.equal(amber.id,'amber-resin')
    assert.ok(surface instanceof THREE.MeshPhysicalMaterial&&edge instanceof THREE.MeshPhysicalMaterial)
    assert.equal(surface.ior,1.52);assert.equal(edge.ior,1.52)
    assert.equal(surface.metalness,0);assert.equal(edge.metalness,0)
    assert.ok(surface.transmission>0&&surface.transmission<.7)
    assert.ok(surface.thickness>0&&surface.attenuationDistance>0&&surface.attenuationColor.r>surface.attenuationColor.b)
    assert.ok(surface.clearcoat>.6&&edge.roughness<surface.roughness)
    assert.equal(surface.map.colorSpace,THREE.SRGBColorSpace)
    assert.equal(surface.thicknessMap.colorSpace,THREE.NoColorSpace)
    assert.equal(surface.normalMap,null)
    assert.ok((l(background)+.05)/(l(ink)+.05)>7)
    assert.ok((l(background)+.05)/(l(accent)+.05)>4.5)
    assert.equal(dispose,undefined)
    const resources=new Set([surface,edge,surface.map,surface.thicknessMap])
    let disposed=0
    for(const r of resources)r.addEventListener('dispose',()=>disposed++)
    for(const r of resources)r.dispose()
    assert.equal(disposed,4)
  }
  assert.equal(mobile.surface.map.image.width,128);assert.equal(desktop.surface.map.image.width,256)
  assert.ok(mobile.surface.transmission<desktop.surface.transmission)
  assert.equal(mobile.edge.transmission,0);assert.ok(desktop.edge.transmission>.5)
})

