import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import rattan,{rattanMaps} from './index.ts'

test('seeded rattan alternates raised warp and weft, rounded relief and recessed open cane backing',()=>{
  const a=rattanMaps(25,true),b=rattanMaps(25,true),c=rattanMaps(26,true),d=rattanMaps(25,false)
  assert.deepEqual(a,b);assert.notDeepEqual(a.color,c.color)
  assert.equal(a.size,128);assert.equal(d.size,256)
  let crossings=0,holes=0,zCross=0,zHole=0,tCross=0,tHole=0,normals=0
  for(let i=0;i<a.layer.length;i++){
    assert.ok(a.height[i]>=-.04&&a.height[i]<.4)
    assert.equal(a.color[i*4+3],255);assert.equal(a.roughness[i*4+3],255);assert.equal(a.normal[i*4+3],255)
    if(a.crossing[i]){crossings++;zCross+=a.height[i];tCross+=a.color[i*4]}
    if(a.layer[i]===0){holes++;zHole+=a.height[i];tHole+=a.color[i*4]}
    if(Math.hypot(a.normal[i*4]-128,a.normal[i*4+1]-128)>8)normals++
  }
  assert.ok(crossings>5000&&holes>150&&holes<a.size*a.size*.12)
  assert.ok(zCross/crossings-zHole/holes>.22)
  assert.ok(tCross/crossings-tHole/holes>25)
  assert.ok(normals>a.size*a.size*.7)
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){
    const k=(y*16+8)*128+x*16+8
    assert.equal(a.crossing[k],1,'center must be genuine overlap')
    assert.equal(a.layer[k],(x+y)%2===0?1:2,'alternating over-under at every intersection')
  }
})
test('natural dielectric and bounded true Three.js maps with legible fallback and core disposal',()=>{
  const ctx={mode:'front',seed:25,width:6.25,height:10,mobile:false}
  const lum=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)
  for(const mobile of [true,false]){
    const {surface,edge,ink,accent,background,dispose}=rattan.create({...ctx,mobile})
    assert.ok(surface instanceof THREE.MeshPhysicalMaterial&&edge instanceof THREE.MeshPhysicalMaterial)
    assert.equal(surface.metalness,0);assert.equal(surface.transmission,0);assert.equal(surface.ior,1.45)
    assert.equal(edge.metalness,0);assert.notEqual(surface.map,edge.map)
    assert.equal(surface.map.image.width,mobile?128:256);assert.equal(edge.map.image.width,mobile?64:128)
    assert.equal(surface.map.colorSpace,THREE.SRGBColorSpace);assert.equal(edge.map.colorSpace,THREE.SRGBColorSpace)
    assert.equal(surface.normalMap.colorSpace,THREE.NoColorSpace);assert.equal(surface.roughnessMap.colorSpace,THREE.NoColorSpace)
    assert.equal(edge.bumpMap.colorSpace,THREE.NoColorSpace)
    assert.ok((lum(background)+.05)/(lum(ink)+.05)>7)
    assert.ok((lum(background)+.05)/(lum(accent)+.05)>4.5)
    assert.equal(dispose,undefined)
    // Even the deepest visible weave pixel retains source-map contrast.
    const bytes=surface.map.image.data
    let lowest=Infinity
    for(let i=0;i<bytes.length;i+=4){const hex='#'+[bytes[i],bytes[i+1],bytes[i+2]].map(x=>x.toString(16).padStart(2,'0')).join('');lowest=Math.min(lowest,(lum(hex)+.05)/(lum(ink)+.05))}
    assert.ok(lowest>=4.5)
    const resources=new Set([surface,edge,surface.map,surface.roughnessMap,surface.normalMap,edge.map,edge.bumpMap])
    let disposed=0;for(const v of resources)v.addEventListener('dispose',()=>disposed++)
    for(const v of resources)v.dispose()
    assert.equal(disposed,7)
  }
})
