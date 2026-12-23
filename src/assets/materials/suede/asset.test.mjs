import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import suede,{suedeMaps} from './index.ts'

test('seeded short directional suede nap and shallow compressed marks are nonuniform with correlated relief',()=>{
  const a=suedeMaps(27,true),b=suedeMaps(27,true),c=suedeMaps(28,true),d=suedeMaps(27,false),e=suedeMaps(27,true,true)
  assert.deepEqual(a,b);assert.notDeepEqual(a.color,c.color);assert.notDeepEqual(a.color,e.color)
  assert.equal(a.size,128);assert.equal(d.size,256);assert.equal(e.size,64)
  const n=a.size*a.size
  let pressed=0,normalCount=0,lo=255,hi=0,comp=0,relief=0,rough=0,compH=0,compR=0
  for(let k=0;k<n;k++){
    const p=k*4,z=a.compression[k],h=a.height[k],r=a.roughness[p]
    assert.ok(a.color[p]>a.color[p+1]&&a.color[p+1]>a.color[p+2])
    assert.equal(a.normal[p+3],255);assert.equal(a.color[p+3],255)
    assert.ok(r>=180&&r<255);assert.ok(a.normal[p+2]>=246)
    normalCount+=a.normal[p]!==128||a.normal[p+1]!==128;pressed+=z>.18
    lo=Math.min(lo,a.color[p]);hi=Math.max(hi,a.color[p])
    comp+=z;relief+=h;rough+=r;compH+=z*h;compR+=z*r
  }
  assert.ok(normalCount>n*.6,{normalCount,n})
  assert.ok(pressed>n*.025&&pressed<n*.55,{pressed,n})
  assert.ok(hi-lo>28&&hi-lo<85,{lo,hi})
  assert.ok(compH/n-comp/n*relief/n<-.00025)
  assert.ok(compR/n-comp/n*rough/n<-.2)
})
test('soft nonmetal matte PBR face and independently fuzzy edge, readable fallback and core-owned resources',()=>{
  const ctx={mode:'front',width:10,height:6.25,seed:27,mobile:true}
  const m=suede.create(ctx),d=suede.create({...ctx,mobile:false})
  const lum=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)
  for(const {surface:s,edge:e,ink,accent,background,dispose} of [m,d]){
    assert.equal(suede.id,'suede');assert.equal(suede.kind,'material')
    assert.ok(s instanceof THREE.MeshPhysicalMaterial&&e instanceof THREE.MeshPhysicalMaterial)
    assert.equal(s.metalness,0);assert.equal(s.transmission,0);assert.equal(s.clearcoat,0);assert.equal(e.clearcoat,0)
    assert.ok(s.sheen>.45&&s.sheenRoughness>.8)
    assert.ok(e.sheen>0&&e.sheen<s.sheen)
    assert.notEqual(s.map,e.map);assert.equal(s.map.colorSpace,THREE.SRGBColorSpace)
    assert.equal(s.normalMap.colorSpace,THREE.NoColorSpace);assert.equal(dispose,undefined)
    assert.ok((lum(background)+.05)/(lum(ink)+.05)>6)
    assert.ok((lum(background)+.05)/(lum(accent)+.05)>4.5)
    const resources=new Set([s,e,s.map,s.roughnessMap,s.normalMap,e.map,e.roughnessMap,e.normalMap]);let count=0
    for(const x of resources)x.addEventListener('dispose',()=>count++)
    for(const x of resources)x.dispose();assert.equal(count,8)
    assert.equal(s.map.minFilter,THREE.LinearMipmapLinearFilter)
  }
  assert.equal(m.surface.map.image.width,128);assert.equal(d.surface.map.image.width,256)
  assert.equal(m.edge.map.image.width,64);assert.equal(d.edge.map.image.width,128)
})
