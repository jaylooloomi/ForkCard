import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {createRequire} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import path from 'node:path'
function locateRoot(){
 if(process.env.FORKCARD_TEST_ROOT)return path.resolve(process.env.FORKCARD_TEST_ROOT)
 let d=path.dirname(fileURLToPath(import.meta.url))
 while(d!==path.dirname(d)){
  if(existsSync(path.join(d,'src/scene.ts'))&&existsSync(path.join(d,'package.json')))return d
  d=path.dirname(d)
 }
 throw new Error('Cannot locate ForkCard root')
}
const root=locateRoot(), require=createRequire(path.join(root,'package.json'))
const ts=require('typescript'),THREE=require('three')
const {RoundedBoxGeometry}=await import(pathToFileURL(path.join(root,'node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js')))
const {disposeArt}=await import(pathToFileURL(path.join(root,'src/assets/runtime.ts')))
const src=readFileSync(process.env.FORKCARD_ROBOT_SOURCE??path.join(root,'src/scene.ts'),'utf8')
const css=readFileSync(path.join(root,'src/style.css'),'utf8')
const catalog=readFileSync(path.join(root,'src/assets/catalog.ts'),'utf8')
const ast=ts.createSourceFile('scene.ts',src,ts.ScriptTarget.Latest,true)
const fn=name=>{const n=ast.statements.find(x=>ts.isFunctionDeclaration(x)&&x.name?.text===name);assert.ok(n,'missing original '+name);return n.getText(ast)}
const transpile=code=>ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText
function varInit(n){
 let result
 function scan(x){if(ts.isVariableDeclaration(x)&&x.name.getText(ast)===n&&x.initializer)result=x.initializer.getText(ast);ts.forEachChild(x,scan)}
 scan(ast);assert.ok(result,'missing original '+n);return result
}
const makeRobot=new Function('THREE','RoundedBoxGeometry',transpile(['rounded','oval','mesh','cylinder','curveLine','eyes','makeRobot'].map(fn).join('\n')+'\nreturn makeRobot'))(THREE,RoundedBoxGeometry)
const buildMats=new Function('THREE','tex','bump',transpile('const color='+varInit('color')+'; const paper='+varInit('paper')+';return '+varInit('mats')))
let loop; const calls=[]
function walk(n){
 if(ts.isForOfStatement(n)&&n.expression.getText(ast)==='robots')loop=n.getText(ast)
 if(ts.isCallExpression(n)&&n.expression.getText(ast)==='makeRobot'){
   assert.equal(n.arguments[7]?.getText(ast)??n.arguments[6]?.getText(ast),'mobile','actual host must pass mobile mode')
   const args=n.arguments.slice(2,7).map(x=>x.getText(ast))
   calls.push(new Function('return ['+args.join(',')+']')())
 }
 ts.forEachChild(n,walk)
}
walk(ast);assert.ok(loop);assert.equal(calls.length,4)
const update=new Function('robots','time','motion',transpile(loop))
function fixture(mode,mobile){
 const tex=new THREE.Texture(),bump=new THREE.Texture(),mats=buildMats(THREE,tex,bump),stage=new THREE.Group()
 const args=mode==='front'?calls.slice(0,1):calls.slice(1)
 const robots=args.map(a=>makeRobot(stage,mats,...a,mobile,.70))
 return {stage,robots,mats,tex,bump}
}
function info(group){
 let meshes=0,triangles=0,indices=0,lines=0
 group.traverse(o=>{
  if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;indices+=o.geometry.attributes.position.count}
  if(o.isLineSegments)lines++
 })
 return {meshes,triangles,vertices:indices,lines}
}
function cleanup(f){disposeArt(f.stage,Object.values(f.mats))}
test('legacy ai-robots retains real original articulated group nodes, work props and physical detail materials',()=>{
 assert.match(catalog,/number:1,id:"ai-robots"[^}]*legacy:"ai-robots"/)
 for(const [mode,expectedCount] of [['front',1],['back',3]]){
   const f=fixture(mode,false)
   try{
     assert.equal(f.robots.length,expectedCount)
     assert.ok(f.mats.robot instanceof THREE.MeshPhysicalMaterial)
     assert.ok(f.mats.robot.clearcoat>0&&f.mats.robot.bumpMap===f.bump)
     assert.ok(f.mats.graphite.metalness>.5);assert.ok(f.mats.visor instanceof THREE.MeshPhysicalMaterial)
     assert.ok(f.mats.glow.emissiveIntensity>0);assert.ok(f.mats.glass.transparent)
     for(const r of f.robots){
       assert.equal(r.legs.length,2);assert.equal(r.arms.length,2);assert.ok(r.head.children.length>=16)
       assert.ok(r.legs.every(x=>x.children.length===6));assert.ok(r.arms.every(x=>x.children.length===5))
       assert.ok(info(r.group).meshes>=55)
       r.group.traverse(o=>{if(o.isMesh){assert.ok(o.geometry.attributes.position.count>0);assert.ok(o.castShadow&&o.receiveShadow)}})
     }
     // Data box, seated computer, and file folder are all real additional geometry.
     if(mode==='back'){assert.equal(info(f.stage).lines,1);assert.deepEqual(f.robots.map(r=>r.travel),[.13,0,.13]);assert.ok(f.robots.every(r=>r.work))}
   }finally{cleanup(f)}
 }
})
test('adaptive mobile tessellation preserves mesh/line counts and characterized desktop/mobile geometry, keeps actual robot triangles below 30k per face',()=>{
 for(const [mode,desktopExpected,mobileExpected] of [['front',0,0],['back',144900,28432]]){
   const desktop=fixture(mode,false),mobile=fixture(mode,true)
   try{
     const d=info(desktop.stage),m=info(mobile.stage)
     if(mode==='back'){assert.equal(d.triangles,desktopExpected);assert.equal(m.triangles,mobileExpected)}else{assert.ok(d.triangles>40000&&m.triangles<18000)}
     assert.equal(d.meshes,m.meshes);assert.equal(d.lines,m.lines)
     assert.ok(m.triangles<=30000 && m.triangles<d.triangles*.25)
     const a=new THREE.Box3().setFromObject(desktop.stage,true),b=new THREE.Box3().setFromObject(mobile.stage,true)
     assert.ok(a.min.distanceTo(b.min)<.012);assert.ok(a.max.distanceTo(b.max)<.012)
   }finally{cleanup(desktop);cleanup(mobile)}
 }
})
test('actual animation keeps both legacy robot faces inside original stage envelope and reduced motion freezes joints and positions',()=>{
 for(const mobile of [true,false])for(const mode of ['front','back']){
  const f=fixture(mode,mobile),box=new THREE.Box3()
  try{
   for(let i=0;i<60;i++){
    update(f.robots,i*.2,true);f.stage.updateMatrixWorld(true)
    box.setFromObject(f.stage,true)
    assert.ok(box.min.x>=-5&&box.max.x<=5&&box.min.y>=-3.125&&box.max.y<=3.125,mode+' art exceeds original card bounds')
    if(mode==='back')assert.ok(box.max.y<.0,'back robot artwork must stay below upper QR');else assert.ok(box.min.x>=1.9&&box.max.x<=4.65&&box.max.y<=2.1,'front guide must stay in right-side identity region')
   }
   update(f.robots,1,true);const pose=f.robots.map(r=>[r.group.position.x,r.head.rotation.y,r.arms[0].rotation.x])
   update(f.robots,2,true);assert.notDeepEqual(f.robots.map(r=>[r.group.position.x,r.head.rotation.y,r.arms[0].rotation.x]),pose)
   update(f.robots,41,false);const stopped=f.robots.map(r=>[r.group.position.x,r.group.position.y,r.head.rotation.y,r.legs[0].rotation.x,r.arms[0].rotation.x])
   update(f.robots,55,false);assert.deepEqual(f.robots.map(r=>[r.group.position.x,r.group.position.y,r.head.rotation.y,r.legs[0].rotation.x,r.arms[0].rotation.x]),stopped)
   for(const r of f.robots){assert.equal(r.group.position.x,r.baseX);assert.equal(r.head.rotation.y,0)}
  }finally{cleanup(f)}
 }
 // Phone art and QR remain separate vertical regions in the actual stylesheet.
 assert.match(css,/\.fallback-art,\.real-scene\{height:62\.5cqw;top:auto;bottom:0;/)
 assert.match(css,/\.qr-link\{top:35%;right:9%;width:26%/)
})
test('legacy robot group disposal releases every reachable geometry/material/texture exactly once',()=>{
 for(const mobile of [true,false]){
  const f=fixture('back',mobile),items=new Set(Object.values(f.mats))
  f.stage.traverse(o=>{if(o.isMesh||o.isLineSegments){items.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])items.add(m)}})
  for(const m of [...items])if(m instanceof THREE.Material){for(const v of Object.values(m))if(v instanceof THREE.Texture)items.add(v)}
  const counts=new Map([...items].map(x=>[x,0]));for(const x of items)x.addEventListener('dispose',()=>counts.set(x,counts.get(x)+1))
  cleanup(f)
  for(const [resource,count] of counts)assert.equal(count,1,resource.type+' disposed '+count+' times')
 }
})

