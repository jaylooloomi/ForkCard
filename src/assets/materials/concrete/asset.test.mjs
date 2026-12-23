import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import concrete,{concreteMaps} from './index.ts'
const lum=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,n,i)=>a+n*[.2126,.7152,.0722][i],0)
const rgb=h=>h.slice(1).match(/../g).map(v=>parseInt(v,16))
test('concrete original deterministic mottling, air voids, mineral flecks and correlated microstructure',()=>{
  const a=concreteMaps(48,true),b=concreteMaps(48,true),c=concreteMaps(49,true),d=concreteMaps(48,false),cut=concreteMaps(48,true,true)
  assert.deepEqual(a,b);assert.notDeepEqual(a.body,c.body)
  assert.equal(a.size,128);assert.equal(d.size,256);assert.equal(cut.size,64)
  const n=a.size*a.size
  let vcount=0,acount=0,changed=0,lo=255,hi=0,sumV=0,sumR=0,sumH=0,sumVR=0,sumVH=0
  for(let k=0;k<n;k++){
    const i=k*4,v=a.voids[k],m=a.aggregate[k],r=a.rough[i],h=a.height[k]
    assert.equal(a.body[i+3],255);assert.equal(a.rough[i+3],255);assert.equal(a.normal[i+3],255)
    assert.ok(r>=170&&r<=255)
    vcount+=v>.07?1:0;acount+=m>.07?1:0
    changed+=Math.abs(a.normal[i]-128)>2||Math.abs(a.normal[i+1]-128)>2?1:0
    sumV+=v;sumR+=r;sumH+=h;sumVR+=v*r;sumVH+=v*h
    lo=Math.min(lo,a.body[i]);hi=Math.max(hi,a.body[i])
  }
  assert.ok(vcount>30&&vcount<n*.15,{vcount});assert.ok(acount>15&&acount<n*.15,{acount});assert.ok(changed>100)
  assert.ok(hi-lo>32);assert.ok(sumVH/n-(sumV/n)*(sumH/n)<0);assert.ok(sumVR/n-(sumV/n)*(sumR/n)>0)
  assert.notDeepEqual(a.body.slice(0,100),cut.body.slice(0,100));assert.ok(cut.rough.reduce((s,x,k)=>s+(k%4===0?x:0),0)/(cut.size**2)>a.rough.reduce((s,x,k)=>s+(k%4===0?x:0),0)/n)
})
test('real Three physical cement, correct linear texture channels, contrast, bounded mobile maps and disposal',()=>{
  for(const mobile of [true,false]){
    const m=concrete.create({mode:'front',width:10,height:6.25,mobile,seed:48}),s=m.surface,e=m.edge
    assert.equal(concrete.id,'concrete');assert.equal(concrete.kind,'material')
    for(const mat of [s,e]){
      assert.ok(mat instanceof THREE.MeshPhysicalMaterial);assert.equal(mat.metalness,0);assert.equal(mat.clearcoat,0);assert.equal(mat.transmission,0);assert.equal(mat.roughness,1)
      assert.equal(mat.map.colorSpace,THREE.SRGBColorSpace);assert.equal(mat.roughnessMap.colorSpace,THREE.NoColorSpace);assert.equal(mat.normalMap.colorSpace,THREE.NoColorSpace);assert.ok(mat.specularIntensity<.5)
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
