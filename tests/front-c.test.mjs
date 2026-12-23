import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
const ids='art-deco bakery ceramics chef coffee craft dinosaurs fashion florist forest gardening japanese-zen music ocean origami pets'.split(' ')
const contexts=[
 {mode:'front',width:10,height:6.25,mobile:true,seed:272,bounds:{minX:1.90,maxX:4.65,minY:-2.65,maxY:2.1}},
 {mode:'front',width:6.25,height:10,mobile:true,seed:921,bounds:{minX:.7,maxX:2.8,minY:-4.2,maxY:-.3}},
 {mode:'front',width:10,height:6.25,mobile:false,seed:11,bounds:{minX:1.90,maxX:4.65,minY:-2.65,maxY:2.1}},
]
function geometrySignature(group){let sig=[];group.traverse(o=>{if(o.isMesh)sig.push([o.name,o.geometry.type,o.geometry.attributes.position.count,o.material.color?.getHex()].join(':'))});return sig.sort().join('|')}
function transforms(group){let sig=[];group.traverse(o=>{sig.push([...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()].map(x=>x.toFixed(6)).join(','))});return sig.join('|')}
function release(a){let gs=new Set(),ms=new Set(),ts=new Set();a.group.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(let m of [].concat(o.material)){ms.add(m);for(let v of Object.values(m))if(v?.isTexture)ts.add(v)}});for(let g of gs)g.dispose();for(let m of ms)m.dispose();for(let t of ts)t.dispose();a.dispose?.()}
const fronts=new Set()
for(const id of ids){
 const theme=(await import('../src/assets/themes/'+id+'/index.ts')).default
 test(id+' front model unique to its face, deterministic motion and mobile bounds',()=>{
  for(const ctx of contexts){
    const front=theme.create(ctx),rear=theme.create({...ctx,mode:'back'}),twin=theme.create(ctx)
    try{
      const signature=geometrySignature(front.group)
      assert.notEqual(signature,geometrySignature(rear.group))
      assert.equal(signature,geometrySignature(twin.group))
      assert.ok(signature.split('|').length>=8)
      if(ctx===contexts[0]){assert.ok(!fronts.has(signature));fronts.add(signature)}
      const sig=transforms(front.group);front.update({time:7.1,delta:.05,motion:true});twin.update({time:7.1,delta:99,motion:true})
      assert.notEqual(transforms(front.group),sig);assert.equal(transforms(front.group),transforms(twin.group))
      const paused=transforms(front.group);front.update({time:200,delta:99,motion:false});assert.equal(transforms(front.group),paused)
      let tris=0,meshes=0;front.group.traverse(o=>{if(o.isMesh){meshes++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}})
      assert.ok(meshes<160&&tris<27000,`${meshes} ${tris}`)
      for(let i=0;i<94;i++){front.update({time:i*.43-2,delta:.2,motion:true});front.group.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(front.group,true),r=ctx.bounds
        assert.ok(b.min.x>=r.minX-.01&&b.max.x<=r.maxX+.01&&b.min.y>=r.minY-.01&&b.max.y<=r.maxY+.01,JSON.stringify({b,r,id,i}))
      }
      let b=new THREE.Box3().setFromObject(front.group,true),d=b.getSize(new THREE.Vector3());assert.ok(d.x/(ctx.bounds.maxX-ctx.bounds.minX)>.55||d.y/(ctx.bounds.maxY-ctx.bounds.minY)>.55)
    }finally{release(front);release(rear);release(twin)}
  }
 })
}
