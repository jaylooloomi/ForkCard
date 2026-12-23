import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset,{createNacreMaps} from './index.ts'

const lum=h=>h.slice(1).match(/../g).map(a=>parseInt(a,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0)

test('deterministic curved lamella fields drive optical film and polish rather than painted rainbow',()=>{
  const a=createNacreMaps(17,true),b=createNacreMaps(17,true),c=createNacreMaps(18,true),d=createNacreMaps(17,false)
  assert.deepEqual(a,b);assert.notDeepEqual(a.film,c.film)
  assert.equal(a.size,128);assert.equal(d.size,256)
  let low=255,high=0,n=0,x=0,y=0,xy=0,ridges=0,flats=0,derived=0,subtle=0,pink=0,green=0,blue=0
  for(let j=0;j<a.size*a.size;j++){
    const i=j*4, ridge=a.lamella[j],film=a.film[i],rough=a.roughness[i]
    for(const m of [a.film,a.roughness]){
      assert.equal(m[i],m[i+1]);assert.equal(m[i+1],m[i+2]);assert.equal(m[i+3],255)
    }
    assert.equal(a.base[i+3],255);assert.equal(a.normal[i+3],255)
    assert.ok(a.normal[i+2]>=240,'relief stays microscopic')
    if(a.normal[i]!==128||a.normal[i+1]!==128)derived++
    const rgb=[a.base[i],a.base[i+1],a.base[i+2]]
    assert.ok(Math.min(...rgb)>=222)
    if(Math.max(...rgb)-Math.min(...rgb)<15)subtle++
    if(rgb[0]>rgb[1]+1)pink++
    if(rgb[1]>rgb[0]+1)green++
    if(rgb[2]>rgb[0]+1)blue++
    low=Math.min(low,film);high=Math.max(high,film)
    n++;x+=ridge;y+=rough;xy+=ridge*rough
    if(ridge>.7)ridges++;if(ridge<.05)flats++
  }
  assert.ok(high-low>60,'meaningful film thickness variation')
  assert.ok(xy/n-x*y/n**2 < -2,'polished ridge roughness correlates with lamellar relief')
  assert.ok(ridges>n*.08&&flats>n*.3,'alternating narrow ribbons and broad lamellae')
  assert.ok(derived>n*.8&&subtle>n*.99)
  assert.ok(pink>100&&green>100&&blue>100,'subtle regional pastel palette')
})

test('solid polished nacre dielectric uses stock thin film, mobile bounds, readable palette and owned textures',()=>{
 const ctx={mode:'front',width:10,height:6.25,mobile:false,seed:83}
 const desktop=asset.create(ctx),mobile=asset.create({...ctx,mobile:true})
 for(const {surface:s,edge:e,ink,accent,background,dispose} of [desktop,mobile]){
   assert.equal(asset.kind,'material');assert.equal(asset.id,'mother-of-pearl')
   assert.ok(s instanceof THREE.MeshPhysicalMaterial&&e instanceof THREE.MeshPhysicalMaterial)
   assert.equal(s.metalness,0);assert.equal(s.transmission,0);assert.equal(e.transmission,0)
   assert.ok(s.ior>1.4&&s.ior<1.6&&s.iridescence>0.5)
   assert.equal(s.iridescenceThicknessMinimum,145);assert.equal(s.iridescenceThicknessMaximum,380)
   assert.equal(s.map.colorSpace,THREE.SRGBColorSpace)
   for(const m of [s.roughnessMap,s.normalMap,s.iridescenceThicknessMap])assert.equal(m.colorSpace,THREE.NoColorSpace)
   assert.ok(s.normalScale.x>0&&s.normalScale.x<.5)
   assert.ok((lum(background)+.05)/(lum(ink)+.05)>7)
   assert.ok((lum(background)+.05)/(lum(accent)+.05)>4.5)
   assert.equal(dispose,undefined,'core owns reachable resources')
   const unique=new Set([s,e,s.map,s.roughnessMap,s.normalMap,s.iridescenceThicknessMap])
   let disposed=0;for(const r of unique)r.addEventListener('dispose',()=>disposed++)
   for(const r of unique)r.dispose()
   assert.equal(disposed,6)
 }
 assert.equal(mobile.surface.map.image.width,128);assert.equal(desktop.surface.map.image.width,256)
 assert.ok(mobile.surface.iridescence<desktop.surface.iridescence)
})
