import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import brass,{buildBrassMaps} from './index.ts'
const ctx={seed:985,mobile:true,width:5.4,height:9.2,mode:'front'}
test('aged brass uses actual PBR maps and polished edge with bounded textures',()=>{
  const {surface,edge,ink,accent,background}=brass.create(ctx)
  assert.ok(surface instanceof THREE.MeshPhysicalMaterial)
  assert.ok(edge instanceof THREE.MeshPhysicalMaterial)
  assert.ok(surface.metalness>.9)
  assert.ok(edge.roughness<surface.roughness)
  assert.equal(surface.envMap,edge.envMap)
  assert.equal(surface.map.colorSpace,THREE.SRGBColorSpace)
  for(const map of [surface.roughnessMap,surface.metalnessMap,surface.normalMap]){
    assert.equal(map.colorSpace,THREE.NoColorSpace)
    assert.equal(map.image.width,128)
    assert.equal(map.image.height,256)
  }
  const lum=hex=>{const a=hex.match(/[0-9a-f]{2}/ig).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2]}
  assert.ok((lum(background)+.05)/(lum(ink)+.05)>=7)
  assert.ok((lum(background)+.05)/(lum(accent)+.05)>=4)
  const textures=new Set([surface.map,surface.envMap,surface.roughnessMap,surface.metalnessMap,surface.normalMap])
  let disposed=0
  for(const t of textures){t.addEventListener('dispose',()=>disposed++);t.dispose()}
  surface.dispose();edge.dispose();assert.equal(disposed,textures.size)
})
test('seeded irregular aged film differs per seed and stays within mobile/desktop budget',()=>{
  const a=buildBrassMaps(9,true),b=buildBrassMaps(9,true),c=buildBrassMaps(10,true)
  assert.deepEqual(a.albedo,b.albedo);assert.deepEqual(a.normal,b.normal)
  assert.notDeepEqual(a.albedo,c.albedo)
  const d=buildBrassMaps(9,false)
  assert.equal(a.width*a.height,128*256);assert.equal(d.width*d.height,256*512)
  const patina=a.tarnish.reduce((s,x)=>s+(x>.55),0)/a.tarnish.length
  assert.ok(patina>.01&&patina<.35, `patch fraction ${patina}`)
  let lowR=0,lowM=0,highR=0,highM=0,nLow=0,nHigh=0
  for(let i=0;i<a.tarnish.length;i++){
    if(a.tarnish[i]<.05){lowR+=a.roughness[i*4];lowM+=a.metalness[i*4];nLow++}
    if(a.tarnish[i]>.58){highR+=a.roughness[i*4];highM+=a.metalness[i*4];nHigh++}
  }
  assert.ok(nHigh>100&&nLow>100)
  assert.ok(highR/nHigh>lowR/nLow+30)
  assert.ok(highM/nHigh<lowM/nLow-60)
})
test('normal map vectors stay normalized and directional grain forms subtle non-flat relief',()=>{
  const p=buildBrassMaps(83,true)
  let tilt=0,sumX=0,sumY=0
  for(let i=0;i<p.normal.length;i+=4){
    const x=p.normal[i]/127.5-1,y=p.normal[i+1]/127.5-1,z=p.normal[i+2]/127.5-1
    assert.ok(Math.abs(Math.hypot(x,y,z)-1)<.015 && z>0)
    if(Math.hypot(x,y)>.02)tilt++
    sumX+=Math.abs(x);sumY+=Math.abs(y)
  }
  assert.ok(tilt>p.width*p.height*.1)
  assert.ok(sumX>sumY*2)
})
