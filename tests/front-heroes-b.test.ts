import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import {disposeArt} from '../src/assets/runtime.ts'
import type {ArtworkContext,ThemeAsset} from '../src/assets/contract.ts'
const names={accounting:'abacus-bead',consulting:'decision-token',finance:'vault-dial',investment:'portfolio-allocation-wheel',insurance:'protective-shield',law:'gavel-hinge',education:'turning-book-page',medicine:'stethoscope-bell',dentistry:'moving-brush',pharmacy:'grinding-pestle','real-estate':'opening-door-hinge','interior-design':'swinging-pendant','graphic-design':'print-color-swatch',illustration:'painting-brush',filmmaking:'spinning-film-reel',travel:'itinerary-aircraft'}
const frontBounds={minX:1.9,maxX:4.65,minY:-2.65,maxY:2.1},backBounds={minX:-4.35,maxX:3.25,minY:-2.85,maxY:-.7}
const info=(g:THREE.Group)=>{let draws=0,tris=0;const types:string[]=[],nodes:string[]=[];g.traverse(o=>{if(o instanceof THREE.Mesh){draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;types.push(o.geometry.type);nodes.push(o.name)}});return {draws,tris,signature:[types,nodes]}}
const pose=(o:THREE.Object3D)=>[...o.position.toArray(),...o.rotation.toArray().slice(0,3),...o.scale.toArray()]
for(const [id,movingName] of Object.entries(names))test(id+' independent front hero geometry, meaningful animation, mobile bounds and resources',async()=>{
 const {default:asset}=await import('../src/assets/themes/'+id+'/index.ts') as {default:ThemeAsset}
 for(const mobile of [true,false]){
  const ctx:ArtworkContext={mode:'front',width:10,height:6.25,seed:104,mobile,bounds:frontBounds}
  const f=asset.create(ctx),d=asset.create(ctx),b=asset.create({...ctx,mode:'back',bounds:backBounds})
  try{
   const data=info(f.group),rear=info(b.group);assert.ok(data.draws>=6&&data.draws<=65,id+' draw budget '+data.draws);assert.ok(data.tris<=(mobile?30000:90000),id+' triangle budget '+data.tris)
   assert.notDeepEqual(data.signature,rear.signature,'front cannot merely scale rear');assert.equal(f.group.name,'theme:'+id+':front-hero')
   const moving=f.group.getObjectByName(movingName),other=d.group.getObjectByName(movingName);assert.ok(moving&&other)
   const old=pose(moving),env=new THREE.Box3()
   for(let i=0;i<24;i++){f.update({time:i*.33,delta:.03,motion:true});d.update({time:i*.33,delta:.14,motion:true});assert.deepEqual(pose(moving),pose(other))
    f.group.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(f.group,true);env.union(box)
    assert.ok(box.min.x>=frontBounds.minX-1e-5&&box.max.x<=frontBounds.maxX+1e-5&&box.min.y>=frontBounds.minY-1e-5&&box.max.y<=frontBounds.maxY+1e-5,id+' art crosses protected bounds')
   }
   assert.notDeepEqual(pose(moving),old);const size=env.getSize(new THREE.Vector3());assert.ok(size.x/(frontBounds.maxX-frontBounds.minX)>.7||size.y/(frontBounds.maxY-frontBounds.minY)>.7,'hero too tiny')
   const still=pose(moving);f.update({time:99,delta:1,motion:false});assert.deepEqual(pose(moving),still);f.update({time:NaN,delta:NaN,motion:true});assert.deepEqual(pose(moving),still)
   const resources=new Set<THREE.BufferGeometry|THREE.Material>();f.group.traverse(o=>{if(o instanceof THREE.Mesh){resources.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])resources.add(m)}})
   let disposed=0;for(const r of resources)r.addEventListener('dispose',()=>disposed++);disposeArt(f.group);assert.equal(disposed,resources.size)
  }finally{disposeArt(d.group);disposeArt(b.group)}
 }
 const invalid=asset.create({mode:'front',width:10,height:6.25,mobile:true,seed:1,bounds:{minX:0,maxX:0,minY:0,maxY:0}});assert.equal(info(invalid.group).draws,0)
})
