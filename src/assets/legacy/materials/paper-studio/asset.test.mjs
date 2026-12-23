import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { createRequire } from 'node:module'

// The real test uses the untouched legacy source rather than a replacement factory.
function locateRoot(){
  if(process.env.FORKCARD_TEST_ROOT) return path.resolve(process.env.FORKCARD_TEST_ROOT)
  let dir=path.dirname(fileURLToPath(import.meta.url))
  while(dir!==path.dirname(dir)){
    if(existsSync(path.join(dir,'src/scene.ts')) && existsSync(path.join(dir,'package.json'))) return dir
    dir=path.dirname(dir)
  }
  throw Error('Cannot locate ForkCard root; set FORKCARD_TEST_ROOT for staged execution')
}
const root=locateRoot(), require=createRequire(path.join(root,'package.json'))
const ts=require('typescript'),THREE=require('three')
const source=readFileSync(path.join(root,'src/scene.ts'),'utf8')
const fallback=readFileSync(path.join(root,'src/fallback.ts'),'utf8')
const css=readFileSync(path.join(root,'src/style.css'),'utf8')
const catalog=readFileSync(path.join(root,'src/assets/catalog.ts'),'utf8')
const parsed=ts.createSourceFile('scene.ts', source,ts.ScriptTarget.Latest,true)
const transpile=code=>ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText
const functionSource=name=>{
  const fn=parsed.statements.find(s=>ts.isFunctionDeclaration(s)&&s.name?.text===name)
  assert.ok(fn,'Missing original '+name)
  return fn.getText(parsed)
}
let paperFactory
function traverse(node){
  if(ts.isVariableDeclaration(node)&&node.name.getText(parsed)==='paper'&&node.initializer&&ts.isArrowFunction(node.initializer))paperFactory=node.initializer.getText(parsed)
  ts.forEachChild(node,traverse)
}
traverse(parsed)
assert.ok(paperFactory)
const {cottonStockField}=await import(path.join(root,'src/cotton-stock.ts'))
function actualTexture(){
 const run=new Function('THREE','cottonStockField',transpile(functionSource('paperTexture')+'\nreturn paperTexture()'))
 return run(THREE,cottonStockField)
}
const hash=(bytes)=>createHash('sha256').update(bytes).digest('hex')
test('actual legacy cotton paper produces deterministic quiet 768² optical grain and an independent height field',()=>{
 const a=actualTexture(),b=actualTexture()
 try{
  assert.equal(a.tex.image.width,768);assert.equal(a.tex.image.height,768)
  assert.equal(a.bump.image.width,768);assert.equal(a.bump.image.height,768)
  assert.equal(hash(a.tex.image.data),hash(b.tex.image.data));assert.equal(hash(a.bump.image.data),hash(b.bump.image.data))
  assert.notEqual(hash(a.tex.image.data),hash(a.bump.image.data))
  let sum=0,sum2=0,n=0
  for(let i=0;i<a.tex.image.data.length;i+=4){
   const v=a.tex.image.data[i],h=a.bump.image.data[i]
   assert.equal(v,a.tex.image.data[i+1]);assert.equal(v,a.tex.image.data[i+2]);assert.equal(a.tex.image.data[i+3],255)
   assert.equal(h,a.bump.image.data[i+1]);assert.equal(h,a.bump.image.data[i+2]);assert.equal(a.bump.image.data[i+3],255)
   assert.ok(v>=240&&v<=254);sum+=v;sum2+=v*v;n++
  }
  const mean=sum/n,sd=Math.sqrt(sum2/n-mean*mean)
  assert.ok(mean>245&&mean<249&&sd>.5&&sd<2,'quiet micrograin, not dark scratches')
 }finally{a.tex.dispose();a.bump.dispose();b.tex.dispose();b.bump.dispose()}
})
test('real Three.js legacy paper uses distinct DataTexture color/bump fields and matte dielectric material',()=>{
 const {tex,bump}=actualTexture()
 const fn=new Function('THREE','tex','bump',transpile('const factory = '+paperFactory+';\nreturn factory'))
 const material=fn(THREE,tex,bump)(0xf4e8d6)
 try{
  assert.ok(tex instanceof THREE.DataTexture);assert.ok(bump instanceof THREE.DataTexture)
  assert.notEqual(tex,bump);assert.notEqual(tex.image.data,bump.image.data)
  assert.equal(tex.colorSpace,THREE.SRGBColorSpace);assert.equal(bump.colorSpace,THREE.NoColorSpace)
  assert.equal(tex.wrapS,THREE.RepeatWrapping);assert.equal(tex.wrapT,THREE.RepeatWrapping)
  assert.deepEqual(tex.repeat.toArray(),[1,1]);assert.equal(tex.anisotropy,4)
  assert.ok(tex.generateMipmaps&&bump.generateMipmaps)
  assert.ok(material instanceof THREE.MeshStandardMaterial);assert.equal(material.map,tex);assert.equal(material.bumpMap,bump)
  assert.equal(material.metalness,0);assert.ok(material.roughness>=0.9);assert.equal(material.bumpScale,.009)
 }finally{material.dispose();tex.dispose();bump.dispose()}
})
test('legacy default selection, cardstock layers, bevel and shadow paths remain intact',()=>{
 assert.match(catalog,/number:2,id:"paper-studio",title:"Cotton letterpress",legacy:"paper-studio"/)
 assert.match(catalog,/defaults=\{materials:'paper-studio'/)
 assert.match(source,/substrate\.add\(rounded\(9\.99,6\.24,\.24,\.14,surface\?\.surface\?\?mats\.base\)\)/)
 assert.match(source,/substrate\.add\(rounded\(9\.985,6\.23,\.022,\.13,surface\?\.edge\?\?surface\?\.surface\?\?mats\.dune\)\)/)
 assert.match(source,/bevelEnabled:true,bevelThickness:\.035,bevelSize:\.035,bevelSegments:3/)
 assert.match(source,/renderer\.shadowMap\.enabled=true/)
 assert.match(source,/m\.castShadow=true;m\.receiveShadow=true/)
 assert.match(source,/light\.castShadow=true/)
})
test('actual SVG fallback preserves warm layered paper, scoped grain/shadow, and portrait card CSS',()=>{
 const js=ts.transpileModule(fallback,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
 const exports={}
 new Function('exports',js)(exports)
 const front=exports.fallbackArt('front'),back=exports.fallbackArt('back')
 for(const [side,art] of [['front',front],['back',back]]){
  assert.match(art,new RegExp('id="'+side+'-grain"'));assert.match(art,new RegExp('url\\(#'+side+'-grain\\)'))
  assert.match(art,new RegExp('id="'+side+'-lift"'));assert.match(art,/feTurbulence type="fractalNoise"/);assert.match(art,/feDropShadow/);assert.match(art,/flood-opacity="\.23"/)
  assert.match(art,/viewBox="0 0 1000 625"/);assert.match(art,/stop-color="#fffaf0"/)
 }
 assert.doesNotMatch(front,/id="back-/);assert.doesNotMatch(back,/id="front-/)
 assert.match(css,/@media\(max-width:600px\) and \(orientation:portrait\)/)
 assert.match(css,/height:min\(76svh,calc\(100svh - 145px\)\);width:94vw/)
 assert.match(css,/\.fallback-art,\.real-scene\{height:62\.5cqw;top:auto;bottom:0;/)
})
