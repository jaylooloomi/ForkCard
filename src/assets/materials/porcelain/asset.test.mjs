import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import porcelain,{porcelainMaps} from './index.ts'

test('dense bone body, sparse pinholes and coherent physical relief',()=>{
  const a=porcelainMaps(92,true),b=porcelainMaps(92,true),c=porcelainMaps(93,true),d=porcelainMaps(92,false),edge=porcelainMaps(92,true,true)
  assert.deepEqual(a,b);assert.notDeepEqual(a.body,c.body)
  assert.equal(a.size,128);assert.equal(d.size,256);assert.equal(edge.size,64)
  let pores=0,hi=0,lo=255,sumPore=0,sumH=0,sumR=0,covH=0,covR=0
  const total=a.size*a.size
  for(let k=0;k<total;k++){
    const i=k*4,p=a.pinholes[k],r=a.rough[i],h=a.height[k]
    assert.ok(a.body[i]>=234&&a.body[i]<255)
    assert.ok(a.body[i]>a.body[i+2])
    assert.equal(a.body[i+3],255);assert.equal(a.normal[i+3],255);assert.equal(a.rough[i+3],255)
    assert.ok(a.normal[i+2]>=252)
    if(p>.08)pores++
    hi=Math.max(hi,r);lo=Math.min(lo,r)
    sumPore+=p;sumH+=h;sumR+=r;covH+=h*p;covR+=r*p
  }
  assert.ok(pores>5&&pores<total*.025,{pores,total})
  assert.ok(hi-lo>7)
  assert.ok(covH/total-(sumPore/total)*(sumH/total)<0,'pore strength depresses height')
  assert.ok(covR/total-(sumPore/total)*(sumR/total)>0,'pore strength increases roughness')
  assert.ok(edge.rough[0]>a.rough[0]+70)
})
const lum=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,n,i)=>a+n*[.2126,.7152,.0722][i],0)
const rgb=h=>h.slice(1).match(/../g).map(a=>parseInt(a,16))
test('actual opaque physical ceramic, bounded maps, contrast and unique disposal',()=>{
  const ctx={mode:'front',width:10,height:6.25,seed:38,mobile:false}
  for(const mobile of [true,false]){
    const m=porcelain.create({...ctx,mobile}),s=m.surface,e=m.edge
    assert.equal(porcelain.id,'porcelain');assert.equal(porcelain.kind,'material')
    assert.ok(s instanceof THREE.MeshPhysicalMaterial&&e instanceof THREE.MeshPhysicalMaterial)
    assert.equal(s.metalness,0);assert.equal(e.metalness,0)
    assert.equal(s.transmission,0);assert.equal(e.transmission,0)
    assert.ok(s.clearcoat>0&&s.clearcoat<.5&&e.clearcoat===0)
    assert.ok(s.roughness<e.roughness)
    assert.equal(s.map.colorSpace,THREE.SRGBColorSpace);assert.equal(e.map.colorSpace,THREE.SRGBColorSpace)
    assert.equal(s.normalMap.colorSpace,THREE.NoColorSpace);assert.equal(s.roughnessMap.colorSpace,THREE.NoColorSpace)
    assert.equal(s.map.image.width,mobile?128:256);assert.equal(e.map.image.width,mobile?64:128)
    assert.notEqual(s.map,e.map)
    assert.ok((lum(rgb(m.background))+.05)/(lum(rgb(m.ink))+.05)>7)
    assert.ok((lum(rgb(m.background))+.05)/(lum(rgb(m.accent))+.05)>4.5)
    const bytes=s.map.image.data,ink=lum(rgb(m.ink))
    for(let i=0;i<bytes.length;i+=4)assert.ok((lum([bytes[i],bytes[i+1],bytes[i+2]])+.05)/(ink+.05)>7)
    const resources=new Set([s,e,s.map,e.map,s.normalMap,e.normalMap,s.roughnessMap,e.roughnessMap])
    assert.equal(resources.size,8);let count=0
    for(const r of resources)r.addEventListener('dispose',()=>count++)
    for(const r of resources)r.dispose()
    assert.equal(count,8);assert.equal(m.dispose,undefined)
  }
})
