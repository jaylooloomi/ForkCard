import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

function locateRoot(){
  if(process.env.FORKCARD_TEST_ROOT)return path.resolve(process.env.FORKCARD_TEST_ROOT)
  let d=path.dirname(fileURLToPath(import.meta.url))
  while(d!==path.dirname(d)){
    if(existsSync(path.join(d,'src/scene.ts'))&&existsSync(path.join(d,'package.json')))return d
    d=path.dirname(d)
  }
  throw Error('Cannot locate ForkCard root')
}
const root=locateRoot(), require=createRequire(path.join(root,'package.json'))
const ts=require('typescript')
const THREE=await import(pathToFileURL(path.join(root,'node_modules/three/build/three.module.js')))
const {RoundedBoxGeometry}=await import(pathToFileURL(path.join(root,'node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js')))
const runtime=await import(pathToFileURL(path.join(root,'src/assets/runtime.ts')))
const {cottonStockField}=await import(pathToFileURL(path.join(root,'src/cotton-stock.ts')))
const {RoomEnvironment}=await import(pathToFileURL(path.join(root,'node_modules/three/examples/jsm/environments/RoomEnvironment.js')))
const {createServer}=await import(pathToFileURL(path.join(root,'node_modules/vite/dist/node/index.js')))
const sceneSource=readFileSync(process.env.FORKCARD_TEST_SCENE || path.join(root,'src/scene.ts'),'utf8')
const ast=(name,src)=>ts.createSourceFile(name,src,ts.ScriptTarget.Latest,true)
const fn=(tree,name)=>{
  const n=tree.statements.find(n=>ts.isFunctionDeclaration(n)&&n.name?.text===name)
  assert.ok(n,'missing actual host function '+name)
  return n.getText(tree).replace(/^export\s+/,'')
}
const transpile=code=>ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText
const parsed=ast('scene.ts',sceneSource)
const script=parsed.statements.filter(n=>!ts.isImportDeclaration(n)).map(n=>n.getText(parsed).replace(/^export\s+/,'')).join('\n')

function fixture(mobile){
  let time=0,nextId=0
  const frames=new Map(), renderers=[], observers=[]
  class SpyRenderer {
    constructor({canvas}){this.canvas=canvas;this.shadowMap={};this.renders=0;this.disposals=0;renderers.push(this)}
    setClearColor(){} setPixelRatio(){}
    setSize(w,h){this.canvas.width=w;this.canvas.height=h}
    render(scene,camera){this.scene=scene;this.camera=camera;this.renders++}
    dispose(){this.disposals++}
  }
  class ManualClock {getElapsedTime(){return time}}
  class SpyObserver {
    constructor(callback){this.callback=callback;this.disconnections=0;observers.push(this)}
    observe(target){this.target=target}
    disconnect(){this.disconnections++}
  }
  function canvas(){
    const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},drawImage(){}}
    return {clientWidth:mobile?390:860,clientHeight:mobile?244:538,width:0,height:0,getContext:()=>ctx}
  }
  const impl=new Function('THREE','RoundedBoxGeometry','RoomEnvironment','createSurface','createArt','disposeArt','maskEffectArt','ART_WIDTH','ART_HEIGHT','cottonStockField','window','document','ResizeObserver','requestAnimationFrame','cancelAnimationFrame',
    transpile(script+'\nreturn {createPaperScene,buildEffect}'))(
    {...THREE,WebGLRenderer:SpyRenderer,Clock:ManualClock},RoundedBoxGeometry,RoomEnvironment,
    runtime.createSurface,runtime.createArt,runtime.disposeArt,runtime.maskEffectArt,runtime.ART_WIDTH,runtime.ART_HEIGHT,cottonStockField,
    {matchMedia:()=>({matches:mobile}),innerWidth:mobile?390:860,devicePixelRatio:1},
    {createElement:canvas},SpyObserver,callback=>{const id=++nextId;frames.set(id,callback);return id},id=>frames.delete(id))
  const tick=t=>{time=t;const scheduled=[...frames.values()];frames.clear();for(const cb of scheduled)cb()}
  return {...impl,canvas,frames,renderers,observers,tick}
}
function drawObjects(group){const list=[];group.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine)list.push(o)});return list}
function watch(group){
  const values=new Set()
  for(const o of drawObjects(group)){
    values.add(o.geometry);if(o.isInstancedMesh)values.add(o)
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      values.add(m);for(const v of Object.values(m))if(v instanceof THREE.Texture)values.add(v)
    }
  }
  const counts=new Map([...values].map(v=>[v,0]))
  for(const v of values)v.addEventListener('dispose',()=>counts.set(v,counts.get(v)+1))
  return counts
}
function stage(renderer){
  // Original first two scene children are substrate and decorative stage.
  const groups=renderer.scene.children.filter(c=>c.isGroup)
  assert.equal(groups.length,2)
  return groups[1]
}


