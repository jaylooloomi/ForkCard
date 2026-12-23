import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import ceramic,{ceramicMaps} from './index.ts'

test('warped seed-dependent fine crazing, glaze pooling, and distinct warm bisque',()=>{
  const a=ceramicMaps(42,true),b=ceramicMaps(42,true),c=ceramicMaps(43,true),d=ceramicMaps(42,false),edge=ceramicMaps(42,true,true)
  assert.deepEqual(a,b);assert.notDeepEqual(a.body,c.body)
  assert.equal(a.size,128);assert.equal(d.size,256);assert.equal(edge.size,64)
  let crazed=0,pools=0,roughLo=255,roughHi=0,cov=0,sa=0,sb=0
  for(let k=0;k<a.size*a.size;k++){
    const i=k*4,r=a.rough[i],fracture=a.cracks[k],pooled=a.pool[k]
    assert.ok(a.body[i+1]>a.body[i]);assert.ok(a.body[i+2]>a.body[i])
    assert.equal(a.body[i+3],255);assert.equal(a.normal[i+3],255);assert.equal(a.rough[i+3],255)
    assert.ok(a.normal[i+2]>=252)
    if(fracture>.25)crazed++
    if(pooled>.4)pools++
    roughLo=Math.min(roughLo,r);roughHi=Math.max(roughHi,r)
    sa+=pooled;sb+=r;cov+=pooled*r
  }
  const total=a.size*a.size
  assert.ok(crazed>total*.02&&crazed<total*.4,{crazed,total})
  assert.ok(pools>0)
  assert.ok(roughHi-roughLo>=15)
  assert.ok(cov/total-(sa/total)*(sb/total)<0,'pools produce smoother glaze')
  assert.ok(edge.body[0]>edge.body[1]&&edge.body[1]>edge.body[2])
  assert.ok(edge.rough[0]>a.rough[0]+75)
})
const lum=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,n,i)=>a+n*[.2126,.7152,.0722][i],0)
const rgb=h=>h.slice(1).match(/../g).map(a=>parseInt(a,16))
test('actual vitreous dielectric, mobile maps, contrast and unique disposal',()=>{
  for(const mobile of [true,false]){
    const m=ceramic.create({mode:'front',width:10,height:6.25,seed:39,mobile}),s=m.surface,e=m.edge
    assert.equal(ceramic.id,'glazed-ceramic');assert.equal(ceramic.kind,'material')
    assert.ok(s instanceof THREE.MeshPhysicalMaterial&&e instanceof THREE.MeshPhysicalMaterial)
    assert.equal(s.metalness,0);assert.equal(e.metalness,0)
    assert.equal(s.transmission,0);assert.equal(e.transmission,0)
    assert.ok(s.clearcoat>=.8&&s.clearcoatRoughness<=.2&&e.clearcoat===0)
    assert.equal(s.map.colorSpace,THREE.SRGBColorSpace);assert.equal(e.map.colorSpace,THREE.SRGBColorSpace)
    assert.equal(s.normalMap.colorSpace,THREE.NoColorSpace);assert.equal(s.roughnessMap.colorSpace,THREE.NoColorSpace)
    assert.equal(s.map.image.width,mobile?128:256);assert.equal(e.map.image.width,mobile?64:128)
    assert.notEqual(s.map,e.map)
    assert.ok((lum(rgb(m.background))+.05)/(lum(rgb(m.ink))+.05)>7)
    assert.ok((lum(rgb(m.background))+.05)/(lum(rgb(m.accent))+.05)>4.5)
    const bytes=s.map.image.data,ink=lum(rgb(m.ink))
    for(let i=0;i<bytes.length;i+=4)assert.ok((lum([bytes[i],bytes[i+1],bytes[i+2]])+.05)/(ink+.05)>4.5)
    const resources=new Set([s,e,s.map,e.map,s.normalMap,e.normalMap,s.roughnessMap,e.roughnessMap])
    assert.equal(resources.size,8);let count=0
    for(const r of resources)r.addEventListener('dispose',()=>count++)
    for(const r of resources)r.dispose()
    assert.equal(count,8);assert.equal(m.dispose,undefined)
  }
})