test('sampled actual mobile/desktop joints stay in front of raised relief, shoes above ground, wrists and carried/sitting props disjoint',()=>{
 // Production passes the highest real paper stage depth before adding any figure.
 assert.match(src,/const reliefZ=new THREE\.Box3\(\)\.setFromObject\(stage,true\)\.max\.z/)
 const relativeBounds=(object,robot)=>{
   robot.updateWorldMatrix(true,true)
   const inv=new THREE.Matrix4().copy(robot.matrixWorld).invert(),box=new THREE.Box3()
   object.traverse(o=>{
     if(!o.isMesh&&!o.isLineSegments)return
     const position=o.geometry.attributes.position,xf=new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld),v=new THREE.Vector3()
     for(let i=0;i<position.count;i++){v.fromBufferAttribute(position,i).applyMatrix4(xf);box.expandByPoint(v)}
   })
   return box
 }
 for(const mobile of [true,false])for(const mode of ['front','back']){
   const f=fixture(mode,mobile)
   try{
    for(let i=0;i<24;i++){
      update(f.robots,i*.23,true);f.stage.updateMatrixWorld(true)
      for(const r of f.robots){
       const meshBox=new THREE.Box3().setFromObject(r.group,true)
       assert.ok(meshBox.min.z>=r.reliefZ+.025,r.group.name+' penetrates raised relief: '+meshBox.min.z)
       const feet=[],hands=[]
       r.group.traverse(o=>{if(o.name==='robot-shoe'||o.name==='robot-sole')feet.push(o);if(o.name==='robot-hand')hands.push(o)})
       const reference=r.baseY+(r.group.position.x-r.baseX)*r.floorSlope
       const lowest=Math.min(...feet.map(foot=>new THREE.Box3().setFromObject(foot,true).min.y))
       assert.ok(lowest>=reference+.003,r.group.name+' foot sinks: '+(lowest-reference))
       assert.ok(lowest-reference<.09,r.group.name+' feet float excessively: '+(lowest-reference))
       for(const name of ['robot-held-box','robot-held-folder','robot-keyboard','robot-laptop-screen']){
         const prop=r.group.getObjectByName(name)
         if(!prop)continue
         const propBox=relativeBounds(prop,r.group)
         for(const hand of hands)assert.ok(!propBox.intersectsBox(relativeBounds(hand,r.group)),r.group.name+' hand clips '+name)
       }
       const tabletop=r.group.getObjectByName('robot-tabletop')
       if(tabletop){
        const tableBox=relativeBounds(tabletop,r.group)
        for(const foot of feet)assert.ok(!tableBox.intersectsBox(relativeBounds(foot,r.group)),r.group.name+' foot clips desk')
       }
      }
    }
   }finally{cleanup(f)}
 }
})


