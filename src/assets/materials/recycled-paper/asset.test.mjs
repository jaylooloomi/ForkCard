import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import recycledPaper,{recycledPaperMaps} from './index.ts'
const lum=(rgb)=>rgb.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)
const hex=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16))
test('recycled pulp has deterministic overlapping long/short fibres, all ink remnants and distinct laminated edge',()=>{
  const a=recycledPaperMaps(32,true),b=recycledPaperMaps(32,true),c=recycledPaperMaps(33,true),d=recycledPaperMaps(32,false),e=recycledPaperMaps(32,true,true)
  assert.deepEqual(a,b);assert.notDeepEqual(a.color,c.color)
  assert.notDeepEqual(a.color,e.color);assert.notDeepEqual(a.normal,e.normal)
  assert.equal(a.size,128);assert.equal(d.size,256);assert.equal(e.size,64)
  assert.ok(a.longFibres>200&&a.shortFibres>1000)
  assert.ok(a.pigmentCounts.every(x=>x>10))
  let fibreCount=0,inkCount=0,normalCount=0,lo=255,hi=0,fs=0,rs=0,fr=0
  const n=a.size*a.size
  for(let k=0;k<n;k++){
    const p=k*4,f=a.fibres[k],r=a.roughness[p],inc=a.inclusions[k]
    fibreCount+=f>.12;inkCount+=inc>.2;normalCount+=a.normal[p]!==128||a.normal[p+1]!==128
    lo=Math.min(lo,a.color[p]);hi=Math.max(hi,a.color[p])
    assert.ok(r>205);assert.equal(a.color[p+3],255)
    fs+=f;rs+=r;fr+=f*r
  }
  assert.ok(fibreCount>n*.18&&fibreCount<n*.97,{fibreCount,n})
  assert.ok(inkCount>n*.004&&inkCount<n*.25,{inkCount,n})
  assert.ok(normalCount>n*.25);assert.ok(hi-lo>28)
  assert.ok(fr/n-fs/n*rs/n>.04)
})
test('real matte dielectric, source-map contrast, mobile and desktop budgets, core disposal',()=>{
  for(const mobile of [true,false]){
    const m=recycledPaper.create({mode:'front',width:10,height:6.25,seed:32,mobile})
    const s=m.surface,e=m.edge
    assert.equal(recycledPaper.id,'recycled-paper');assert.equal(recycledPaper.kind,'material')
    assert.ok(s instanceof THREE.MeshPhysicalMaterial&&e instanceof THREE.MeshPhysicalMaterial)
    assert.equal(s.metalness,0);assert.equal(s.transmission,0);assert.equal(s.clearcoat,0);assert.ok(s.sheen>0)
    assert.ok(s.specularIntensity<.35)
    assert.equal(s.map.colorSpace,THREE.SRGBColorSpace);assert.equal(s.normalMap.colorSpace,THREE.NoColorSpace)
    assert.notEqual(s.map,e.map)
    assert.equal(s.map.image.width,mobile?128:256);assert.equal(e.map.image.width,mobile?64:128)
    const l=lum(hex(m.ink)), bg=lum(hex(m.background))
    assert.ok((bg+.05)/(l+.05)>7)
    const data=s.map.image.data
    let contrast=Infinity
    for(let p=0;p<data.length;p+=4)contrast=Math.min(contrast,(lum([data[p],data[p+1],data[p+2]])+.05)/(l+.05))
    assert.ok(contrast>4.5,{contrast})
    const resources=new Set([s,e,s.map,s.roughnessMap,s.normalMap,e.map,e.roughnessMap,e.normalMap])
    let count=0;for(const o of resources)o.addEventListener('dispose',()=>count++)
    assert.equal(m.dispose,undefined)
    for(const o of resources)o.dispose();assert.equal(count,8)
  }
})
