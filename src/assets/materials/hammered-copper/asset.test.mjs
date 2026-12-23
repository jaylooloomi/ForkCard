import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import copper,{buildHammeredCopperPixels} from './index.ts'
const ctx={seed:1441,mobile:true,width:5.4,height:9.2,mode:'front'}
test('hammered copper uses physical metal, seeded maps and studio reflections',()=>{
  const asset=copper.create(ctx)
  assert.ok(asset.surface instanceof THREE.MeshPhysicalMaterial)
  assert.ok(asset.edge instanceof THREE.MeshPhysicalMaterial)
  assert.ok(asset.surface.metalness>.9)
  assert.ok(asset.surface.envMap instanceof THREE.DataTexture)
  assert.equal(asset.surface.envMap,asset.edge.envMap)
  assert.equal(asset.surface.map.colorSpace,THREE.SRGBColorSpace)
  assert.equal(asset.surface.normalMap.colorSpace,THREE.NoColorSpace)
  for(const t of [asset.surface.map,asset.surface.roughnessMap,asset.surface.normalMap,asset.surface.envMap]){
    assert.ok(t instanceof THREE.DataTexture)
    assert.ok(t.image.width<=512&&t.image.height<=512)
  }
  const maps=new Set([asset.surface.map,asset.surface.roughnessMap,asset.surface.normalMap,asset.surface.envMap])
  let disposed=0
  for(const t of maps){t.addEventListener('dispose',()=>disposed++);t.dispose()}
  asset.surface.dispose();asset.edge.dispose();assert.equal(disposed,maps.size)
})
test('deterministic dimple surface and bounded mobile/desktop sizes',()=>{
  const a=buildHammeredCopperPixels(5,true),b=buildHammeredCopperPixels(5,true),c=buildHammeredCopperPixels(6,true)
  assert.deepEqual(a.normal,b.normal)
  assert.deepEqual(a.roughness,b.roughness)
  assert.notDeepEqual(a.normal,c.normal)
  const d=buildHammeredCopperPixels(5,false)
  assert.equal(a.width*a.height,128*256)
  assert.equal(d.width*d.height,256*512)
  const [lo,hi]=a.field.reduce(([mn,mx],v)=>[Math.min(mn,v),Math.max(mx,v)],[Infinity,-Infinity])
  assert.ok(hi-lo>.55,'visible sculpted dents')
  // Burnished deep dent centers have lower roughness than elevated rims.
  let deep=0,nDeep=0,rim=0,nRim=0
  for(let i=0;i<a.dentMask.length;i++){
    if(a.dentMask[i]>.6){deep+=a.roughness[i*4];nDeep++}
    if(a.dentMask[i]<.05){rim+=a.roughness[i*4];nRim++}
  }
  assert.ok(nDeep>100&&nRim>100)
  assert.ok(deep/nDeep+15<rim/nRim)
})
test('normal vectors genuinely encode varied shallow deformation and seams are periodic',()=>{
  const p=buildHammeredCopperPixels(121,true)
  let tilted=0,valid=0
  for(let i=0;i<p.normal.length;i+=4){
    const x=p.normal[i]/127.5-1,y=p.normal[i+1]/127.5-1,z=p.normal[i+2]/127.5-1
    if(Math.hypot(x,y)>.1)tilted++
    if(Math.abs(Math.hypot(x,y,z)-1)<.015&&z>0)valid++
  }
  assert.ok(tilted>p.width*p.height*.1)
  assert.equal(valid,p.width*p.height)
  let seam=0,inside=0
  for(let y=0;y<p.height;y++){
    const j=y*p.width
    seam+=Math.abs(p.field[j]-p.field[j+p.width-1])
    inside+=Math.abs(p.field[j+63]-p.field[j+64])
  }
  assert.ok(seam<inside*2.7)
})
