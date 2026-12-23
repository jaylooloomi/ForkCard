import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import theme from './index.ts'
const createBack=ctx=>theme.create({...ctx,mode:'back'})
const base={mode:'front',width:10,height:6.25,mobile:true,seed:237,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},{...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},{...base,width:6.25,height:10,mode:'back',bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},{...base,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
function named(i,n){const obj=i.group.getObjectByName('retro-arcade:'+n);assert.ok(obj,n);return obj}
function inspect(i){const geos=new Set(),mats=new Set(),textures=new Set();let draws=0,tris=0;i.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)}if(o.isMesh){draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)}});return {geos,mats,textures,draws,tris}}
function release(i){const s=inspect(i);for(const g of s.geos)g.dispose();for(const m of s.mats)m.dispose();for(const t of s.textures)t.dispose();i.dispose?.()}
function signature(i){const scr=named(i,'curved-crt-glass');return [Array.from(scr.material.map.image.data),named(i,'joystick-pivot').rotation.toArray(),named(i,'mechanical-button-0').position.y]}
test('retro-arcade: true extruded arcade machine, curved CRT, safe layout and mobile budget',()=>{
 assert.equal(theme.kind,'theme');assert.equal(theme.id,'retro-arcade')
 for(const ctx of layouts){const i=createBack(ctx);try{
  assert.ok(named(i,'cabinet-shaped-case').geometry instanceof THREE.ExtrudeGeometry)
  const p=named(i,'curved-crt-glass').geometry.attributes.position,z=new Set();for(let k=0;k<p.count;k++)z.add(p.getZ(k).toFixed(5));assert.ok(z.size>20)
  const s=inspect(i);assert.ok(s.draws<=75,s.draws);if(ctx.mobile)assert.ok(s.tris<=25000,s.tris)
  for(let k=0;k<240;k++){i.update({time:k*.09-5,delta:.09,motion:true});i.group.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(i.group,true),r=ctx.bounds;assert.ok(b.min.x>=r.minX-1e-5&&b.max.x<=r.maxX+1e-5&&b.min.y>=r.minY-1e-5&&b.max.y<=r.maxY+1e-5,JSON.stringify({b,r}))}
  console.log(ctx.mode,ctx.mobile?'mobile':'desktop',s.draws,s.tris)
 }finally{release(i)}}
 const empty=createBack({...base,bounds:{minX:0,maxX:0,minY:0,maxY:0}});assert.equal(inspect(empty).draws,0)
})
test('retro-arcade: original animated CRT graphics, controls, seeded motion, low motion and exact reachable cleanup',()=>{
 const a=createBack(base),b=createBack(base),c=createBack({...base,seed:921})
 try{
  const before=signature(a);a.update({time:4.7,delta:.016,motion:true});b.update({time:4.7,delta:111,motion:true});c.update({time:4.7,delta:.016,motion:true})
  assert.notDeepEqual(signature(a)[0],before[0]);assert.notDeepEqual(signature(a)[1],before[1]);assert.deepEqual(signature(a),signature(b));assert.notDeepEqual(signature(a),signature(c))
  const still=signature(a);a.update({time:55,delta:20,motion:false});assert.deepEqual(signature(a),still);a.update({time:NaN,delta:NaN,motion:true});assert.deepEqual(signature(a),still)
  const s=inspect(a);assert.equal(s.textures.size,2);let disposed=0;for(const x of [...s.geos,...s.mats,...s.textures])x.addEventListener('dispose',()=>disposed++)
  release(a);assert.equal(disposed,s.geos.size+s.mats.size+s.textures.size)
 }finally{release(b);release(c)}
})
