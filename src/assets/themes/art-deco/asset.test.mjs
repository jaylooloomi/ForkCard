import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import theme from './index.ts'
const base={mode:'front',width:10,height:6.25,mobile:true,seed:237,bounds:{minX:-4.35,maxX:4.05,minY:-2.85,maxY:.22}}
const layouts=[base,{...base,mode:'back',bounds:{...base.bounds,maxY:.55}},{...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}},{...base,width:6.25,height:10,mode:'back',bounds:{minX:-2.72,maxX:2.72,minY:-4.4,maxY:-1.14}},{...base,mobile:false,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
function named(i,n){const o=i.group.getObjectByName('art-deco:'+n);assert.ok(o,n);return o}
function inspect(i){const geos=new Set(),mats=new Set(),textures=new Set();let draws=0,tris=0;i.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)}if(o.isMesh){draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)}});return{geos,mats,textures,draws,tris}}
function release(i){const s=inspect(i);for(const g of s.geos)g.dispose();for(const m of s.mats)m.dispose();for(const t of s.textures)t.dispose();i.dispose?.()}
test('art-deco: genuine stepped facade, relief fan, raised flutes, safe bounds and mobile budget',()=>{
 assert.equal(theme.id,'art-deco');assert.equal(theme.kind,'theme')
 for(const ctx of layouts){const a=theme.create(ctx);try{
  const facade=named(a,'stepped-main-facade').geometry;assert.ok(facade instanceof THREE.ExtrudeGeometry);assert.ok(new Set(Array.from(facade.attributes.position.array.filter((_,i)=>i%3===1)).map(x=>x.toFixed(3))).size>=8)
  const fan=named(a,'sunburst-fan');assert.equal(fan.children.length,9);assert.ok(fan.children.every(x=>x.geometry instanceof THREE.ExtrudeGeometry))
  assert.equal(named(a,'raised-column-flutes').count,12)
  const s=inspect(a);assert.ok(s.draws<=75,s.draws);if(ctx.mobile)assert.ok(s.tris<=25000,s.tris)
  for(let k=0;k<240;k++){a.update({time:k*.12-5,delta:.12,motion:true});a.group.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(a.group,true),r=ctx.bounds;assert.ok(b.min.x>=r.minX-1e-5&&b.max.x<=r.maxX+1e-5&&b.min.y>=r.minY-1e-5&&b.max.y<=r.maxY+1e-5,JSON.stringify({b,r}))}
  console.log(ctx.mode,ctx.mobile?'mobile':'desktop',s.draws,s.tris)
 }finally{release(a)}}
 const empty=theme.create({...base,bounds:{minX:0,maxX:0,minY:0,maxY:0}});assert.equal(inspect(empty).draws,0)
})
test('art-deco: seeded terrazzo, revolving medallion, gentle light, reduced motion and exact-once reachable disposal',()=>{
 const a=theme.create(base),b=theme.create(base),c=theme.create({...base,seed:921})
 const sig=i=>[Array.from(named(i,'terrazzo-platform').material.map.image.data),named(i,'rosette-rotor').rotation.z,named(i,'lit-window-1').material.emissiveIntensity]
 try{const before=sig(a);a.update({time:20,delta:.016,motion:true});b.update({time:20,delta:99,motion:true});c.update({time:20,delta:.016,motion:true});assert.notEqual(sig(a)[1],before[1]);assert.notEqual(sig(a)[2],before[2]);assert.deepEqual(sig(a),sig(b));assert.notDeepEqual(sig(a)[0],sig(c)[0]);assert.ok(sig(a)[2]>=.23&&sig(a)[2]<=.295)
 const still=sig(a);a.update({time:55,delta:20,motion:false});assert.deepEqual(sig(a),still);a.update({time:NaN,delta:NaN,motion:true});assert.deepEqual(sig(a),still)
 const s=inspect(a);assert.equal(s.textures.size,1);let disposed=0;for(const x of [...s.geos,...s.mats,...s.textures])x.addEventListener('dispose',()=>disposed++);release(a);assert.equal(disposed,s.geos.size+s.mats.size+s.textures.size)
 }finally{release(b);release(c)}
})
