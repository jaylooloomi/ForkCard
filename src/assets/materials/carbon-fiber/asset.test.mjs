import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import carbon,{carbonMaps} from './index.ts'
const lum=(r,g,b)=>[r,g,b].map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0)
const hex=s=>lum(...s.slice(1).match(/../g).map(x=>parseInt(x,16)))
test('true 2-over-2 carbon tow weave, directional fibres, resin relief and seed',()=>{
  const a=carbonMaps(41,true),b=carbonMaps(41,true),c=carbonMaps(42,true)
  assert.deepEqual(a,b);assert.notDeepEqual(a.color,c.color);assert.equal(a.size,256);assert.equal(carbonMaps(41,false).size,512)
  let w=0,f=0,relief=0,normals=0,gutters=0
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    const i=(y*16+8)*256+x*16+8,j=i*4,e=((x-y)&3)<2?1:2
    assert.equal(a.crossing[i],1);assert.equal(a.top[i],e)
    assert.equal(a.anisotropy[j],e===2?255:128);assert.equal(a.anisotropy[j+1],e===1?255:128);assert.equal(a.anisotropy[j+2],222)
    e===1?w++:f++;relief+=a.height[i]
  }
  assert.equal(w,128);assert.equal(f,128);assert.ok(relief/256>.17)
  for(let i=0;i<a.height.length;i++){
    if(a.top[i]===0)gutters++
    if(Math.hypot(a.normal[i*4]-128,a.normal[i*4+1]-128)>5)normals++
    assert.ok(Number.isFinite(a.height[i]))
    for(const d of [a.color,a.normal,a.rough,a.anisotropy])assert.equal(d[i*4+3],255)
  }
  assert.ok(gutters>150);assert.ok(normals>a.height.length*.22)
})
test('physical clear-coated carbon with directional map, edge lamination and resource ownership',()=>{
  for(const mobile of [true,false]){
    const {surface,edge,ink,accent,background,dispose}=carbon.create({mode:'front',width:6.25,height:10,seed:41,mobile})
    assert.ok(surface instanceof THREE.MeshPhysicalMaterial&&edge instanceof THREE.MeshPhysicalMaterial)
    assert.equal(surface.anisotropy,.76);assert.equal(surface.clearcoat,.83);assert.equal(surface.ior,1.53);assert.ok(surface.metalness<.5)
    assert.equal(surface.map.image.width,mobile?256:512);assert.equal(edge.map.image.width,mobile?64:128)
    assert.equal(surface.anisotropyMap.colorSpace,THREE.NoColorSpace);assert.equal(surface.map.colorSpace,THREE.SRGBColorSpace)
    assert.equal(surface.envMap,edge.envMap);assert.equal(surface.envMap.mapping,THREE.EquirectangularReflectionMapping)
    assert.ok((hex(ink)+.05)/(hex(background)+.05)>10);assert.ok((hex(accent)+.05)/(hex(background)+.05)>7)
    const d=surface.map.image.data
    for(let i=0;i<d.length;i+=4)assert.ok((hex(ink)+.05)/(lum(d[i],d[i+1],d[i+2])+.05)>=7)
    assert.equal(dispose,undefined)
    const resources=new Set([surface,edge,surface.map,surface.normalMap,surface.roughnessMap,surface.anisotropyMap,surface.envMap,edge.map,edge.bumpMap])
    let count=0
    for(const r of resources)r.addEventListener('dispose',()=>count++)
    for(const r of resources)r.dispose()
    assert.equal(count,9)
  }
})

