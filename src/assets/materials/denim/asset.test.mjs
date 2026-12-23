import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import denim,{denimMaps} from './index.ts'
const lum=(r,g,b)=>[r,g,b].map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0)
const lumHex=h=>lum(...h.slice(1).match(/../g).map(x=>parseInt(x,16)))
test('right-hand 3-over-1 twill creates diagonal offset and dyed warp/ivory weft contrast',()=>{
  const a=denimMaps(29,true),b=denimMaps(29,true),c=denimMaps(30,true)
  assert.deepEqual(a,b);assert.notDeepEqual(a.color,c.color);assert.equal(a.size,128);assert.equal(denimMaps(29,false).size,256)
  let warp=0,weft=0,warpRed=0,weftRed=0,gap=0,relief=0,normalVariation=0
  for(let y=0;y<16;y++)for(let x=0;x<16;x++){
    const i=(y*8+4)*128+x*8+4,expected=((x-y)&3)!==0?1:2
    assert.equal(a.crossing[i],1);assert.equal(a.layer[i],expected)
    if(expected===1){warp++;warpRed+=a.color[i*4];assert.ok(a.color[i*4+2]>a.color[i*4]+42)}
    else{weft++;weftRed+=a.color[i*4];assert.ok(a.color[i*4]>=205)}
  }
  for(let i=0;i<a.layer.length;i++){
    if(!a.layer[i])gap++
    if(a.crossing[i])relief+=a.height[i]
    if(Math.hypot(a.normal[i*4]-128,a.normal[i*4+1]-128)>8)normalVariation++
    assert.equal(a.color[i*4+3],255);assert.equal(a.normal[i*4+3],255);assert.equal(a.roughness[i*4+3],255)
  }
  assert.equal(warp,192);assert.equal(weft,64);assert.ok(weftRed/weft-warpRed/warp>85)
  assert.ok(gap>100);assert.ok(relief/9216>.15);assert.ok(normalVariation>a.layer.length*.5)
})
test('physical washed cotton, high contrast source colors, mobile memory and disposal',()=>{
  for(const mobile of [true,false]){
    const {surface,edge,ink,accent,background,dispose}=denim.create({mode:'front',width:6.25,height:10,mobile,seed:29})
    assert.ok(surface instanceof THREE.MeshPhysicalMaterial&&edge instanceof THREE.MeshPhysicalMaterial)
    assert.equal(surface.metalness,0);assert.equal(surface.transmission,0);assert.equal(surface.ior,1.46);assert.equal(surface.sheen,.28)
    assert.equal(surface.map.image.width,mobile?128:256);assert.equal(edge.map.image.width,mobile?64:128)
    assert.equal(surface.map.colorSpace,THREE.SRGBColorSpace);assert.equal(surface.normalMap.colorSpace,THREE.NoColorSpace);assert.equal(surface.roughnessMap.colorSpace,THREE.NoColorSpace)
    assert.ok((lumHex(background)+.05)/(lumHex(ink)+.05)>7)
    assert.ok((lumHex(background)+.05)/(lumHex(accent)+.05)>4.5)
    const d=surface.map.image.data
    for(let i=0;i<d.length;i+=4)assert.ok((lum(d[i],d[i+1],d[i+2])+.05)/(lumHex(ink)+.05)>=4.5)
    assert.equal(dispose,undefined)
    const resources=new Set([surface,edge,surface.map,surface.normalMap,surface.roughnessMap,edge.map,edge.bumpMap]);let count=0
    for(const t of resources)t.addEventListener('dispose',()=>count++)
    for(const t of resources)t.dispose()
    assert.equal(count,7)
  }
})
