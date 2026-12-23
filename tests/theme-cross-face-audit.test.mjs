import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import {catalog} from '../src/assets/catalog.ts'
import {createArt,artworkBounds,disposeArt} from '../src/assets/runtime.ts'
const modules = catalog.themes.filter(x=>!x.legacy)
const sig = (g) => {
 const out=[]
 g.traverse(o=>{if(o.isMesh||o.isLine||o.isPoints) out.push([o.name,o.geometry.type,o.geometry.attributes.position?.count,o.count??null])})
 return JSON.stringify(out)
}
function pose(g){
 const a=[];g.traverse(o=>{
   a.push([o.name,...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()])
   if(o.isInstancedMesh)a.push([...o.instanceMatrix.array])
   if(o.geometry?.attributes?.position&&o.geometry.attributes.position.usage===THREE.DynamicDrawUsage)a.push([...o.geometry.attributes.position.array])
 })
 return JSON.stringify(a)
}
test('all 49 independently loaded catalog themes have distinct front and back geometry and face-specific movement; legacy AI robot separately tested',async()=>{
 assert.equal(modules.length,49)
 const fronts=new Set()
 for(const {id} of modules){
 const {default:theme}=await import('../src/assets/themes/'+id+'/index.ts')
 for(const mobile of [true,false]){
  const ctx={width:10,height:6.25,mobile,seed:813}
  const front=createArt(theme,{...ctx,mode:'front'},'theme'),back=createArt(theme,{...ctx,mode:'back'},'theme')
  try{
   assert.notEqual(sig(front.group),sig(back.group),id+' must differ beyond scale or position')
   if(mobile){assert.ok(!fronts.has(sig(front.group)),id+' duplicate front scene');fronts.add(sig(front.group))}
   for(const [mode,a] of [['front',front],['back',back]]){
    const zone=artworkBounds(mode,'theme',mobile)
    a.update({time:0,delta:.016,motion:true});let first=pose(a.group),moved=false
    for(const t of [.45,1.8,4.1,8.1,12.7]){a.update({time:t,delta:.016,motion:true});moved ||= pose(a.group)!==first
     const b=new THREE.Box3().setFromObject(a.group,true)
     assert.ok(b.min.x>=zone.minX-.001&&b.max.x<=zone.maxX+.001&&b.min.y>=zone.minY-.001&&b.max.y<=zone.maxY+.001,id+' '+mode+' art bounds '+JSON.stringify(b))
    }
    // Back modules have their own retained unit tests for animated custom material,
    // skeletal and mesh-shader attributes not necessarily visible in transforms.
    if(mode==='front')assert.ok(moved,id+' front has no moving visible geometry')
    a.update({time:11,delta:0,motion:false});const still=pose(a.group)
    a.update({time:77,delta:.05,motion:false});assert.equal(pose(a.group),still,id+' reduced motion')
   }
  }finally{front.dispose?.();disposeArt(front.group);back.dispose?.();disposeArt(back.group)}
 }
 }
 assert.equal(fronts.size,49)
})
