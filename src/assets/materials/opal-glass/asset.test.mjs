import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset,{createOpalMaps} from './index.ts'

test('seeded smooth suspended cloud field and transmission thickness vary together',()=>{
  const a=createOpalMaps(51,true),b=createOpalMaps(51,true),c=createOpalMaps(52,true),d=createOpalMaps(51,false)
  assert.deepEqual(a,b);assert.notDeepEqual(a.optical,c.optical)
  assert.equal(a.size,128);assert.equal(d.size,256)
  let diff=0,cov=0,sm=0,so=0,lo=255,hi=0,blue=0,ivory=0
  for(let y=0;y<a.size;y++)for(let x=0;x<a.size;x++){
    const j=y*a.size+x,i=j*4,o=a.optical[i]
    assert.ok(o>=108&&o<=234)
    assert.equal(a.optical[i+1],o);assert.equal(a.optical[i+2],o);assert.equal(a.optical[i+3],255)
    assert.ok(a.body[i]>=236&&a.body[i+1]>=239&&a.body[i+2]>=237)
    assert.equal(a.body[i+3],255)
    if(a.body[i+2]>a.body[i]+2)blue++
    if(a.body[i]>a.body[i+2])ivory++
    diff+=Math.abs(o-a.optical[(y*a.size+(x+1)%a.size)*4])
    lo=Math.min(lo,o);hi=Math.max(hi,o)
    sm+=a.coarse[j];so+=o;cov+=a.coarse[j]*o
  }
  const total=a.size*a.size
  assert.ok(hi-lo>36,'broad clouding is visibly nonuniform')
  assert.ok(diff/total<6,'not a gritty etched surface')
  assert.ok(cov/total-(sm*so)/(total*total)>1,'thicker in milky cloud regions')
  assert.ok(blue>100&&ivory>100,'both ice blue and warm ivory regions')
})
test('actual polished milky optical dielectric with bounded desktop/mobile maps and accessibility',()=>{
  const ctx={mode:'front',width:10,height:6.25,mobile:false,seed:17}
  const desktop=asset.create(ctx),mobile=asset.create({...ctx,mobile:true})
  const lum=h=>h.slice(1).match(/../g).map(a=>parseInt(a,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0)
  for(const {surface,edge,ink,accent,background,dispose} of [desktop,mobile]){
    assert.equal(asset.kind,'material');assert.equal(asset.id,'opal-glass')
    assert.ok(surface instanceof THREE.MeshPhysicalMaterial&&edge instanceof THREE.MeshPhysicalMaterial)
    assert.equal(surface.metalness,0);assert.equal(edge.metalness,0);assert.equal(surface.ior,edge.ior)
    assert.ok(surface.roughness>.14&&surface.roughness<.35&&edge.roughness<.085)
    assert.ok(surface.iridescence>0&&surface.iridescence<.3)
    assert.ok(surface.transmission>0&&surface.transmission<.5)
    assert.equal(surface.thicknessMap,surface.iridescenceThicknessMap)
    assert.equal(surface.iridescenceThicknessMinimum,185);assert.equal(surface.iridescenceThicknessMaximum,255)
    assert.equal(edge.iridescenceThicknessMinimum,190);assert.equal(edge.iridescenceThicknessMaximum,245)
    assert.equal(surface.thicknessMap.colorSpace,THREE.NoColorSpace)
    assert.equal(surface.map.colorSpace,THREE.SRGBColorSpace)
    assert.equal(surface.normalMap,null,'no etched/bumped exterior')
    assert.ok((lum(background)+.05)/(lum(ink)+.05)>7)
    assert.ok((lum(background)+.05)/(lum(accent)+.05)>4.5)
    assert.equal(dispose,undefined,'core owns reachable maps')
    const unique=new Set([surface,edge,surface.map,surface.thicknessMap,surface.iridescenceThicknessMap])
    let disposed=0;for(const r of unique)r.addEventListener('dispose',()=>disposed++)
    for(const r of unique)r.dispose()
    assert.equal(disposed,4)
  }
  assert.equal(mobile.surface.map.image.width,128);assert.equal(desktop.surface.map.image.width,256)
  assert.ok(mobile.surface.transmission<desktop.surface.transmission)
  assert.equal(mobile.edge.transmission,0);assert.ok(desktop.edge.transmission>0)
})
