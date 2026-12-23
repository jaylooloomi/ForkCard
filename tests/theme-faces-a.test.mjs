import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { artworkBounds,disposeArt } from '../src/assets/runtime.ts'
const ids='climbing cycling ic-design industrial-pc factory-automation mechanical-cad architecture astronomy aviation sailing space-station software cyberpunk game-development retro-arcade science-lab photography'.split(' ')
function snapshot(group){let result=[];group.traverse(o=>{if(o.isMesh||o.isGroup)result.push([o.name,o.position.toArray(),o.quaternion.toArray(),o.scale.toArray(),o.geometry?.type])});return result}
function stats(group){let draws=0,tris=0,signature=[];group.traverse(o=>{if(o.isMesh){draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position?.count??0)/3*(o.count??1);signature.push([o.name,o.geometry.type])}});return {draws,tris,signature}}
test('17 front hero models are distinct from their own preserved back, unique and animated within protected layout',async()=>{
 const allSignatures=new Set()
 for(const id of ids){const {default:theme}=await import('../src/assets/themes/'+id+'/index.ts')
 for(const mobile of [true,false]){
  const ctx={width:10,height:6.25,seed:813,mobile};const bounds=artworkBounds('front','theme',mobile)
  const a=theme.create({...ctx,mode:'front',bounds});const b=theme.create({...ctx,mode:'back',bounds:artworkBounds('back','theme',mobile)})
  try{
   const sa=stats(a.group),sb=stats(b.group)
   assert.ok(sa.draws>=9&&sa.draws<=90,id+' draw calls '+sa.draws);assert.ok(!mobile||sa.tris<=14000,id+' mobile triangles '+sa.tris)
   assert.notDeepEqual(sa.signature,sb.signature,id+' scene must differ beyond position/scale')
   if(mobile){const sig=JSON.stringify(sa.signature);assert.ok(!allSignatures.has(sig),id+' duplicated front structure');allSignatures.add(sig)}
   a.update({time:0,delta:.016,motion:true});const first=snapshot(a.group);a.update({time:1.5,delta:.016,motion:true});assert.notDeepEqual(snapshot(a.group),first,id+' motion')
   for(let i=0;i<64;i++){const time=i*.37-3;a.update({time,delta:.016,motion:true});const bb=new THREE.Box3().setFromObject(a.group,true)
    assert.ok(bb.min.x>=bounds.minX-1e-5&&bb.max.x<=bounds.maxX+1e-5&&bb.min.y>=bounds.minY-1e-5&&bb.max.y<=bounds.maxY+1e-5,id+' '+time+' bounds '+JSON.stringify(bb))}
   a.update({time:88,delta:1,motion:false});assert.deepEqual(snapshot(a.group),first,id+' reduced motion')
   a.update({time:NaN,delta:1,motion:true});assert.deepEqual(snapshot(a.group),first,id+' invalid time')
   console.log(id,mobile?'mobile':'desktop',sa.draws,sa.tris)
  }finally{a.dispose?.();disposeArt(a.group);b.dispose?.();disposeArt(b.group)}
 }
 }
 assert.equal(allSignatures.size,17)
})
