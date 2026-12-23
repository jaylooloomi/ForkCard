import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import canvas,{canvasMaps} from './index.ts'
const luminance=(r,g,b)=>[r,g,b].map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0)
const lumHex=h=>luminance(...h.slice(1).match(/../g).map(x=>parseInt(x,16)))

test('rounded spun yarn alternately rises above every neighbouring yarn in 16x16 weave',()=>{
  const a=canvasMaps(28,true),b=canvasMaps(28,true),c=canvasMaps(29,true),desktop=canvasMaps(28,false)
  assert.deepEqual(a,b);assert.notDeepEqual(a.color,c.color);assert.equal(a.size,128);assert.equal(desktop.size,256)
  let cross=0,gaps=0,crossHeight=0,gapHeight=0,nonFlat=0
  for(let i=0;i<a.layer.length;i++){
    if(a.crossing[i]){cross++;crossHeight+=a.height[i]}
    if(!a.layer[i]){gaps++;gapHeight+=a.height[i]}
    if(Math.hypot(a.normal[i*4]-128,a.normal[i*4+1]-128)>8)nonFlat++
    assert.equal(a.color[i*4+3],255);assert.equal(a.roughness[i*4+3],255);assert.equal(a.normal[i*4+3],255)
  }
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    const p=(y*8+4)*128+x*8+4
    assert.equal(a.crossing[p],1)
    assert.equal(a.layer[p],(x+y)%2===0?1:2)
  }
  assert.ok(cross>5000&&gaps>90&&gaps<2000)
  assert.ok(crossHeight/cross-gapHeight/gaps>.19)
  assert.ok(nonFlat>a.size*a.size*.55)
})
test('physical cotton dielectric, legible matte texture, bounded mobile maps and cleanup',()=>{
  for(const mobile of [true,false]){
    const {surface,edge,ink,accent,background,dispose}=canvas.create({seed:28,mobile,mode:'front',width:6.25,height:10})
    assert.ok(surface instanceof THREE.MeshPhysicalMaterial&&edge instanceof THREE.MeshPhysicalMaterial)
    assert.equal(surface.metalness,0);assert.equal(surface.transmission,0);assert.equal(surface.ior,1.45);assert.equal(surface.sheen,.24)
    assert.equal(surface.map.image.width,mobile?128:256);assert.equal(edge.map.image.width,mobile?64:128)
    assert.equal(surface.map.colorSpace,THREE.SRGBColorSpace);assert.equal(surface.normalMap.colorSpace,THREE.NoColorSpace);assert.equal(surface.roughnessMap.colorSpace,THREE.NoColorSpace)
    assert.ok((lumHex(background)+.05)/(lumHex(ink)+.05)>=7)
    assert.ok((lumHex(background)+.05)/(lumHex(accent)+.05)>=4.5)
    const bytes=surface.map.image.data,minRatio=Array.from({length:bytes.length/4},(_,i)=>(luminance(bytes[i*4],bytes[i*4+1],bytes[i*4+2])+.05)/(lumHex(ink)+.05)).reduce((a,b)=>Math.min(a,b),Infinity)
    assert.ok(minRatio>=4.5)
    assert.equal(dispose,undefined)
    const resources=new Set([surface,edge,surface.map,surface.normalMap,surface.roughnessMap,edge.map,edge.bumpMap])
    let calls=0
    for(const z of resources)z.addEventListener('dispose',()=>calls++)
    for(const z of resources)z.dispose()
    assert.equal(calls,7)
  }
})

