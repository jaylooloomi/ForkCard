import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import bamboo,{bambooOptics} from './index.ts'

test('seeded laminated strips, staggered dark bamboo nodes and correlated surface relief',()=>{
  const a=bambooOptics(22,true),b=bambooOptics(22,true),c=bambooOptics(23,true),d=bambooOptics(22,false)
  assert.deepEqual(a,b);assert.notDeepEqual(a.color,c.color);assert.equal(d.size,256);assert.equal(a.size,128)
  const {size,color,normal,roughness,nodeStrength,jointStrength}=a
  let strong=0,weak=0,n=0,w=0,roughStrong=0,roughWeak=0,normalChanges=0,grainX=0,grainY=0,grainN=0
  const bands=[]
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const k=y*size+x,i=4*k
    assert.equal(color[i+3],255);assert.equal(roughness[i+3],255);assert.equal(normal[i+3],255)
    assert.ok(normal[i+2]>244);assert.ok(color[i]>=155&&color[i]<=245)
    if(normal[i]!==128||normal[i+1]!==128)normalChanges++
    if(jointStrength[k]<.1&&nodeStrength[k]>.72){strong+=color[i];roughStrong+=roughness[i];n++}
    if(jointStrength[k]<.1&&nodeStrength[k]<.04){
      weak+=color[i];roughWeak+=roughness[i];w++
      if(x+1<size&&y+1<size&&nodeStrength[k+1]<.04&&nodeStrength[k+size]<.04&&jointStrength[k+1]<.1){
        grainX+=Math.abs(color[i]-color[i+4]);grainY+=Math.abs(color[i]-color[i+4*size]);grainN++
      }
    }
  }
  for(let strip=0;strip<9;strip++){
    const x=Math.floor((strip+.5)*size/9)
    let top=0;for(let y=1;y<80;y++)if(nodeStrength[y*size+x]>nodeStrength[top*size+x])top=y
    bands.push(top)
  }
  assert.ok(n>200&&w>size*size*.45)
  assert.ok(weak/w-strong/n>17)
  assert.ok(roughStrong/n-roughWeak/w>5)
  assert.ok(normalChanges>size*size*.6)
  assert.ok(grainN>2000&&grainX>grainY*1.2)
  assert.ok(new Set(bands).size>=6)
})
test('genuine satin bamboo dielectric, distinct endgrain, bounded texture sizes, high contrast and disposal',()=>{
  const ctx={mode:'front',seed:22,width:10,height:6.25,mobile:false}
  const lum=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)
  for(const mobile of [true,false]){
    const {surface,edge,ink,accent,background,dispose}=bamboo.create({...ctx,mobile})
    assert.ok(surface instanceof THREE.MeshPhysicalMaterial&&edge instanceof THREE.MeshPhysicalMaterial)
    assert.equal(surface.metalness,0);assert.equal(surface.transmission,0);assert.equal(surface.ior,1.47)
    assert.ok(surface.clearcoat>0&&surface.clearcoat<.4)
    assert.equal(surface.map.image.width,mobile?128:256);assert.equal(edge.map.image.width,mobile?64:128)
    assert.equal(surface.map.colorSpace,THREE.SRGBColorSpace);assert.equal(edge.map.colorSpace,THREE.SRGBColorSpace)
    assert.equal(surface.roughnessMap.colorSpace,THREE.NoColorSpace);assert.equal(surface.normalMap.colorSpace,THREE.NoColorSpace)
    assert.equal(edge.bumpMap.colorSpace,THREE.NoColorSpace)
    assert.notEqual(surface.map,edge.map);assert.ok((lum(background)+.05)/(lum(ink)+.05)>7)
    assert.ok((lum(background)+.05)/(lum(accent)+.05)>4.5)
    assert.equal(dispose,undefined)
    const resources=new Set([surface,edge,surface.map,surface.roughnessMap,surface.normalMap,edge.map,edge.bumpMap])
    let disposed=0;for(const r of resources)r.addEventListener('dispose',()=>disposed++)
    for(const r of resources)r.dispose()
    assert.equal(disposed,7)
  }
})
