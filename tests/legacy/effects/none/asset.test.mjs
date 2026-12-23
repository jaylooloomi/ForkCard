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
const sceneSource=readFileSync(path.join(root,'src/scene.ts'),'utf8')
const mainSource=readFileSync(path.join(root,'src/main.ts'),'utf8')
const ast=(name,src)=>ts.createSourceFile(name,src,ts.ScriptTarget.Latest,true)
const findNode=(root,predicate)=>{
  if(predicate(root))return root
  return ts.forEachChild(root,child=>findNode(child,predicate))
}
const fn=(tree,name)=>{
  const n=findNode(tree,n=>ts.isFunctionDeclaration(n)&&n.name?.text===name)
  assert.ok(n,'missing actual host function '+name)
  return n.getText().replace(/^export\s+/,'')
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

test('catalog no-effects is deliberately selected without loading an effect factory',async()=>{
  const vite=await createServer({configFile:false,root,server:{middlewareMode:true,watch:null,hmr:false,ws:false},appType:'custom'})
  try{
    const {assetChoices,loadAssets}=await vite.ssrLoadModule('/src/assets/loader.ts')
    const choice=assetChoices('effects').find(c=>c.id==='none')
    assert.equal(choice.number,1);assert.equal(choice.available,true);assert.equal(choice.legacy,'none')
    for(const effect of ['none',undefined,'not-a-real-effect']){
      const a=await loadAssets({effect})
      assert.equal(a.effectId,'none');assert.equal(a.legacyEffect,'none');assert.equal(a.effect,undefined)
      assert.equal(runtime.createArt(a.effect,{mode:'back',width:10,height:6.25,mobile:true,seed:919},'effect'),undefined)
    }
    const rain=await loadAssets({effect:'rain'})
    assert.equal(rain.effectId,'rain')
    assert.notEqual(rain.effectId,'none')
  }finally{await vite.close()}
})

test('actual buildEffect creates no drawable effect nodes or additional resources in none, unlike rain',()=>{
  for(const mobile of [false,true])for(const mode of ['front','back']){
    const f=fixture(mobile), group=new THREE.Group(), none=f.buildEffect(group,mode,'none')
    assert.equal(group.children.length,1)
    assert.equal(drawObjects(group).length,0)
    for(const t of [0,.5,15,90,3600])for(const motion of [false,true]){
      none.update(t,motion)
      assert.equal(drawObjects(group).length,0)
      assert.equal(group.children[0].children.length,0)
    }
    assert.equal(watch(group).size,0)
    runtime.disposeArt(group)
    const control=new THREE.Group(), rain=f.buildEffect(control,mode,'rain')
    try{
      rain.update(1,true)
      assert.equal(drawObjects(control).length,1)
      assert.ok(watch(control).size>0)
      rain.update(2,false)
      assert.equal(control.children[0].visible,false)
    }finally{runtime.disposeArt(control)}
  }
})

test('actual scene host renders legacy artwork but no effect, across two faces, motion changes and repeated flips; disposal clears subscriptions and owned objects',()=>{
  for(const mobile of [false,true]){
    const f=fixture(mobile)
    const front=f.createPaperScene(f.canvas(),'front'),back=f.createPaperScene(f.canvas(),'back',{legacyEffect:'none'})
    const scenes=[front,back], renders=f.renderers
    assert.equal(f.frames.size,2);assert.equal(f.observers.length,2)
    const draw=renders.map(r=>drawObjects(stage(r)))
    assert.ok(draw.every(x=>x.length>0),'legacy art is intentionally still present')
    const resources=renders.map(r=>watch(r.scene))
    for(const s of scenes)assert.equal(s.renderedEffect,false)
    function check(){
      for(let i=0;i<2;i++){
        const picture=stage(renders[i])
        assert.equal(picture.children.at(-1).children.length,0,'legacy effect group remains empty')
        assert.deepEqual(drawObjects(picture).map(o=>o.uuid),draw[i].map(o=>o.uuid),'no new draw objects')
      }
      assert.equal(f.frames.size,2,'one animation subscription per face')
      assert.equal(f.observers.length,2,'one resize observer per face')
    }
    for(let i=0;i<8;i++){
      scenes.forEach((s,n)=>{s.setMotion(i%3!==0);s.setActive(n===i%2)})
      const before=renders.map(r=>r.renders)
      f.tick(i*.3)
      assert.equal(renders[i%2].renders,before[i%2]+1)
      assert.equal(renders[(i+1)%2].renders,before[(i+1)%2])
      check()
    }
    // The visible legacy theme is allowed to animate; effect group stays empty.
    assert.equal(front.capture().width,f.renderers[0].canvas.width)
    for(const s of scenes)s.dispose()
    assert.equal(f.frames.size,0);assert.ok(f.observers.every(o=>o.disconnections===1))
    assert.ok(renders.every(r=>r.disposals===1))
    for(const tracked of resources)for(const [item,n] of tracked)assert.equal(n,1,item.type+' disposed '+n+' times')
  }
})

test('actual face switch routes existing scenes; locale text update does not recreate scene or select effects',()=>{
  const tree=ast('main.ts',mainSource)
  const route=tree.statements.find(n=>ts.isIfStatement(n)&&n.expression.getText(tree).includes("query.get('view')==='download'"))
  assert.ok(route?.elseStatement,'download route must isolate live viewer lifecycle in its else branch')
  assert.match(route.expression.getText(tree),/query\.get\('view'\)==='showcase'/)
  assert.match(route.thenStatement.getText(tree),/mountDownload/)
  assert.doesNotMatch(route.thenStatement.getText(tree),/boot3d|commitFace|installSettings/)
  const viewer=route.elseStatement
  const elems=new Map(), elem=key=>{
    if(!elems.has(key))elems.set(key,{dataset:{},attrs:{},style:{values:{},setProperty(k,v){this.values[k]=v}},classList:{toggle(){}},setAttribute(k,v){this.attrs[k]=v}})
    return elems.get(key)
  }
  const front=elem('front'),back=elem('back'),card=elem('card'),flags=[]
  const scenes=[0,1].map(i=>({setActive(v){flags[i]=v}}))
  const commit=new Function('front','back','card','scenes','id',transpile('let face=0;\n'+fn(viewer,'commitFace')+'\nreturn commitFace'))(front,back,card,scenes,elem)
  for(const which of [0,1,0,1]){
    commit(which)
    assert.equal(card.dataset.face,String(which))
    assert.equal(card.style.values['--flip-angle'],which===0?'0deg':'180deg')
    assert.deepEqual(flags,[which===0,which===1])
    assert.equal(front.inert,which!==0);assert.equal(back.inert,which!==1)
  }
  const localeCallbacks=[]
  function scan(n){
    if(ts.isCallExpression(n)&&n.expression.getText(tree)==='b.addEventListener'&&n.arguments[0]?.getText(tree)==="'click'")localeCallbacks.push(n.arguments[1].getText(tree))
    ts.forEachChild(n,scan)
  }
  scan(viewer)
  assert.equal(localeCallbacks.length,1)
  assert.match(localeCallbacks[0],/syncText\(\)/)
  assert.doesNotMatch(localeCallbacks[0],/loadAssets|createPaperScene|scenes\.push/)
  const sync=findNode(viewer,n=>ts.isVariableDeclaration(n)&&n.name.getText(tree)==='syncText')
  assert.ok(sync?.initializer)
  assert.doesNotMatch(sync.initializer.getText(tree),/loadAssets|createPaperScene|scenes\.push/)
  assert.match(fn(viewer,'boot3d'),/assets\.effectId==='none'\?'':assets\.effectTitle/)
})
