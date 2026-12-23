import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import cork,{corkMaps} from './index.ts'
test('cork has seeded torn chips, porous seams, correlated color/rough/relief and compressed edge',()=>{
  const a=corkMaps(24,true),b=corkMaps(24,true),c=corkMaps(25,true),d=corkMaps(24,false),e=corkMaps(24,true,true)
  assert.deepEqual(a,b);assert.notDeepEqual(a.color,c.color);assert.notDeepEqual(a.color,e.color)
  assert.equal(a.size,128);assert.equal(d.size,256);assert.equal(e.size,64)
  let joints=0,pores=0,normal=0,lo=255,hi=0,s=0,r=0,sr=0,h=0,sh=0,col=0,scol=0
  const n=a.size*a.size
  for(let k=0;k<n;k++){
    const i=k*4,z=a.fissures[k],p=a.pores[k],rough=a.roughness[i],red=a.color[i]
    assert.ok(red>a.color[i+1]&&a.color[i+1]>a.color[i+2])
    assert.equal(a.color[i+3],255);assert.equal(a.normal[i+3],255)
    assert.ok(a.normal[i+2]>220);assert.ok(rough>187)
    joints+=z>.26;pores+=p>.16;normal+=a.normal[i]!==128||a.normal[i+1]!==128
    lo=Math.min(lo,red);hi=Math.max(hi,red)
    s+=z;r+=rough;sr+=z*rough;h+=a.height[k];sh+=z*a.height[k];col+=red;scol+=z*red
  }
  assert.ok(joints>n*.04&&joints<n*.44,{joints,n})
  assert.ok(pores>n*.01&&pores<n*.3,{pores,n})
  assert.ok(hi-lo>65);assert.ok(normal>n*.35)
  assert.ok(sr/n-s/n*r/n>.15);assert.ok(sh/n-s/n*h/n<-.001)
  assert.ok(scol/n-s/n*col/n<-.3)
})
test('real matte dielectric, separate cut edge, high-contrast text, mobile budget and core resource ownership',()=>{
  const ctx={mode:'front',width:10,height:6.25,seed:24,mobile:true}
  const m=cork.create(ctx),d=cork.create({...ctx,mobile:false})
  const lum=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)
  for(const {surface:s,edge:e,ink,accent,background,dispose} of [m,d]){
    assert.equal(cork.id,'cork');assert.equal(cork.kind,'material')
    assert.ok(s instanceof THREE.MeshPhysicalMaterial&&e instanceof THREE.MeshPhysicalMaterial)
    assert.equal(s.metalness,0);assert.equal(s.transmission,0);assert.equal(s.clearcoat,0)
    assert.equal(s.roughness,1);assert.ok(s.specularIntensity<.5)
    assert.notEqual(s.map,e.map);assert.equal(s.map.colorSpace,THREE.SRGBColorSpace)
    assert.equal(s.normalMap.colorSpace,THREE.NoColorSpace);assert.equal(dispose,undefined)
    assert.ok((lum(background)+.05)/(lum(ink)+.05)>7)
    assert.ok((lum(background)+.05)/(lum(accent)+.05)>4.5)
    const resources=new Set([s,e,s.map,s.roughnessMap,s.normalMap,e.map,e.roughnessMap,e.normalMap]);let count=0
    for(const x of resources)x.addEventListener('dispose',()=>count++)
    for(const x of resources)x.dispose();assert.equal(count,8)
  }
  assert.equal(m.surface.map.image.width,128);assert.equal(d.surface.map.image.width,256)
  assert.equal(m.edge.map.image.width,64);assert.equal(d.edge.map.image.width,128)
})
