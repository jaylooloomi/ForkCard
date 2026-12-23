import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import kraft,{kraftMaps} from './index.ts'
const lum=(r,g,b)=>[r,g,b].map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)
test('seeded kraft has short fiber microrelief, sparse fragments, distinct compressed cut-edge and real color variation',()=>{
  const a=kraftMaps(31,true),b=kraftMaps(31,true),c=kraftMaps(32,true),d=kraftMaps(31,false),e=kraftMaps(31,true,true)
  assert.deepEqual(a,b);assert.notDeepEqual(a.normal,c.normal);assert.notDeepEqual(a.color,c.color)
  assert.equal(a.size,128);assert.equal(d.size,256);assert.equal(e.size,64)
  let fibres=0,flecks=0,normal=0,lo=255,hi=0,p=0,h=0,ph=0,r=0,pr=0
  for(let k=0;k<a.height.length;k++){
    const i=k*4,f=Math.min(1,a.fibers[k]),z=a.height[k],rough=a.roughness[i]
    const red=a.color[i],green=a.color[i+1],blue=a.color[i+2]
    assert.ok(red>green&&green>blue);assert.equal(a.color[i+3],255);assert.equal(a.normal[i+3],255);assert.ok(a.normal[i+2]>245)
    assert.ok((lum(red,green,blue)+.05)/(lum(42,26,12)+.05)>4.5)
    fibres+=f>.13;flecks+=a.flecks[k]>.12;normal+=a.normal[i]!==128||a.normal[i+1]!==128
    lo=Math.min(lo,red);hi=Math.max(hi,red)
    p+=f;h+=z;ph+=f*z;r+=rough;pr+=f*rough
  }
  const n=a.height.length
  assert.ok(fibres>n*.025&&fibres<n*.80,{fibres,n});assert.ok(flecks>n*.003&&flecks<n*.12,{flecks,n})
  assert.ok(normal>n*.3);assert.ok(hi-lo>30);assert.ok(ph/n-p/n*h/n>.0005);assert.ok(pr/n-p/n*r/n>.2)
})
test('real matte fibre dielectric, independent edge maps, mobile budget/legible fallback and core-owned resources',()=>{
  const ctx={mode:'front',width:10,height:6.25,seed:31,mobile:true}
  const m=kraft.create(ctx),d=kraft.create({...ctx,mobile:false,mode:'back'})
  assert.equal(kraft.id,'kraft-paper');assert.equal(kraft.kind,'material')
  for(const {surface:s,edge:e,ink,accent,background,dispose} of [m,d]){
    assert.ok(s instanceof THREE.MeshPhysicalMaterial&&e instanceof THREE.MeshPhysicalMaterial)
    assert.equal(s.metalness,0);assert.equal(s.clearcoat,0);assert.equal(s.transmission,0);assert.equal(s.roughness,1);assert.ok(s.specularIntensity<.3)
    assert.notEqual(s.map,e.map);assert.equal(s.map.colorSpace,THREE.SRGBColorSpace);assert.equal(s.normalMap.colorSpace,THREE.NoColorSpace)
    const col=h=>lum(...h.slice(1).match(/../g).map(x=>parseInt(x,16)))
    assert.ok((col(background)+.05)/(col(ink)+.05)>7);assert.ok((col(background)+.05)/(col(accent)+.05)>4.5)
    assert.equal(dispose,undefined)
    const owned=new Set([s,e,s.map,e.map,s.normalMap,e.normalMap,s.roughnessMap,e.roughnessMap]);let released=0
    for(const x of owned)x.addEventListener('dispose',()=>released++)
    for(const x of owned)x.dispose()
    assert.equal(released,8)
  }
  assert.equal(m.surface.map.image.width,128);assert.equal(m.edge.map.image.width,64);assert.equal(d.surface.map.image.width,256);assert.equal(d.edge.map.image.width,128)
})

