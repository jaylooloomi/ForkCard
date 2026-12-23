import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import linen,{linenMaps} from './index.ts'
const luminance=(r,g,b)=>[r,g,b].map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0)
const lumHex=h=>luminance(...h.slice(1).match(/../g).map(x=>parseInt(x,16)))
test('fine alternating 32x32 flax weave, coherent seeded slub and hem',()=>{
  const a=linenMaps(30,true),b=linenMaps(30,true),c=linenMaps(31,true),desktop=linenMaps(30,false)
  assert.deepEqual(a,b);assert.notDeepEqual(a.color,c.color);assert.equal(a.size,128);assert.equal(desktop.size,256)
  let cross=0,normal=0,gaps=0,warp=0,weft=0
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const p=(y*4+2)*128+x*4+2
    warp+=a.layer[p]===1?1:0;weft+=a.layer[p]===2?1:0
    assert.equal(a.layer[p],(x+y)%2===0?1:2)
    assert.equal(a.crossing[p],1)
  }
  assert.equal(warp,512);assert.equal(weft,512)
  for(let i=0;i<a.layer.length;i++){
    cross+=a.crossing[i];gaps+=a.layer[i]===0?1:0
    normal+=Math.hypot(a.normal[i*4]-128,a.normal[i*4+1]-128)>4?1:0
    assert.equal(a.color[i*4+3],255)
  }
  assert.ok(cross>3000&&normal>a.layer.length*.5)
  assert.ok(new Set(a.roughness).size>15)
  const hem=a.height[2*128+2],inside=a.height[62*128+62]
  assert.ok(hem<inside,'selvage fibers are compressed')
})
test('Three physical linen materials, high contrast and core-owned disposal',()=>{
  for(const mobile of [true,false]){
    const {surface,edge,ink,accent,background,dispose}=linen.create({seed:30,mobile,mode:'front',width:6.25,height:10})
    assert.ok(surface instanceof THREE.MeshPhysicalMaterial&&edge instanceof THREE.MeshPhysicalMaterial)
    assert.equal(surface.metalness,0);assert.equal(surface.transmission,0);assert.equal(surface.ior,1.47);assert.equal(surface.sheen,.39)
    assert.equal(surface.map.image.width,mobile?128:256);assert.equal(edge.map.image.width,mobile?64:128)
    assert.equal(surface.map.colorSpace,THREE.SRGBColorSpace);assert.equal(surface.normalMap.colorSpace,THREE.NoColorSpace)
    assert.ok((lumHex(background)+.05)/(lumHex(ink)+.05)>=7)
    assert.ok((lumHex(background)+.05)/(lumHex(accent)+.05)>=4.5)
    const b=surface.map.image.data,lowest=Array.from({length:b.length/4},(_,i)=>(luminance(b[4*i],b[4*i+1],b[4*i+2])+.05)/(lumHex(ink)+.05)).reduce((a,b)=>Math.min(a,b),Infinity)
    assert.ok(lowest>4.5)
    assert.equal(dispose,undefined)
    const resources=[surface,edge,surface.map,surface.normalMap,surface.roughnessMap,edge.map,edge.bumpMap]
    let calls=0;for(const r of resources)r.addEventListener('dispose',()=>calls++)
    for(const r of resources)r.dispose()
    assert.equal(calls,7)
  }
})
