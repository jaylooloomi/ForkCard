import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import walnut,{walnutMaps} from './index.ts'

test('seeded longitudinal grain, growth-ring knots, pore/roughness correlations and cut edge',()=>{
  const a=walnutMaps(41,true),b=walnutMaps(41,true),c=walnutMaps(42,true),d=walnutMaps(41,false),e=walnutMaps(41,true,true)
  assert.deepEqual(a,b);assert.notDeepEqual(a.color,c.color);assert.notDeepEqual(a.color,e.color)
  assert.equal(a.size,128);assert.equal(d.size,256);assert.equal(e.size,64)
  let pores=0,knots=0,lines=0,sx=0,sy=0,pg=0,rg=0,pr=0,mg=0,normal=0,xy=0,yy=0
  const n=a.size*a.size
  for(let k=0;k<n;k++){
    const i=k*4,p=a.pores[k],g=a.grain[k],r=a.roughness[i]
    assert.ok(a.color[i]>=25&&a.color[i]<=145)
    assert.ok(a.color[i]>a.color[i+1]&&a.color[i+1]>a.color[i+2])
    assert.equal(a.color[i+3],255);assert.equal(a.normal[i+3],255);assert.equal(a.roughness[i+3],255)
    assert.equal(a.roughness[i+1],r);assert.equal(a.roughness[i+2],r)
    assert.ok(a.normal[i+2]>=250)
    if(a.normal[i]!==128||a.normal[i+1]!==128)normal++
    pores+=p>.14;knots+=a.knot[k]>.20;lines+=g>.30
    pg+=p;rg+=r;pr+=p*r;mg+=g
    if(k%a.size<a.size-1){sx+=Math.abs(g-a.grain[k+1]);xy++}
    if(k<n-a.size){sy+=Math.abs(g-a.grain[k+a.size]);yy++}
  }
  assert.ok(pores>n*.01&&pores<n*.25,{pores,n})
  assert.ok(knots>n*.0001&&knots<n*.04,{knots,n})
  assert.ok(lines>n*.06&&lines<n*.65,{lines,n})
  assert.ok(pr/n-pg/n*rg/n>.018)
  assert.ok(normal>n*.12)
  assert.ok(sx/xy>sy/yy*1.3,{sx,sy})
  assert.ok(e.knot.every(x=>x===0))
})

test('real dielectric walnut, separate endgrain, palette contrast, ownership and mobile map budgets',()=>{
  const ctx={mode:'front',width:10,height:6.25,seed:52,mobile:true},m=walnut.create(ctx),d=walnut.create({...ctx,mobile:false})
  const lum=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)
  for(const {surface:s,edge:e,ink,accent,background,dispose} of [m,d]){
    assert.equal(walnut.kind,'material');assert.equal(walnut.id,'walnut')
    assert.ok(s instanceof THREE.MeshPhysicalMaterial&&e instanceof THREE.MeshPhysicalMaterial)
    assert.equal(s.metalness,0);assert.equal(e.metalness,0);assert.equal(s.transmission,0);assert.equal(e.transmission,0)
    assert.ok(s.clearcoat>e.clearcoat&&s.roughness<e.roughness);assert.notEqual(s.map,e.map)
    assert.equal(s.envMap,e.envMap);assert.equal(s.map.colorSpace,THREE.SRGBColorSpace);assert.equal(s.normalMap.colorSpace,THREE.NoColorSpace)
    assert.ok((lum(ink)+.05)/(lum(background)+.05)>7)
    assert.ok((lum(accent)+.05)/(lum(background)+.05)>4.5)
    assert.equal(dispose,undefined)
    const resources=new Set([s,e,s.map,s.normalMap,s.roughnessMap,e.map,e.normalMap,e.roughnessMap,s.envMap]);let count=0
    for(const r of resources)r.addEventListener('dispose',()=>count++)
    for(const r of resources)r.dispose()
    assert.equal(count,9)
  }
  assert.equal(m.surface.map.image.width,128);assert.equal(d.surface.map.image.width,256)
  assert.equal(m.edge.map.image.width,64);assert.equal(d.edge.map.image.width,128)
})

