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



test('sakura is a single catalogued legacy route; lotus and rose retain independent factories',async()=>{
 const vite=await createServer({configFile:false,root,server:{middlewareMode:true,watch:null,hmr:false,ws:false},appType:'custom'})
 try{
  const {assetChoices,loadAssets}=await vite.ssrLoadModule('/src/assets/loader.ts')
  const choices=assetChoices('effects');assert.equal(choices.length,50)
  const sakura=choices.filter(c=>c.id==='sakura')
  assert.equal(sakura.length,1);assert.equal(sakura[0].number,6);assert.equal(sakura[0].legacy,'sakura');assert.equal(sakura[0].available,true)
  const a=await loadAssets({effect:'sakura'})
  assert.equal(a.effectId,'sakura');assert.equal(a.legacyEffect,'sakura');assert.equal(a.effect?.id,'sakura')
  for(const effect of ['lotus-petals','rose-petals']){
   assert.ok(choices.find(c=>c.id===effect)?.available,effect+' is unavailable')
   const a=await loadAssets({effect});assert.equal(a.effectId,effect);assert.equal(a.effect?.id,effect);assert.equal(a.legacyEffect,'none')
  }
 }finally{await vite.close()}
})
const transforms=objects=>objects.map(o=>[...o.position.toArray(),...o.rotation.toArray(),...o.scale.toArray()])
test('legacy Sakura preserves petal geometry, shell proportions, palette and distinct descending/tumbling motion',()=>{
 for(const mobile of [false,true])for(const mode of ['front','back']){
  const f=fixture(mobile),g=new THREE.Group(),e=f.buildEffect(g,mode,'sakura'),p=drawObjects(g)
  assert.equal(p.length,mobile?20:34)
  assert.equal(new Set(p.map(x=>x.geometry)).size,1);assert.equal(new Set(p.map(x=>x.material)).size,2)
  assert.ok(p.every(x=>x.geometry.type==='SphereGeometry'&&x.geometry.parameters.radius===.043))
  assert.deepEqual(p[0].scale.toArray(),[1.4,.62,.24])
  const colors=[...new Set(p.map(x=>x.material.color.getHex()))].sort((a,b)=>a-b)
  assert.deepEqual(colors,[0xf4b3b6,0xffd9c0]); assert.ok(p.every(x=>x.material.opacity===.72&&x.material.transparent))
  const f2=fixture(mobile),g2=new THREE.Group(),e2=f2.buildEffect(g2,mode,'sakura')
  try{
   e.update(0,true);const y=p[0].position.y,rx=p[0].rotation.x,x=p[0].position.x
   e.update(.57,true);assert.ok(p[0].position.y<y);assert.ok(p[0].rotation.x>rx);assert.notEqual(p[0].position.x,x)
   const lifetime=1/(.35*.19)
   e.update(lifetime-.04,true);const low=p[0].position.y
   e.update(lifetime+.04,true);assert.ok(p[0].position.y>low+.40)
   e.update(13.27,true);e2.update(13.27,true)
   assert.deepEqual(transforms(drawObjects(g2)),transforms(p))
  }finally{runtime.disposeArt(g);runtime.disposeArt(g2)}
 }
})
function checkGeometry(group,mode,mobile,sample){
 const b=runtime.artworkBounds(mode,'effect',mobile),v=new THREE.Vector3()
 group.updateMatrixWorld(true)
 for(const obj of drawObjects(group)){
  const p=obj.geometry.attributes.position
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(obj.matrixWorld)
   assert.ok(Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z),'nonfinite particle')
   assert.ok(v.x>=b.minX-1e-6&&v.x<=b.maxX+1e-6&&v.y>=b.minY-1e-6&&v.y<=b.maxY+1e-6,
    'Sakura geometry left reserved '+mode+'/'+(mobile?'mobile':'desktop')+' strip at '+sample+'s: '+v.x+','+v.y)
  }
 }
}
test('all transformed petal vertices remain inside shared safe artwork bounds',()=>{
 for(const mobile of [false,true])for(const mode of ['front','back']){
  const f=fixture(mobile),g=new THREE.Group(),e=f.buildEffect(g,mode,'sakura')
  try{for(let n=0;n<=360;n++){const t=n*.23;e.update(t,true);checkGeometry(g,mode,mobile,t)}}finally{runtime.disposeArt(g)}
 }
})
test('Sakura reduced-motion freezes and hides the decoration; effect resources dispose once',()=>{
 for(const mobile of [false,true])for(const mode of ['front','back']){
  const f=fixture(mobile),g=new THREE.Group(),e=f.buildEffect(g,mode,'sakura'),tracked=watch(g)
  e.update(3.14,true);const before=transforms(drawObjects(g))
  e.update(59,false);assert.equal(g.children[0].visible,false);assert.deepEqual(transforms(drawObjects(g)),before)
  e.update(60,true);assert.equal(g.children[0].visible,true);checkGeometry(g,mode,mobile,60)
  runtime.disposeArt(g);assert.equal(tracked.size,3)
  for(const [item,n] of tracked)assert.equal(n,1,item.type+' must dispose once')
 }
})
test('actual host flip and reduced-motion reuse Sakura objects and release all subscriptions/resources',()=>{
 for(const mobile of [false,true]){
  const f=fixture(mobile),front=f.createPaperScene(f.canvas(),'front',{legacyEffect:'sakura'}),back=f.createPaperScene(f.canvas(),'back',{legacyEffect:'sakura'})
  const scenes=[front,back],renderers=f.renderers,resources=renderers.map(r=>watch(r.scene)),g=renderers.map(r=>stage(r).children.at(-1))
  assert.equal(f.frames.size,2);assert.equal(f.observers.length,2)
  const ids=g.map(group=>drawObjects(group).map(x=>x.uuid))
  assert.ok(ids.every(x=>x.length===(mobile?20:34)))
  for(let i=0;i<12;i++){
   const active=i%2,motion=i%3!==0
   scenes.forEach((s,n)=>{s.setMotion(motion);s.setActive(n===active)})
   const before=renderers.map(r=>r.renders);f.tick(i*.7)
   assert.equal(renderers[active].renders,before[active]+1)
   assert.equal(renderers[1-active].renders,before[1-active]);assert.equal(g[active].visible,motion)
   if(motion)checkGeometry(g[active],active?'back':'front',mobile,i*.7)
   for(let n=0;n<2;n++)assert.deepEqual(drawObjects(g[n]).map(x=>x.uuid),ids[n])
   assert.equal(f.frames.size,2)
  }
  for(const s of scenes)s.dispose()
  assert.equal(f.frames.size,0);assert.ok(f.observers.every(v=>v.disconnections===1))
  assert.ok(renderers.every(v=>v.disposals===1))
  for(const track of resources)for(const [item,n] of track)assert.equal(n,1,item.type+' must dispose once')
 }
})

test('actual sakura traverses a substantial 5:3 surface and uses shared print contrast mask',()=>{
 for(const mobile of [false,true])for(const mode of ['front','back']){
   const f=fixture(mobile),g=new THREE.Group(),e=f.buildEffect(g,mode,'sakura'),particles=drawObjects(g)
   const union=new THREE.Box3()
   for(const time of [0,.5,1,3,7,15,30,90]){
     e.update(time,true)
     for(const obj of particles)union.expandByPoint(obj.position)
   }
   const span=union.getSize(new THREE.Vector3())
   assert.ok(span.x>=8.4&&span.y>=4.8,JSON.stringify(span.toArray()))
   const material=particles[0].material
   const shader={vertexShader:THREE.ShaderLib.basic.vertexShader,fragmentShader:THREE.ShaderLib.basic.fragmentShader,uniforms:{}}
   material.onBeforeCompile(shader,{})
   assert.match(shader.fragmentShader,/gl_FragColor\.a\*=forkEffectMask/)
   runtime.disposeArt(g)
 }
})