test('canonical legacy rain is one selectable option; condensation droplets and digital rain retain separate modules',async()=>{
 const vite=await createServer({configFile:false,root,server:{middlewareMode:true,watch:null,hmr:false,ws:false},appType:'custom'})
 try{
  const {assetChoices,loadAssets}=await vite.ssrLoadModule('/src/assets/loader.ts')
  const choices=assetChoices('effects'), rain=choices.filter(c=>c.id==='rain')
  assert.equal(choices.length,50)
  assert.equal(rain.length,1); assert.equal(rain[0].number,4); assert.equal(rain[0].legacy,'rain'); assert.equal(rain[0].available,true)
  const a=await loadAssets({effect:'rain'})
  assert.equal(a.effectId,'rain'); assert.equal(a.legacyEffect,'rain'); assert.equal(a.effect,undefined)
  for(const id of ['water-droplets','digital-rain']){
   assert.ok(choices.find(c=>c.id===id)?.available,id+' must be available')
   const b=await loadAssets({effect:id})
   assert.equal(b.effectId,id); assert.equal(b.effect?.id,id); assert.equal(b.legacyEffect,'none')
  }
 }finally{await vite.close()}
})
const state=p=>p.map(o=>[...o.position.toArray(),...o.rotation.toArray(),...o.scale.toArray()])
test('legacy rain uses one full-plane shader, three depth curtains, live wind and animated landing splashes',()=>{
 for(const mobile of [false,true])for(const mode of ['front','back']){
  const f=fixture(mobile),g=new THREE.Group(),e=f.buildEffect(g,mode,'rain'),p=drawObjects(g)
  assert.equal(p.length,1)
  const m=p[0].material
  assert.ok(p[0].isMesh&&p[0].geometry.type==='PlaneGeometry'&&m.isShaderMaterial&&m.transparent&&!m.depthWrite&&!m.depthTest)
  assert.match(m.fragmentShader,/drops\(uv,17\./);assert.match(m.fragmentShader,/drops\(uv,27\./);assert.match(m.fragmentShader,/drops\(uv,11\./)
  assert.match(m.fragmentShader,/q.y\+=uTime\*speed/);assert.match(m.fragmentShader,/float ring=/);assert.match(m.fragmentShader,/float splash=/)
  assert.match(m.fragmentShader,/fwidth\(q.x\)/)
  assert.equal(m.uniforms.uDensity.value,mobile?.68:1)
  e.update(0,true);assert.equal(m.uniforms.uTime.value,0)
  e.update(.5,true);assert.equal(m.uniforms.uTime.value,.5)
  e.update(14,true);assert.equal(m.uniforms.uTime.value,14)
  const f2=fixture(mobile),g2=new THREE.Group(),e2=f2.buildEffect(g2,mode,'rain')
  e.update(13.27,true);e2.update(13.27,true);assert.deepEqual(drawObjects(g2)[0].material.uniforms,m.uniforms)
  runtime.disposeArt(g);runtime.disposeArt(g2)
 }
})
function checkGeometry(group,mode,mobile,sample){
 const bounds=runtime.artworkBounds(mode,'effect',mobile)
 group.updateMatrixWorld(true)
 const v=new THREE.Vector3()
 for(const obj of drawObjects(group)){
  const p=obj.geometry.attributes.position
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(obj.matrixWorld)
   assert.ok([v.x,v.y,v.z].every(Number.isFinite),'nonfinite vertex')
   assert.ok(v.x>=bounds.minX-1e-6&&v.x<=bounds.maxX+1e-6&&v.y>=bounds.minY-1e-6&&v.y<=bounds.maxY+1e-6,
    'rain geometry left reserved '+mode+'/'+(mobile?'mobile':'desktop')+' strip at '+sample+'s: '+v.x+','+v.y)
  }
 }
}
test('full transformed rain vertices remain inside reserved artwork bounds in both device modes and both faces',()=>{
 for(const mobile of [false,true])for(const mode of ['front','back']){
  const f=fixture(mobile),g=new THREE.Group(),e=f.buildEffect(g,mode,'rain')
  try{for(let n=0;n<=360;n++){const t=n*.23;e.update(t,true);checkGeometry(g,mode,mobile,t)}}finally{runtime.disposeArt(g)}
 }
})
test('reduced motion hides rain, freezes transforms; all owned drop geometry/materials dispose exactly once',()=>{
 for(const mobile of [false,true])for(const mode of ['front','back']){
  const f=fixture(mobile),g=new THREE.Group(),e=f.buildEffect(g,mode,'rain'),resources=watch(g)
  e.update(3.14,true);const before=state(drawObjects(g));const time=drawObjects(g)[0].material.uniforms.uTime.value
  e.update(59,false);assert.equal(g.children[0].visible,false);assert.deepEqual(state(drawObjects(g)),before);assert.equal(drawObjects(g)[0].material.uniforms.uTime.value,time)
  e.update(60,true);assert.equal(g.children[0].visible,true);checkGeometry(g,mode,mobile,60)
  runtime.disposeArt(g);assert.equal(resources.size,2)
  for(const [item,n] of resources)assert.equal(n,1,item.type+' must dispose once')
 }
})
test('actual createPaperScene host flips and toggles legacy rain without duplicating draw nodes, RAFs, or observers',()=>{
 for(const mobile of [false,true]){
  const f=fixture(mobile),front=f.createPaperScene(f.canvas(),'front',{legacyEffect:'rain'}),back=f.createPaperScene(f.canvas(),'back',{legacyEffect:'rain'})
  const scenes=[front,back],renderers=f.renderers,resources=renderers.map(r=>watch(r.scene))
  const effectGroups=renderers.map(r=>stage(r).children.at(-1)),ids=effectGroups.map(g=>drawObjects(g).map(x=>x.uuid))
  assert.equal(f.frames.size,2);assert.equal(f.observers.length,2);assert.ok(ids.every(x=>x.length===1))
  for(let i=0;i<12;i++){
   const active=i%2,motion=i%3!==0
   scenes.forEach((s,n)=>{s.setMotion(motion);s.setActive(n===active)})
   const before=renderers.map(r=>r.renders);f.tick(i*.7)
   assert.equal(renderers[active].renders,before[active]+1)
   assert.equal(renderers[1-active].renders,before[1-active])
   assert.equal(effectGroups[active].visible,motion)
   if(motion){
    effectGroups[active].updateWorldMatrix(true,true)
    const box=new THREE.Box3().setFromObject(effectGroups[active])
    const camera=renderers[active].camera
    assert.ok(Math.abs((box.max.y+box.min.y)/2)<1e-6,'overlay stays centered despite vignette offset')
    assert.ok((box.max.x-box.min.x)/(camera.right-camera.left)>.93)
    assert.ok((box.max.y-box.min.y)/(camera.top-camera.bottom)>.90)
   }
   for(let n=0;n<2;n++)assert.deepEqual(drawObjects(effectGroups[n]).map(x=>x.uuid),ids[n])
   assert.equal(f.frames.size,2)
  }
  for(const s of scenes)s.dispose()
  assert.equal(f.frames.size,0);assert.ok(f.observers.every(x=>x.disconnections===1));assert.ok(renderers.every(x=>x.disposals===1))
  for(const track of resources)for(const [item,n] of track)assert.equal(n,1,item.type+' must dispose once')
 }
})

test('actual rain traverses a substantial 5:3 surface and uses shared print contrast mask',()=>{
 for(const mobile of [false,true])for(const mode of ['front','back']){
   const f=fixture(mobile),g=new THREE.Group(),e=f.buildEffect(g,mode,'rain'),particles=drawObjects(g)
   const union=new THREE.Box3()
   for(const time of [0,.5,1,3,7,15,30,90]){
     e.update(time,true)
     union.union(new THREE.Box3().setFromObject(g))
   }
   const span=union.getSize(new THREE.Vector3())
   assert.ok(span.x>=8.4&&span.y>=4.8,JSON.stringify(span.toArray()))
   const material=particles[0].material
   assert.match(material.fragmentShader,/gl_FragColor\.a\*=forkEffectMask/)
   runtime.disposeArt(g)
 }
})
