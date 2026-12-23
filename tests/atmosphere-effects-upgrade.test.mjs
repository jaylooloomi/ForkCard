import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
const ids='aurora cloud-drift mist smoke ocean-ripples waterfall-mist lightning-glow rainbow-prism galaxy-dust ink-swirls soft-bokeh light-rays water-droplets snow underwater-bubbles tiny-snow-crystals volcanic-eruption digital-rain'.split(' ')
const bounds={minX:-4.68,maxX:4.68,minY:-2.84,maxY:2.84}
const ctx={width:10,height:6.25,seed:122,mode:'front',mobile:true,bounds}
function stats(i){
 const box=new THREE.Box3();let draws=0,tris=0
 i.group.traverse(o=>{if(o.isMesh){draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1);if(o.isInstancedMesh)o.computeBoundingBox()}})
 i.group.updateMatrixWorld(true);box.setFromObject(i.group)
 return{box,draws,tris}
}
function pose(i){let out=[];i.group.traverse(o=>{if(o.isInstancedMesh)out.push(...o.instanceMatrix.array);if(o.material?.uniforms)for(let u of Object.values(o.material.uniforms)){const v=u.value;if(typeof v==='number')out.push(v);else if(v?.toArray)out.push(...v.toArray());else if(Array.isArray(v))for(let x of v)if(x?.toArray)out.push(...x.toArray())}if(o.isMesh)out.push(...o.position.toArray(),...o.quaternion.toArray())});return out}
test('18 upgraded atmospheres move safely across full-card bounds on both faces, retain bounded render cost',async()=>{
 for(const id of ids){const {default:asset}=await import('../src/assets/effects/'+id+'/index.ts')
 for(const mobile of [true,false]) for(const mode of ['front','back']){
  const a=asset.create({...ctx,mobile,mode});try{
   const env=new THREE.Box3();let motion=false,draws=0,tris=0
   a.update({time:0,motion:true,delta:.1});const first=pose(a)
   for(let n=0;n<30;n++){
    a.update({time:n*.57,motion:true,delta:.57});const b=stats(a)
    env.union(b.box);draws=Math.max(draws,b.draws);tris=Math.max(tris,b.tris);motion ||= JSON.stringify(pose(a))!==JSON.stringify(first)
    assert.ok(b.box.min.x>=bounds.minX-.001&&b.box.max.x<=bounds.maxX+.001&&b.box.min.y>=bounds.minY-.001&&b.box.max.y<=bounds.maxY+.001,id+' '+JSON.stringify(b.box))
   }
   assert.ok(motion,id+' no animated geometry/uniform change')
   assert.ok(draws<=(id==='volcanic-eruption'?16:2),id+' draw budget '+draws)
   assert.ok(!mobile||tris<10000,id+' mobile triangle budget '+tris)
   const size=env.getSize(new THREE.Vector3())
   assert.ok(size.x>1.1&&size.y>1.1,id+' inadequate effect envelope')
   console.log(id,mode,mobile?'mobile':'desktop',draws,Math.round(tris),size.x.toFixed(2),size.y.toFixed(2))
  }finally{a.dispose?.();a.group.traverse(o=>{if(o.isMesh){o.dispose?.();o.geometry.dispose();for(const m of [].concat(o.material)){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose()}}})}
 }
 }
})
