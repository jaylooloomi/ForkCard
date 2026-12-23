import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { disposeArt } from '../../runtime.ts'
import blackenedSteel,{blackenedSteelPixels} from './index.ts'

test('blackened steel has repeatable spatially correlated oxide and abrasion maps',()=>{
  const a=blackenedSteelPixels(22,true),b=blackenedSteelPixels(22,true),c=blackenedSteelPixels(23,true)
  assert.deepEqual(a,b)
  assert.notDeepEqual(a.albedo,c.albedo)
  const desktop=blackenedSteelPixels(22,false)
  assert.deepEqual([a.width,a.height,desktop.width,desktop.height],[128,128,256,256])
  let min=255,max=0,rr=0,mm=0,mean=0
  for(let i=0;i<a.albedo.length;i+=4){
    assert.equal(a.albedo[i+3],255)
    min=Math.min(min,a.albedo[i]); max=Math.max(max,a.albedo[i])
    mean+=a.albedo[i];rr+=a.roughness[i]; mm+=a.metalness[i]
    assert.ok(a.normal[i+2]>245)
  }
  const pixels=a.width*a.height
  mean/=pixels;rr/=pixels;mm/=pixels
  let covR=0,covM=0
  for(let i=0;i<a.albedo.length;i+=4){
    covR+=(a.albedo[i]-mean)*(a.roughness[i]-rr)
    covM+=(a.albedo[i]-mean)*(a.metalness[i]-mm)
  }
  assert.ok(max-min>35 && mean>60 && mean<110)
  assert.ok(covR<0,'darker oxide is rougher')
  assert.ok(covM>0,'darker oxide is less metallic than exposed steel')
})
test('material is a distinct physical metallic surface with safe texture budget and readable ink',()=>{
  const m=blackenedSteel.create({mode:'back',width:10,height:6.25,seed:22,mobile:true})
  const {surface,edge}=m
  assert.ok(surface instanceof THREE.MeshPhysicalMaterial)
  assert.ok(edge instanceof THREE.MeshPhysicalMaterial)
  assert.ok(surface.metalness>.9 && surface.roughness>.6 && edge.roughness<surface.roughness)
  const maps=[surface.map,surface.roughnessMap,surface.metalnessMap,surface.normalMap,surface.envMap]
  assert.ok(maps.every(t=>t instanceof THREE.DataTexture))
  assert.equal(surface.map.colorSpace,THREE.SRGBColorSpace)
  assert.equal(surface.metalnessMap.colorSpace,THREE.NoColorSpace)
  assert.equal(surface.normalMap.colorSpace,THREE.NoColorSpace)
  assert.equal(surface.envMap.mapping,THREE.EquirectangularReflectionMapping)
  assert.equal(edge.envMap,surface.envMap)
  assert.ok(maps.reduce((n,t)=>n+t.image.data.byteLength,0) < 350000)
  const luminance=(hex)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
    .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    .reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0)
  assert.ok((luminance(m.ink)+.05)/(luminance(m.background)+.05)>7)
  const disposed = new Map()
  for(const t of maps)t.addEventListener('dispose',()=>disposed.set(t,(disposed.get(t)||0)+1))
  disposeArt(new THREE.Group(),[surface,edge])
  assert.deepEqual([...disposed.values()],[1,1,1,1,1])
})
