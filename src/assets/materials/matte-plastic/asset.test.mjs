import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import matte,{mattePlasticMaps} from './index.ts'
import {disposeArt} from '../../runtime.ts'
const lum=(r,g,b)=>[r,g,b].map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)
const fromHex=h=>lum(...h.slice(1).match(/../g).map(x=>parseInt(x,16)))
test('repeatable fine mold-etch stipple with correlated satin roughness and faint curved flow mark',()=>{
 const a=mattePlasticMaps(45,true),b=mattePlasticMaps(45,true),c=mattePlasticMaps(46,true),e=mattePlasticMaps(45,true,true),d=mattePlasticMaps(45,false)
 assert.deepEqual(a,b);assert.notDeepEqual(a.normal,c.normal);assert.notDeepEqual(a.color,c.color)
 assert.equal(a.size,128);assert.equal(e.size,64);assert.equal(d.size,256)
 let lo=255,hi=0,changed=0,sumP=0,sumR=0,sumPR=0,sumH=0,sumPH=0,seenSeam=0
 const n=a.height.length
 for(let k=0;k<n;k++){
   const i=k*4,p=a.pits[k],r=a.roughness[i]
   assert.ok((lum(a.color[i],a.color[i+1],a.color[i+2])+.05)/(fromHex('#172936')+.05)>7)
   assert.equal(a.color[i+3],255);assert.equal(a.normal[i+3],255)
   assert.ok(a.normal[i+2]>=252)
   lo=Math.min(lo,r);hi=Math.max(hi,r);changed+=a.normal[i]!==128||a.normal[i+1]!==128
   sumP+=p;sumR+=r;sumPR+=p*r;sumH+=a.height[k];sumPH+=p*a.height[k]
   if(a.seams[k]>.5)seenSeam++
 }
 assert.ok(lo>=175&&hi<=225&&hi-lo>14);assert.ok(changed>n*.75)
 assert.ok(sumPR/n-sumP*sumR/n/n>.3)
 assert.ok(sumPH/n-sumP*sumH/n/n<-.002)
 assert.ok(seenSeam>70 && seenSeam<n*.035,'restrained mold flow seam')
 assert.ok(e.roughness.every((v,i)=>i%4===3||v<165),'independent smoother cutoff edge')
})
test('physical opaque ABS-style material, mobile texture limit, contrast and host disposal',()=>{
 const ctx={mode:'front',width:10,height:6.25,seed:45,mobile:true}
 for(const c of [ctx,{...ctx,mode:'back',mobile:false}]){
   const m=matte.create(c),s=m.surface,e=m.edge
   assert.equal(matte.kind,'material');assert.equal(matte.id,'matte-plastic')
   assert.ok(s instanceof THREE.MeshPhysicalMaterial&&e instanceof THREE.MeshPhysicalMaterial)
   assert.equal(s.metalness,0);assert.equal(s.transmission,0);assert.equal(s.ior,1.53);assert.equal(s.sheen,0)
   assert.equal(s.clearcoat,0);assert.ok(s.specularIntensity>.5)
   assert.notEqual(s.map,e.map);assert.equal(s.map.colorSpace,THREE.SRGBColorSpace)
   assert.equal(s.normalMap.colorSpace,THREE.NoColorSpace)
   assert.ok((fromHex(m.background)+.05)/(fromHex(m.ink)+.05)>7)
   assert.ok((fromHex(m.background)+.05)/(fromHex(m.accent)+.05)>4.5)
   assert.equal(m.dispose,undefined)
   const owned=[s,e,s.map,e.map,s.normalMap,e.normalMap,s.roughnessMap,e.roughnessMap]
   if(c.mobile)assert.equal(owned.slice(2).reduce((n,t)=>n+t.image.data.byteLength,0),245760)
   const disposed=new Map()
   for(const obj of owned)obj.addEventListener('dispose',()=>disposed.set(obj,(disposed.get(obj)||0)+1))
   disposeArt(new THREE.Group(),[s,e])
   assert.equal(disposed.size,8);assert.ok([...disposed.values()].every(x=>x===1))
 }
})