test('front portrait guide has a distinct physical identity, stable greeting pose and independent orbital scout; back retains three work props',()=>{
 const scoutFactory=new Function('THREE','RoundedBoxGeometry',transpile(['rounded','oval','mesh','makeScoutDrone'].map(fn).join('\n')+'\nreturn makeScoutDrone'))(THREE,RoundedBoxGeometry)
 for(const mobile of [false,true]){
  const front=fixture('front',mobile),back=fixture('back',mobile)
  const hero=front.robots[0],scout=scoutFactory(front.stage,front.mats,mobile,.70)
  try{
   const before=hero.arms[1].rotation.z
   const positions=[],waves=[],scanAngles=[]
   for(let i=0;i<60;i++){
    const t=i*.20;update(front.robots,t,true);scout.update(t,true);front.stage.updateMatrixWorld(true)
    const h=new THREE.Box3().setFromObject(hero.group,true),d=new THREE.Box3().setFromObject(scout.group,true)
    assert.ok(h.min.x>=1.9&&h.max.x<=4.65&&h.min.y>=-2.65&&h.max.y<=2.1)
    assert.ok(d.min.x>=1.9&&d.max.x<=4.65&&d.min.y>=-2.65&&d.max.y<=2.1)
    assert.ok(!h.intersectsBox(d),'guide and orbiting scout intersect')
    assert.ok(d.min.z>=.725,'scout intersects raised paper')
    assert.ok(hero.legs.every(leg=>leg.rotation.x===0),'guide must not duplicate walking courier animation')
    assert.equal(hero.group.position.x,hero.baseX)
    positions.push(scout.group.position.x);waves.push(hero.arms[1].rotation.z);scanAngles.push(scout.group.getObjectByName('scout-rotating-gimbal').rotation.z)
   }
   assert.ok(Math.max(...positions)-Math.min(...positions)>.4)
   assert.ok(Math.max(...waves)-Math.min(...waves)>.25)
   assert.ok(Math.max(...scanAngles)-Math.min(...scanAngles)>2)
   assert.ok(front.stage.getObjectByName('legacy-robot-guide'))
   assert.equal(front.stage.getObjectByName('robot-held-folder'),undefined)
   assert.equal(back.stage.getObjectByName('legacy-front-orbital-scout'),undefined)
   for(const prop of ['robot-held-box','robot-held-folder','robot-work-desk'])assert.ok(back.stage.getObjectByName(prop))
   const frozen=()=>[...scout.group.position.toArray(),scout.group.getObjectByName('scout-rotating-gimbal').rotation.z,hero.arms[1].rotation.z]
   update(front.robots,100,false);scout.update(100,false);const freeze=frozen()
   update(front.robots,200,false);scout.update(200,false);assert.deepEqual(frozen(),freeze)
   const c=info(front.stage);if(mobile)assert.ok(c.triangles<30000)
   console.log('front guide+scout',mobile?'mobile':'desktop',c)
  }finally{cleanup(front);cleanup(back)}
 }
})
