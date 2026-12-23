import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import leather,{leatherMaps} from './index.ts'

test('seeded aniline leather has irregular fine grain, follicles, correlated relief and distinct fibrous cut edge',()=>{
  const a=leatherMaps(26,true),b=leatherMaps(26,true),c=leatherMaps(27,true),d=leatherMaps(26,false),e=leatherMaps(26,true,true)
  assert.deepEqual(a,b);assert.notDeepEqual(a.color,c.color);assert.notDeepEqual(a.color,e.color)
  assert.equal(a.size,128);assert.equal(d.size,256);assert.equal(e.size,64)
  const n=a.size*a.size
  let creases=0,pores=0,normals=0,s=0,r=0,sr=0,h=0,sh=0,c1=0,sc1=0,lo=255,hi=0
  for(let k=0;k<n;k++){
    const p=k*4,z=a.creases[k],red=a.color[p],rough=a.roughness[p]
    assert.ok(red>a.color[p+1]&&a.color[p+1]>a.color[p+2])
    assert.equal(a.color[p+3],255);assert.equal(a.normal[p+3],255)
    assert.ok(a.normal[p+2]>=212);assert.ok(rough>130&&rough<246)
    creases+=z>.22;pores+=a.follicles[k]>.15;normals+=a.normal[p]!==128||a.normal[p+1]!==128
    s+=z;r+=rough;sr+=z*rough;h+=a.height[k];sh+=z*a.height[k];c1+=red;sc1+=z*red
    lo=Math.min(lo,red);hi=Math.max(hi,red)
  }
  assert.ok(creases>n*.04&&creases<n*.4,{creases,n})
  assert.ok(pores>n*.002&&pores<n*.12,{pores,n})
  assert.ok(normals>n*.6);assert.ok(hi-lo>30)
  assert.ok(sr/n-s/n*r/n>.2);assert.ok(sh/n-s/n*h/n<-.001);assert.ok(sc1/n-s/n*c1/n<-.15)
})
test('real physically credible nonmetal leather and fiber edge; contrast, mipmaps, mobile budget, deterministic disposal',()=>{
  const ctx={mode:'front',width:10,height:6.25,seed:26,mobile:true}
  const m=leather.create(ctx),d=leather.create({...ctx,mobile:false})
  const lum=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)
  for(const {surface:s,edge:e,ink,accent,background,dispose} of [m,d]){
    assert.equal(leather.id,'natural-leather');assert.equal(leather.kind,'material')
    assert.ok(s instanceof THREE.MeshPhysicalMaterial&&e instanceof THREE.MeshPhysicalMaterial)
    assert.equal(s.metalness,0);assert.equal(s.transmission,0)
    assert.ok(s.clearcoat>0&&s.clearcoat<.3);assert.equal(e.clearcoat,0)
    assert.ok(s.sheen>0&&s.sheen<.25)
    assert.notEqual(s.map,e.map);assert.equal(s.map.colorSpace,THREE.SRGBColorSpace)
    assert.equal(s.normalMap.colorSpace,THREE.NoColorSpace);assert.equal(dispose,undefined)
    assert.ok((lum(ink)+.05)/(lum(background)+.05)>7)
    assert.ok((lum(accent)+.05)/(lum(background)+.05)>4.5)
    const resources=new Set([s,e,s.map,s.roughnessMap,s.normalMap,e.map,e.roughnessMap,e.normalMap]);let count=0
    for(const x of resources)x.addEventListener('dispose',()=>count++)
    for(const x of resources)x.dispose();assert.equal(count,8)
    assert.equal(s.map.minFilter,THREE.LinearMipmapLinearFilter)
  }
  assert.equal(m.surface.map.image.width,128);assert.equal(d.surface.map.image.width,256)
  assert.equal(m.edge.map.image.width,64);assert.equal(d.edge.map.image.width,128)
})
