import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import terracotta,{terracottaMaps} from './index.ts'

test('original fired-clay maps: ordered temperament, porous relief, firing and seed',()=>{
  const a=terracottaMaps(40,true),repeat=terracottaMaps(40,true),different=terracottaMaps(41,true),desk=terracottaMaps(40,false),cut=terracottaMaps(40,true,true)
  assert.deepEqual(a,repeat);assert.notDeepEqual(a.body,different.body);assert.equal(a.size,128);assert.equal(desk.size,256);assert.equal(cut.size,64)
  let pores=0,temper=0,changedNormals=0,lo=255,hi=0
  let pSum=0,hSum=0,rSum=0,phSum=0,prSum=0
  const N=a.size*a.size
  for(let i=0;i<N;i++){
    const p=i*4,pore=a.porosity[i],mineral=a.temperField[i],h=a.height[i],r=a.rough[p]
    for(const map of [a.body,a.rough,a.normal])assert.equal(map[p+3],255)
    assert.ok(a.body[p]>a.body[p+1]&&a.body[p+1]>a.body[p+2])
    assert.ok(r>=184 && r<=255)
    if(pore>.05)pores++
    if(mineral>.1)temper++
    if(Math.abs(a.normal[p]-128)>2||Math.abs(a.normal[p+1]-128)>2)changedNormals++
    lo=Math.min(lo,a.body[p]);hi=Math.max(hi,a.body[p])
    pSum+=pore;hSum+=h;rSum+=r;phSum+=pore*h;prSum+=pore*r
  }
  assert.ok(pores>50&&pores<N*.2,{pores,N})
  assert.ok(temper>3&&temper<N*.08,{temper,N})
  assert.ok(changedNormals>100)
  assert.ok(hi-lo>25)
  assert.ok(phSum/N-pSum*hSum/N/N<0,'porosity correlates with depression')
  assert.ok(prSum/N-pSum*rSum/N/N>0,'porosity correlates with roughness')
})
const lum=rgb=>rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,n,i)=>a+n*[.2126,.7152,.0722][i],0)
const rgb=h=>h.slice(1).match(/../g).map(a=>parseInt(a,16))
test('actual unglazed physical Three.js matte dielectric, contrast, bounded maps, disposal',()=>{
  for(const mobile of [true,false]){
    const m=terracotta.create({mode:'front',width:10,height:6.25,seed:40,mobile}),s=m.surface,e=m.edge
    assert.equal(terracotta.id,'terracotta');assert.equal(terracotta.kind,'material')
    assert.ok(s instanceof THREE.MeshPhysicalMaterial&&e instanceof THREE.MeshPhysicalMaterial)
    for(const mat of [s,e]){
      assert.equal(mat.metalness,0);assert.equal(mat.transmission,0);assert.equal(mat.clearcoat,0)
      assert.equal(mat.roughness,1);assert.ok(mat.specularIntensity<.5);assert.equal(mat.map.colorSpace,THREE.SRGBColorSpace)
      assert.equal(mat.normalMap.colorSpace,THREE.NoColorSpace);assert.equal(mat.roughnessMap.colorSpace,THREE.NoColorSpace)
    }
    assert.equal(s.map.image.width,mobile?128:256);assert.equal(e.map.image.width,mobile?64:128)
    const bytes=s.map.image.data,ink=lum(rgb(m.ink))
    for(let i=0;i<bytes.length;i+=4)assert.ok((ink+.05)/(lum([bytes[i],bytes[i+1],bytes[i+2]])+.05)>4.5)
    assert.ok((ink+.05)/(lum(rgb(m.background))+.05)>7)
    assert.ok((lum(rgb(m.accent))+.05)/(lum(rgb(m.background))+.05)>4.5)
    const resources=new Set([s,e,s.map,e.map,s.normalMap,e.normalMap,s.roughnessMap,e.roughnessMap])
    assert.equal(resources.size,8);let count=0
    for(const r of resources)r.addEventListener('dispose',()=>count++)
    for(const r of resources)r.dispose()
    assert.equal(count,8);assert.equal(m.dispose,undefined)
  }
})
