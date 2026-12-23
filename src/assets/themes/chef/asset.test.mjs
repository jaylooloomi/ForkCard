import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import asset from './index.ts'
const base={mode:'front',width:10,height:6.25,mobile:true,seed:4362,bounds:{minX:-4.35,maxX:3.25,minY:-2.85,maxY:.48}}
const layouts=[base,{...base,mode:'back'},{...base,mobile:false,bounds:{minX:.9,maxX:3.25,minY:-2.85,maxY:-.48}},{...base,mobile:false,mode:'back',bounds:{minX:-4.35,maxX:3.25,minY:-2.85,maxY:-.7}},{...base,width:6.25,height:10,bounds:{minX:-2.8,maxX:2.8,minY:-4.5,maxY:-.8}}]
function inspect(i){const geos=new Set(),materials=new Set(),textures=new Set();let draws=0,tris=0
  i.group.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){materials.add(m);for(const value of Object.values(m))if(value?.isTexture)textures.add(value)}if(o.isMesh){draws++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1)}})
  return {geos,materials,textures,draws,tris}}
function release(i){const s=inspect(i);for(const o of [...s.geos,...s.materials,...s.textures])o.dispose();i.dispose?.()}
const get=(i,n)=>i.group.getObjectByName('chef:'+n)
test('real skillet, plate, garnish and steam move in host-safe region',()=>{
  for(const c of layouts){const i=asset.create(c),d=inspect(i)
    try{
      assert.ok(d.draws<=75,'draws '+d.draws);assert.ok(d.tris<=(c.mobile?25000:80000),'triangles '+d.tris)
      assert.ok(get(i,'hollow-skillet').geometry.isLatheGeometry || get(i,'hollow-skillet').geometry.type==='LatheGeometry')
      assert.ok(get(i,'ceramic-plate').geometry.type==='LatheGeometry')
      for(const name of ['hollow-skillet','ceramic-plate']){
        const g=get(i,name).geometry,p=g.attributes.position,n=g.attributes.normal
        let up=0
        for(let j=0;j<p.count;j++){if(Math.abs(Math.hypot(p.getX(j),p.getZ(j))-.23)<1e-5&&name==='hollow-skillet'&&p.getY(j)>.045&&n.getY(j)>.8)up++;
          if(Math.abs(Math.hypot(p.getX(j),p.getZ(j))-.28)<1e-5&&name==='ceramic-plate'&&p.getY(j)>.03&&n.getY(j)>.8)up++}
        assert.ok(up>10,'interior floor normals must face upwards: '+name)
      }
      assert.ok(get(i,'steam-0').material.isShaderMaterial)
      assert.ok(get(i,'carried-garnish').geometry.attributes.normal.count>100)
      console.log(c.mode,c.mobile?'mobile':'desktop',d.draws,d.tris)
      let lo=Infinity,hi=-Infinity
      for(let k=0;k<240;k++){
        i.update({time:k*.137-4,delta:.137,motion:true})
        const x=get(i,'plating-spoon').position.x;lo=Math.min(lo,x);hi=Math.max(hi,x)
        const bounds=new THREE.Box3().setFromObject(i.group,true)
        assert.ok(bounds.min.x>=c.bounds.minX-1e-5,bounds.min.x);assert.ok(bounds.max.x<=c.bounds.maxX+1e-5,bounds.max.x)
        assert.ok(bounds.min.y>=c.bounds.minY-1e-5,bounds.min.y);assert.ok(bounds.max.y<=c.bounds.maxY+1e-5,bounds.max.y)
      }
      assert.ok(hi-lo>.9,'no garnish travel')
    }finally{release(i)}
  }
  assert.equal(inspect(asset.create({...base,bounds:{minX:0,maxX:0,minY:0,maxY:0}})).draws,0)
})
test('seeded texture, deterministic animation, reduced motion, resource cleanup',()=>{
  const a=asset.create(base),b=asset.create(base),c=asset.create({...base,seed:8129})
  try{
    const grain=i=>[...inspect(i).textures].find(t=>t.name==='chef:walnut-grain').image.data
    assert.deepEqual(grain(a),grain(b));assert.notDeepEqual(grain(a),grain(c))
    const state=i=>[get(i,'plating-spoon').position.toArray(),get(i,'steam-0').scale.toArray(),get(i,'steam-0').rotation.y]
    a.update({time:1,delta:.2,motion:true});b.update({time:1,delta:.01,motion:true})
    assert.deepEqual(state(a),state(b));a.update({time:4.2,delta:.2,motion:true});assert.notDeepEqual(state(a),state(b))
    a.update({time:2,motion:false,delta:0});const rest=state(a)
    b.update({time:999,motion:false,delta:0});assert.deepEqual(rest,state(b))
    a.update({time:NaN,motion:true,delta:0});assert.deepEqual(state(a),rest)
    const d=inspect(a);let count=0;for(const o of [...d.geos,...d.materials,...d.textures])o.addEventListener('dispose',()=>count++)
    release(a);assert.equal(count,d.geos.size+d.materials.size+d.textures.size)
  }finally{release(b);release(c)}
})
