import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import jade,{jadeOptics} from './index.ts'

test('seeded translucent jade pigment body, sparse threads and correlated depth',()=>{
  const a=jadeOptics(20,true),b=jadeOptics(20,true),c=jadeOptics(21,true),d=jadeOptics(20,false)
  assert.deepEqual(a,b);assert.notDeepEqual(a.body,c.body)
  assert.equal(a.size,128);assert.equal(d.size,256)
  let threads=0,min=255,max=0,average=0,cloudAvg=0,cross=0
  for(let j=0;j<a.size*a.size;j++){
    const i=j*4,o=a.optical[i],r=a.body[i],g=a.body[i+1],bl=a.body[i+2]
    assert.ok(g>bl&&bl>r,'luminous jade-green body')
    assert.ok(r>=115&&g>=191&&bl>=148,'no black veins')
    assert.equal(a.body[i+3],255)
    assert.equal(a.optical[i+1],o);assert.equal(a.optical[i+2],o);assert.equal(a.optical[i+3],255)
    if(a.veins[j]>.08)threads++
    min=Math.min(min,o);max=Math.max(max,o)
    average+=o;cloudAvg+=a.clouds[j];cross+=a.clouds[j]*o
  }
  const n=a.size*a.size
  assert.ok(threads>n*.018&&threads<n*.25,{threads})
  assert.ok(max-min>53,'material has nonuniform optical depth')
  assert.ok(cross/n-average/n*cloudAvg/n>1,'cloud pigment covaries with optical thickness')
})
test('actual compact physical resin, contrast and shared resource ownership',()=>{
  const ctx={mode:'front',width:10,height:6.25,mobile:false,seed:25}
  const desktop=jade.create(ctx),mobile=jade.create({...ctx,mobile:true})
  const lum=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0)
  for(const {surface,edge,ink,accent,background,dispose} of [desktop,mobile]){
    assert.equal(jade.id,'jade-resin');assert.equal(jade.kind,'material')
    assert.ok(surface instanceof THREE.MeshPhysicalMaterial&&edge instanceof THREE.MeshPhysicalMaterial)
    assert.equal(surface.ior,1.52);assert.equal(edge.ior,1.52)
    assert.equal(surface.metalness,0);assert.equal(edge.metalness,0)
    assert.ok(surface.transmission>0&&surface.transmission<.5)
    assert.ok(surface.thickness>0&&surface.attenuationDistance>1&&surface.attenuationColor.g>surface.attenuationColor.r)
    assert.ok(surface.clearcoat>.65&&edge.roughness<surface.roughness)
    assert.equal(surface.map.colorSpace,THREE.SRGBColorSpace);assert.equal(surface.thicknessMap.colorSpace,THREE.NoColorSpace)
    assert.equal(surface.normalMap,null)
    assert.ok((lum(background)+.05)/(lum(ink)+.05)>7)
    assert.ok((lum(background)+.05)/(lum(accent)+.05)>4.5)
    assert.equal(dispose,undefined)
    const resources=new Set([surface,edge,surface.map,surface.thicknessMap])
    let disposed=0;for(const r of resources)r.addEventListener('dispose',()=>disposed++)
    for(const r of resources)r.dispose()
    assert.equal(disposed,4)
  }
  assert.equal(mobile.surface.map.image.width,128);assert.equal(desktop.surface.map.image.width,256)
  assert.ok(mobile.surface.transmission<desktop.surface.transmission)
  assert.equal(mobile.edge.transmission,0);assert.ok(desktop.edge.transmission>.35)
})
