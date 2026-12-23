import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import sandstone,{sandstoneMaps} from './index.ts'
const lum=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,n,i)=>a+n*[.2126,.7152,.0722][i],0)
const rgb=h=>h.slice(1).match(/../g).map(v=>parseInt(v,16))
test('original sandstone bedding and correlated grains/pores, deterministic layered cut edge',()=>{
  const a=sandstoneMaps(49,true),b=sandstoneMaps(49,true),c=sandstoneMaps(50,true),d=sandstoneMaps(49,false),e=sandstoneMaps(49,true,true)
  assert.deepEqual(a,b);assert.notDeepEqual(a.body,c.body)
  assert.equal(a.size,128);assert.equal(d.size,256);assert.equal(e.size,64)
  const n=a.size*a.size
  let variationX=0,variationY=0,poreCount=0,normalCount=0,sumP=0,sumH=0,sumPH=0
  for(let y=0;y<a.size;y++)for(let x=0;x<a.size;x++){
    const k=y*a.size+x,i=k*4,p=a.pores[k],h=a.height[k]
    assert.equal(a.body[i+3],255);assert.equal(a.rough[i+3],255);assert.equal(a.normal[i+3],255)
    assert.ok(a.rough[i]>=185&&a.rough[i]<=255)
    if(x>0)variationX+=Math.abs(a.strata[k]-a.strata[k-1])
    if(y>0)variationY+=Math.abs(a.strata[k]-a.strata[k-a.size])
    poreCount+=p>.08?1:0;normalCount+=Math.abs(a.normal[i]-128)>2||Math.abs(a.normal[i+1]-128)>2?1:0
    sumP+=p;sumH+=h;sumPH+=p*h
  }
  assert.ok(variationY>variationX*2.5,{variationX,variationY})
  assert.ok(poreCount>100&&poreCount<n*.55,{poreCount});assert.ok(normalCount>500)
  assert.ok(sumPH/n-(sumP/n)*(sumH/n)<0)
  assert.ok(e.rough.reduce((s,x,k)=>s+(k%4===0?x:0),0)/(e.size**2)>a.rough.reduce((s,x,k)=>s+(k%4===0?x:0),0)/n)
})
test('actual Three dielectric, linear texture channels, contrast, mobile maps and core-owned disposal',()=>{
  for(const mobile of [true,false]){
    const m=sandstone.create({mode:'front',width:10,height:6.25,mobile,seed:49}),s=m.surface,e=m.edge
    assert.equal(sandstone.id,'sandstone');assert.equal(sandstone.kind,'material')
    for(const mat of [s,e]){
      assert.ok(mat instanceof THREE.MeshPhysicalMaterial);assert.equal(mat.metalness,0);assert.equal(mat.clearcoat,0);assert.equal(mat.transmission,0);assert.equal(mat.roughness,1)
      assert.equal(mat.map.colorSpace,THREE.SRGBColorSpace);assert.equal(mat.roughnessMap.colorSpace,THREE.NoColorSpace);assert.equal(mat.normalMap.colorSpace,THREE.NoColorSpace)
    }
    assert.equal(s.map.image.width,mobile?128:256);assert.equal(e.map.image.width,mobile?64:128)
    const ink=lum(rgb(m.ink)),bg=lum(rgb(m.background)),src=s.map.image.data
    assert.ok((bg+.05)/(ink+.05)>7);assert.ok((bg+.05)/(lum(rgb(m.accent))+.05)>4.5)
    for(let i=0;i<src.length;i+=4)assert.ok((lum([src[i],src[i+1],src[i+2]])+.05)/(ink+.05)>4.5)
    const resources=new Set([s,e,s.map,e.map,s.normalMap,e.normalMap,s.roughnessMap,e.roughnessMap])
    const bytes=[...resources].filter(x=>x.isTexture).reduce((t,x)=>t+x.image.data.byteLength,0)
    if(mobile)assert.ok(bytes<=250*1024)
    assert.equal(resources.size,8);let count=0
    for(const r of resources)r.addEventListener('dispose',()=>count++)
    for(const r of resources)r.dispose()
    assert.equal(count,8);assert.equal(m.dispose,undefined)
  }
})
