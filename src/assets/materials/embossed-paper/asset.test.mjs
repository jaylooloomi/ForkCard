import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset,{embossedPaperMaps} from './index.ts'
const lin=x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}
const lum=rgb=>rgb.reduce((l,x,i)=>l+lin(x)*[.2126,.7152,.0722][i],0)
test('deterministic guilloche relief follows the die, contains shallow deboss, and roughness correlates',()=>{
 const a=embossedPaperMaps(34,true),b=embossedPaperMaps(34,true),c=embossedPaperMaps(35,true),edge=embossedPaperMaps(34,true,true)
 assert.deepEqual(a,b);assert.notDeepEqual(a.color,c.color);assert.notDeepEqual(a.normal,c.normal)
 assert.equal(a.size,256);assert.equal(edge.size,64);assert.equal(embossedPaperMaps(34,false).size,512)
 const n=a.size*a.size
 let raised=0,body=0,raisedHeight=0,bodyHeight=0,raisedRough=0,bodyRough=0,min=1,max=-1,norm=0
 for(let k=0;k<n;k++){
   let h=a.height[k],s=a.emboss[k],p=k*4
   if(s>.6){raised++;raisedHeight+=h;raisedRough+=a.roughness[p]}
   if(s===0){body++;bodyHeight+=h;bodyRough+=a.roughness[p]}
   min=Math.min(min,h);max=Math.max(max,h);norm+=a.normal[p]<111||a.normal[p]>144||a.normal[p+1]<111||a.normal[p+1]>144
 }
 assert.ok(raised>n*.025&&raised<n*.25,{raised,n})
 assert.ok(raisedHeight/raised-bodyHeight/body>.025)
 assert.ok(bodyRough/body-raisedRough/raised>14)
 assert.ok(min<-.009&&max>.045,{min,max});assert.ok(norm>n*.06)
 assert.ok(edge.emboss.every(x=>x===0))
})
test('physical matte paper, texture budgets, contrast and shared core disposal',()=>{
 for(const mobile of [true,false]){
   const m=asset.create({mode:'front',width:10,height:6.25,seed:34,mobile}),s=m.surface,e=m.edge
   assert.equal(asset.id,'embossed-paper')
   assert.ok(s instanceof THREE.MeshPhysicalMaterial&&e instanceof THREE.MeshPhysicalMaterial)
   assert.equal(s.metalness,0);assert.equal(s.transmission,0);assert.equal(s.clearcoat,0)
   assert.equal(s.map.colorSpace,THREE.SRGBColorSpace);assert.equal(s.normalMap.colorSpace,THREE.NoColorSpace)
   assert.equal(s.map.image.width,mobile?256:512);assert.equal(e.map.image.width,mobile?64:128)
   assert.notEqual(s.map,e.map)
   const ink=lum(m.ink.slice(1).match(/../g).map(x=>parseInt(x,16))),d=s.map.image.data
   for(let p=0;p<d.length;p+=4)assert.ok((lum([d[p],d[p+1],d[p+2]])+.05)/(ink+.05)>7)
   const resources=[s,e,s.map,e.map,s.normalMap,e.normalMap,s.roughnessMap,e.roughnessMap]
   let n=0;resources.forEach(m=>m.addEventListener('dispose',()=>n++));resources.forEach(m=>m.dispose())
   assert.equal(n,8);assert.equal(m.dispose,undefined)
 }
})
