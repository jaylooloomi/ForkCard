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


test('canonical golden dust and old particles alias select one legacy option; neutral particles, silver and glitter retain independent modules',async()=>{
 const vite=await createServer({configFile:false,root,server:{middlewareMode:true,watch:null,hmr:false,ws:false},appType:'custom'})
 try{
  const {assetChoices,loadAssets}=await vite.ssrLoadModule('/src/assets/loader.ts')
  const choices=assetChoices('effects')
  assert.equal(choices.length,50)
  const dust=choices.filter(c=>c.id==='golden-dust')
  assert.equal(dust.length,1);assert.equal(dust[0].number,21);assert.equal(dust[0].legacy,'particles');assert.equal(dust[0].available,true)
  assert.equal(choices.some(c=>c.id==='particles'),false)
  for(const effect of ['golden-dust','particles']){
   const a=await loadAssets({effect})
   assert.equal(a.effectId,'golden-dust');assert.equal(a.legacyEffect,'particles');assert.equal(a.effect?.id,'golden-dust')
  }
  for(const effect of ['floating-particles','silver-shimmer','glitter']){
   assert.ok(choices.find(c=>c.id===effect)?.available, effect+' must be available')
   const a=await loadAssets({effect})
   assert.equal(a.effectId,effect);assert.equal(a.effect?.id,effect);assert.equal(a.legacyEffect,'none')
  }
 }finally{await vite.close()}
})

test('actual golden dust factory retains shared sphere/material budget and descending animated motion with wrapped lifetimes',()=>{
 for(const mobile of [false,true])for(const mode of ['front','back']){
  const f=fixture(mobile),g=new THREE.Group(),e=f.buildEffect(g,mode,'particles')
  const p=drawObjects(g);assert.equal(p.length,mobile?40:64)
  assert.equal(new Set(p.map(x=>x.geometry)).size,1)
  assert.equal(new Set(p.map(x=>x.material)).size,2)
  const colors=[...new Set(p.map(x=>x.material.color.getHex()))].sort((a,b)=>a-b)
  assert.deepEqual(colors,[0xcba666,0xffe1ac]);assert.ok(p.every(x=>x.material.opacity===.72&&x.material.transparent))
  e.update(0,true);const y=p[0].position.y, scale=p[0].scale.x
  e.update(.5,true);assert.ok(p[0].position.y<y);assert.ok(p[0].scale.x>scale)
  const cycle=1/(.35*.19);e.update(cycle-.04,true);const low=p[0].position.y;e.update(cycle+.04,true);assert.ok(p[0].position.y>low+4,'full-height wrap returns particles to upper edge')
  const f2=fixture(mobile),g2=new THREE.Group(),e2=f2.buildEffect(g2,mode,'particles')
  e.update(13.27,true);e2.update(13.27,true)
  assert.deepEqual(drawObjects(g2).map(x=>[...x.position.toArray(),...x.scale.toArray()]),p.map(x=>[...x.position.toArray(),...x.scale.toArray()]))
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
   assert.ok(Number.isFinite(v.x)&&Number.isFinite(v.y),'nonfinite particle')
   assert.ok(v.x>=bounds.minX-1e-6&&v.x<=bounds.maxX+1e-6&&v.y>=bounds.minY-1e-6&&v.y<=bounds.maxY+1e-6,
    'golden dust geometry left reserved '+mode+'/'+(mobile?'mobile':'desktop')+' strip at '+sample+'s: '+v.x+','+v.y)
  }
 }
}
test('actual golden dust full transformed vertices remain in mode-specific artwork safe bounds',()=>{
 for(const mobile of [false,true])for(const mode of ['front','back']){
  const f=fixture(mobile),g=new THREE.Group(),e=f.buildEffect(g,mode,'particles')
  try{for(let n=0;n<=360;n++){const time=n*.23;e.update(time,true);checkGeometry(g,mode,mobile,time)}}finally{runtime.disposeArt(g)}
 }
})

test('actual golden dust reduced motion hides decoration and freezes transform; direct effect disposal is once-only',()=>{
 for(const mobile of [false,true])for(const mode of ['front','back']){
  const f=fixture(mobile),g=new THREE.Group(),e=f.buildEffect(g,mode,'particles')
  const resources=watch(g)
  e.update(3.14,true);const before=drawObjects(g).map(x=>[...x.position.toArray(),...x.scale.toArray()])
  e.update(59,false);assert.equal(g.children[0].visible,false)
  assert.deepEqual(drawObjects(g).map(x=>[...x.position.toArray(),...x.scale.toArray()]),before)
  e.update(60,true);assert.equal(g.children[0].visible,true);checkGeometry(g,mode,mobile,60)
  runtime.disposeArt(g);assert.equal(resources.size,3)
  for(const [item,n] of resources)assert.equal(n,1,item.type+' must dispose once')
 }
})
test('real scene host flips and toggles legacy particles without duplicating resources or animating inactive side',()=>{
 for(const mobile of [false,true]){
  const f=fixture(mobile),front=f.createPaperScene(f.canvas(),'front',{legacyEffect:'particles'}),back=f.createPaperScene(f.canvas(),'back',{legacyEffect:'particles'})
  const scenes=[front,back],renderers=f.renderers,resources=renderers.map(r=>watch(r.scene))
  const effectGroups=renderers.map(r=>stage(r).children.at(-1))
  assert.equal(f.frames.size,2);assert.equal(f.observers.length,2)
  const ids=effectGroups.map(g=>drawObjects(g).map(x=>x.uuid))
  assert.ok(ids.every(x=>x.length===(mobile?40:64)))
  for(let i=0;i<12;i++){
   const active=i%2,motion=i%3!==0
   scenes.forEach((s,n)=>{s.setMotion(motion);s.setActive(n===active)})
   const before=renderers.map(r=>r.renders);f.tick(i*.7)
   assert.equal(renderers[active].renders,before[active]+1)
   assert.equal(renderers[1-active].renders,before[1-active])
   assert.equal(effectGroups[active].visible,motion)
   for(let n=0;n<2;n++)assert.deepEqual(drawObjects(effectGroups[n]).map(x=>x.uuid),ids[n])
   assert.equal(f.frames.size,2)
  }
  for(const s of scenes)s.dispose()
  assert.equal(f.frames.size,0);assert.ok(f.observers.every(x=>x.disconnections===1))
  assert.ok(renderers.every(x=>x.disposals===1))
  for(const track of resources)for(const [item,n] of track)assert.equal(n,1,item.type+' must dispose once')
 }
})

test('actual golden-dust traverses a substantial 5:3 surface and uses shared print contrast mask',()=>{
 for(const mobile of [false,true])for(const mode of ['front','back']){
   const f=fixture(mobile),g=new THREE.Group(),e=f.buildEffect(g,mode,'particles'),particles=drawObjects(g)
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
