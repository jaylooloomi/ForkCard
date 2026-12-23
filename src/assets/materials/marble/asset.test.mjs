import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import marble,{marbleMaps} from './index.ts'

test('seeded branching mineral fields retain generous ivory field and correlated polish',()=>{
  const a=marbleMaps(77,true),b=marbleMaps(77,true),c=marbleMaps(78,true),d=marbleMaps(77,false)
  assert.deepEqual(a,b);assert.notDeepEqual(a.color,c.color)
  assert.equal(a.size,128);assert.equal(d.size,256)
  const n=a.size*a.size
  let count=0,ivory=0,normalChanged=0,sum=0,sumR=0,sumVR=0,min=255,max=0
  for(let j=0;j<n;j++){
    const i=j*4,v=a.veinField[j],r=a.roughness[i]
    assert.ok(a.color[i]>=100&&a.color[i]<=255)
    assert.equal(a.color[i+3],255);assert.equal(a.roughness[i+3],255);assert.equal(a.normal[i+3],255)
    assert.equal(a.roughness[i+1],r);assert.equal(a.roughness[i+2],r)
    assert.ok(a.normal[i+2]>=253)
    count+=v>.22;ivory+=a.color[i]>225
    if(a.normal[i]!==128||a.normal[i+1]!==128)normalChanged++
    min=Math.min(min,a.color[i]);max=Math.max(max,a.color[i]);sum+=v;sumR+=r;sumVR+=v*r
  }
  assert.ok(count>n*.025&&count<n*.30,{count,n})
  assert.ok(ivory>n*.60,{ivory,n})
  assert.ok(max-min>62)
  assert.ok(sumVR/n-sum/n*sumR/n>.25)
  assert.ok(normalChanged>n*.08)
})
test('actual Three.js honed stone and polished bevel, contrast and disposal ownership',()=>{
  const ctx={mode:'front',width:10,height:6.25,mobile:false,seed:12},m=marble.create({...ctx,mobile:true}),d=marble.create(ctx)
  const lum=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)
  for(const {surface,edge,ink,accent,background,dispose} of [m,d]){
    assert.equal(marble.kind,'material');assert.equal(marble.id,'marble')
    assert.ok(surface instanceof THREE.MeshPhysicalMaterial&&edge instanceof THREE.MeshPhysicalMaterial)
    assert.equal(surface.metalness,0);assert.equal(edge.metalness,0)
    assert.equal(surface.transmission,0);assert.equal(edge.transmission,0)
    assert.ok(surface.roughness>.6&&edge.roughness<surface.roughness)
    assert.ok(edge.clearcoat>surface.clearcoat)
    assert.equal(surface.map,edge.map);assert.equal(surface.roughnessMap,edge.roughnessMap)
    assert.equal(surface.normalMap,edge.normalMap);assert.equal(surface.envMap,edge.envMap)
    assert.equal(surface.map.colorSpace,THREE.SRGBColorSpace);assert.equal(surface.normalMap.colorSpace,THREE.NoColorSpace)
    assert.ok((lum(background)+.05)/(lum(ink)+.05)>7)
    assert.ok((lum(background)+.05)/(lum(accent)+.05)>4.5)
    assert.equal(dispose,undefined)
    const resources=new Set([surface,edge,surface.map,surface.roughnessMap,surface.normalMap,surface.envMap]);let count=0
    for(const r of resources)r.addEventListener('dispose',()=>count++)
    for(const r of resources)r.dispose()
    assert.equal(count,6)
  }
  assert.equal(m.surface.map.image.width,128);assert.equal(d.surface.map.image.width,256)
})
