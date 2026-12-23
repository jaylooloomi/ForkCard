import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { readdirSync } from 'node:fs'
import { catalog } from '../src/assets/catalog.ts'
import { createArt, artworkBounds, effectBounds, disposeArt, maskEffectArt } from '../src/assets/runtime.ts'
const base=new URL('../src/assets/effects/',import.meta.url)
const names=readdirSync(base,{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>e.name)
const times=[0,.5,1,3,7,15,30,90]
const results=[]
function coverage(root,extent){
 root.updateMatrixWorld(true)
 const p=new THREE.Vector3(),instance=new THREE.Matrix4(),world=new THREE.Matrix4()
 let draws=0,faces=0
 root.traverse(obj=>{
  if(!(obj instanceof THREE.Mesh||obj instanceof THREE.Line||obj instanceof THREE.Points))return
  draws++
  const attr=obj.geometry.getAttribute('position')
  if(!attr)return
  const n=obj instanceof THREE.InstancedMesh?obj.count:1
  faces+=n*(obj.geometry.index?.count??attr.count)/3
  for(let i=0;i<n;i++){
   if(obj instanceof THREE.InstancedMesh){obj.getMatrixAt(i,instance);world.multiplyMatrices(obj.matrixWorld,instance)}
   else world.copy(obj.matrixWorld)
   for(let j=0;j<attr.count;j++){p.fromBufferAttribute(attr,j).applyMatrix4(world);assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y));extent.expandByPoint(p)}
  }
 })
 return {draws,faces}
}
test('all native effects expand beyond the legacy gutter with bounded real geometry and composition masks',async()=>{
 const expected=catalog.effects.filter(e=>e.id!=='none'&&e.id!=='rain').map(e=>e.id).sort()
 assert.deepEqual([...names].sort(),expected)
 for(const id of names){
  const mod=(await import(new URL(id+'/index.ts',base))).default
  for(const mode of ['front','back'])for(const mobile of [false,true]){
   const ctx={mode,width:10,height:6.25,seed:813,mobile}
   const a=createArt(mod,ctx,'effect'),extent=new THREE.Box3()
   let budget={draws:0,faces:0}
   try{
    for(const time of times){
     a.update({time,delta:.016,motion:true})
     const sample=coverage(a.group,extent)
     budget.draws=Math.max(budget.draws,sample.draws);budget.faces=Math.max(budget.faces,sample.faces)
    }
    const broad=artworkBounds(mode,'effect',mobile),actual=effectBounds(mode,id,mobile)
    const size=extent.getSize(new THREE.Vector3())
    assert.ok(extent.min.x>=broad.minX-.002&&extent.max.x<=broad.maxX+.002&&extent.min.y>=broad.minY-.002&&extent.max.y<=broad.maxY+.002,id+' overflow '+JSON.stringify(extent))
    const localized=false
    assert.deepEqual(actual,broad)
    if(id==='flame')assert.ok(size.x>=9&&size.y>=5.5)
    if(id==='tiny-snow-crystals')assert.ok(size.x>=8,id+' must distribute all six mobile flakes across the card: '+size.x)
    const result={id,mode,mobile,w:+size.x.toFixed(3),h:+size.y.toFixed(3),draws:budget.draws,faces:Math.round(budget.faces)}
    results.push(result)
    assert.ok(size.x>=(localized?1.05:2.9)&&size.y>=(localized?.8:1.7),id+' narrow coverage '+JSON.stringify(result))
    assert.ok(budget.draws<=32&&(!mobile||budget.faces<=45000),id+' mobile budget '+JSON.stringify(result))
    const mats=new Set()
    a.group.traverse(obj=>{if(obj.material)for(const material of Array.isArray(obj.material)?obj.material:[obj.material])mats.add(material)})
    for(const m of mats){
      assert.equal(m.transparent,true);assert.equal(m.depthWrite,false);assert.equal(m.depthTest,false)
      if(m instanceof THREE.ShaderMaterial){
       assert.match(m.vertexShader,/vForkEffectNdc=gl_Position\.xy/)
       assert.match(m.fragmentShader,/gl_FragColor\.a\*=forkEffectMask/)
       assert.ok(m.fragmentShader.includes(mode==='back'?'smoothstep(.68,.76,p.x)':'float qrMask=0.0'))
      }else{
       const base=m instanceof THREE.MeshBasicMaterial?THREE.ShaderLib.basic:THREE.ShaderLib.standard
       const shader={vertexShader:base.vertexShader,fragmentShader:base.fragmentShader,uniforms:{}}
       m.onBeforeCompile(shader,{})
       assert.match(shader.vertexShader,/vForkEffectNdc=gl_Position\.xy/)
       assert.match(shader.fragmentShader,/gl_FragColor\.a\*=forkEffectMask/)
      }
    }
    a.update({time:99,delta:0,motion:false})
   }finally{a.dispose?.();disposeArt(a.group)}
  }
 }
 const min=results.reduce((agg,r)=>{{agg.w=Math.min(agg.w,r.w);agg.h=Math.min(agg.h,r.h)}return agg},{w:Infinity,h:Infinity})
 console.log('Full '+names.length+'-module composition results:',JSON.stringify(results))
 console.log('Non-localized union minimum:',min)
})
test('soft opacity mask preserves typography and QR and independent face-specific program keys',()=>{
 const a=new THREE.MeshBasicMaterial(),b=new THREE.MeshBasicMaterial()
 const one=new THREE.Group(),two=new THREE.Group()
 const plane=new THREE.PlaneGeometry(1,1)
 one.add(new THREE.Mesh(plane,a));two.add(new THREE.Mesh(plane,b))
 maskEffectArt(one,'front');maskEffectArt(two,'back')
 const x={vertexShader:THREE.ShaderLib.basic.vertexShader,fragmentShader:THREE.ShaderLib.basic.fragmentShader,uniforms:{}}
 const y={...x};a.onBeforeCompile(x,{});b.onBeforeCompile(y,{})
 assert.notEqual(a.customProgramCacheKey(),b.customProgramCacheKey())
 assert.match(x.fragmentShader,/float qrMask=0\.0/)
 assert.match(y.fragmentShader,/float qrMask=smoothstep\(.68,.76,p.x\)\*smoothstep\(.48,.60,p.y\)/)
 assert.match(y.fragmentShader,/\(\.96-\.51\*copyMask\)\*\(1\.0-\.98\*qrMask\)/)
 disposeArt(one);b.dispose()
})
