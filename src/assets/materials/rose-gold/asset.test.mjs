import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import rose,{roseGoldMaps} from './index.ts'
const ctx={seed:405,mobile:true,width:10,height:6.25,mode:'front'}
const luminance=hex=>{const channels=hex.match(/[a-f0-9]{2}/ig).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*channels[0]+.7152*channels[1]+.0722*channels[2]}
test('rose gold is physical conductor with curved anisotropic map, polished edge, contrast and bounded textures',()=>{
 const {surface,edge,ink,accent,background}=rose.create(ctx)
 assert.equal(rose.id,'rose-gold')
 assert.ok(surface instanceof THREE.MeshPhysicalMaterial)
 assert.ok(edge instanceof THREE.MeshPhysicalMaterial)
 assert.equal(edge.metalness,1); assert.equal(surface.metalness,1)
 assert.ok(surface.anisotropy>=.5);assert.ok(edge.roughness<surface.roughness*.3)
 assert.equal(surface.map.colorSpace,THREE.SRGBColorSpace)
 const maps=[surface.map,surface.roughnessMap,surface.normalMap,surface.anisotropyMap]
 for(const map of maps){assert.equal(map.image.width,128);assert.equal(map.image.height,128)}
 for(const map of maps.slice(1))assert.equal(map.colorSpace,THREE.NoColorSpace)
 assert.equal(surface.envMap,edge.envMap);assert.equal(surface.envMap.mapping,THREE.EquirectangularReflectionMapping)
 assert.ok((luminance(background)+.05)/(luminance(ink)+.05)>7)
 assert.ok((luminance(background)+.05)/(luminance(accent)+.05)>4.5)
 const resources=new Set([...maps,surface.envMap]);let disposed=0
 for(const t of resources){t.addEventListener('dispose',()=>disposed++);t.dispose()}
 surface.dispose();edge.dispose();assert.equal(disposed,resources.size)
})
test('seeded rose alloy remains blush gold and distinct from yellow metal or raw copper',()=>{
 const a=roseGoldMaps(42,true),b=roseGoldMaps(42,true),c=roseGoldMaps(43,true),d=roseGoldMaps(42,false)
 assert.deepEqual(a.normal,b.normal);assert.deepEqual(a.anisotropy,b.anisotropy)
 assert.notDeepEqual(a.normal,c.normal)
 assert.equal(a.width*a.height,128*128);assert.equal(d.width*d.height,256*256)
 for(let i=0;i<a.albedo.length;i+=4){
  assert.ok(a.albedo[i]>225&&a.albedo[i+1]>175&&a.albedo[i+2]>158)
  assert.ok(a.albedo[i]-a.albedo[i+1]>43&&a.albedo[i+1]-a.albedo[i+2]<23)
 }
})
test('metal arc tangent orientation varies spatially and roughness follows satin grooves',()=>{
 const p=roseGoldMaps(21,true),w=p.width,h=p.height
 const tangent=(x,y)=>{const i=(y*w+x)*4;return [p.anisotropy[i]/127.5-1,p.anisotropy[i+1]/127.5-1]}
 const a=tangent(0,h-1),b=tangent(w-1,0)
 assert.ok(Math.abs(a[0]-b[0])>.2&&Math.abs(a[1]-b[1])>.2)
 let lo=0,hi=0,nl=0,nh=0,changed=0
 for(let i=0;i<p.polish.length;i++){
  const j=i*4,x=p.normal[j]/127.5-1,y=p.normal[j+1]/127.5-1,z=p.normal[j+2]/127.5-1
  assert.ok(Math.abs(Math.hypot(x,y,z)-1)<.012)
  if(Math.hypot(x,y)>.008)changed++
  if(p.polish[i]<.01){lo+=p.roughness[j];nl++}
  if(p.polish[i]>.5){hi+=p.roughness[j];nh++}
 }
 assert.ok(changed>p.polish.length*.3)
 assert.ok(nl>100&&nh>100&&hi/nh-lo/nl>20)
})
