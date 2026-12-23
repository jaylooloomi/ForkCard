import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import rubber,{rubberMaps,rubberField} from './index.ts'
import {disposeArt} from '../../runtime.ts'

const lum=(r,g,b)=>[r,g,b].map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)
const fromHex=h=>lum(...h.slice(1).match(/../g).map(x=>parseInt(x,16)))
test('cross-diagonal molded low-relief grip, smoother cut edge and coherent seeded data maps',()=>{
  const a=rubberMaps(43,true),b=rubberMaps(43,true),c=rubberMaps(44,true),e=rubberMaps(43,true,true),d=rubberMaps(43,false)
  assert.deepEqual(a,b);assert.notDeepEqual(a.normal,c.normal);assert.notDeepEqual(a.color,c.color)
  assert.equal(a.size,128);assert.equal(e.size,64);assert.equal(d.size,256)
  // Intersection of both diagonal grooves remains low; midpoint of both diamonds raised.
  let grooves=0,treads=0
  for(let i=1;i<15;i++)for(let j=-6;j<7;j++){
    const u=(i+j)/16,v=(i-j)/16
    if(u<.02||u>.96||v<.02||v>.96)continue
    const base=rubberField(u,v,43)
    const raised=rubberField(u+1/16,v,43)
    assert.ok(base.relief<.04);assert.ok(raised.relief>.94)
    assert.ok(raised.h-base.h>.35);assert.ok(raised.rough<base.rough-.08)
    grooves++;treads++
  }
  assert.ok(grooves>25&&treads===grooves)
  let min=255,max=0,lo=255,hi=0,normal=0,top=0,channel=0
  for(let k=0;k<a.heights.length;k++){
    const i=k*4,r=a.color[i],g=a.color[i+1],bl=a.color[i+2]
    assert.ok((lum(242,242,238)+.05)/(lum(r,g,bl)+.05)>7)
    assert.ok(a.normal[i+2]>215&&a.normal[i+3]===255)
    assert.equal(a.color[i+3],255);assert.equal(a.roughness[i+3],255)
    normal+=a.normal[i]!==128||a.normal[i+1]!==128
    min=Math.min(min,r);max=Math.max(max,r);lo=Math.min(lo,a.roughness[i]);hi=Math.max(hi,a.roughness[i])
    if(a.reliefs[k]>.8)top++;if(a.reliefs[k]<.08)channel++
  }
  assert.ok(top>2000&&channel>500)
  assert.ok(min>=20&&max<=52&&max-min>10);assert.ok(hi-lo>20&&lo>200&&hi<250);assert.ok(normal>5000)
  // The side has a single broad rounded face, not repeated face tread or paper layering.
  for(const u of [.1,.44,.85]){
    assert.ok(rubberField(u,.5,43,true).h>rubberField(u,0,43,true).h+.1)
    assert.ok(rubberField(u,.5,43,true).shade>rubberField(u,0,43,true).shade+10)
  }
})
test('opaque physically plausible rubber material and map/disposal budget',()=>{
  const ctx={mode:'front',width:10,height:6.25,seed:43,mobile:true}
  for(const instance of [rubber.create(ctx),rubber.create({...ctx,mobile:false,mode:'back'})]){
    const {surface:s,edge:e}=instance
    assert.equal(rubber.kind,'material');assert.equal(rubber.id,'rubber')
    assert.ok(s instanceof THREE.MeshPhysicalMaterial && e instanceof THREE.MeshPhysicalMaterial)
    assert.equal(s.metalness,0);assert.equal(s.transmission,0);assert.equal(s.clearcoat,0)
    assert.ok(s.specularIntensity<.3&&s.sheen<.1);assert.equal(s.roughness,1)
    assert.notEqual(s.map,e.map);assert.equal(s.map.colorSpace,THREE.SRGBColorSpace);assert.equal(s.normalMap.colorSpace,THREE.NoColorSpace)
    assert.ok((fromHex(instance.ink)+.05)/(fromHex(instance.background)+.05)>10)
    assert.ok((fromHex(instance.accent)+.05)/(fromHex(instance.background)+.05)>7)
    assert.equal(instance.dispose,undefined)
    const owned=[s,e,s.map,e.map,s.normalMap,e.normalMap,s.roughnessMap,e.roughnessMap]
    if(s.map.image.width===128)assert.equal(owned.slice(2).reduce((n,t)=>n+t.image.data.byteLength,0),245760)
    const visits=new Map()
    for(const obj of owned)obj.addEventListener('dispose',()=>visits.set(obj,(visits.get(obj)||0)+1))
    disposeArt(new THREE.Group(),[s,e])
    assert.equal(visits.size,8);assert.ok([...visits.values()].every(v=>v===1))
  }
})
