import test from 'node:test'
import assert from 'node:assert/strict'
import chrome,{buildChromeStudio,buildChromePolish} from './index.ts'
test('studio rig is a bounded deterministic equirectangular map with distinct highlights/flag',()=>{
  for(const mobile of [true,false]){
    const a=buildChromeStudio(mobile),b=buildChromeStudio(mobile)
    assert.deepEqual(a,b)
    assert.equal(a.width,a.height*2)
    assert.ok(a.width<=512&&a.height<=256)
    assert.equal(a.data.byteLength,a.width*a.height*4)
    const channel:number[]=[]
    for(let i=0;i<a.data.length;i+=4){channel.push(a.data[i]);assert.equal(a.data[i+3],255)}
    assert.ok(Math.max(...channel.slice(0,Math.min(60000,channel.length)))>=245)
    let min=255,max=0
    for(const x of channel){min=Math.min(min,x);max=Math.max(max,x)}
    assert.ok(min<100&&max>245,'visible key/flag contrast')
  }
})
test('polish map is repeatable, seeded, fine-grained and bounded',()=>{
  const a=buildChromePolish(42,true),b=buildChromePolish(42,true),c=buildChromePolish(44,true)
  assert.deepEqual(a,b);assert.notDeepEqual(a.data,c.data)
  assert.deepEqual([a.width,a.height],[128,128])
  for(let i=0;i<a.data.length;i+=4){
    assert.ok(a.data[i]>=225&&a.data[i]<=250)
    assert.equal(a.data[i+1],a.data[i]);assert.equal(a.data[i+2],a.data[i])
    assert.equal(a.data[i+3],255)
  }
})
test('chrome has true mirror PBR response and unique per-instance resources',()=>{
  const ctx={mode:'front' as const,width:6,height:10,seed:42,mobile:true}
  const a=chrome.create(ctx),b=chrome.create({...ctx,mode:'back'})
  assert.equal(a.surface.type,'MeshPhysicalMaterial')
  assert.equal(a.surface.metalness,1);assert.ok(a.surface.roughness<.1)
  assert.equal(a.surface.anisotropy,0)
  assert.ok(a.surface.envMap&&a.surface.roughnessMap)
  assert.equal(a.surface.envMap,a.edge.envMap,'share environment once per card')
  assert.notEqual(a.surface.envMap,b.surface.envMap)
  assert.equal(a.surface.envMap.colorSpace,'srgb')
  assert.equal(a.surface.roughnessMap.colorSpace,'')
  assert.ok(a.surface.roughnessMap.generateMipmaps)
  assert.ok(a.edge.roughness<a.surface.roughness)
  for(const asset of [a,b]){
    const resources=new Set([asset.surface.envMap,asset.surface.roughnessMap,asset.edge.envMap])
    assert.equal(resources.size,2)
    let count=0
    for(const tex of resources){tex!.addEventListener('dispose',()=>count++);tex!.dispose()}
    assert.equal(count,2)
    asset.surface.dispose();asset.edge.dispose()
  }
})
