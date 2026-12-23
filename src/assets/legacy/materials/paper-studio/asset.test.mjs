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
function recorder(){
  let image, start, end, strokes=[]
  const ctx={
    createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)}},
    putImageData(im,x,y){assert.equal(x,0);assert.equal(y,0);image=im},
    beginPath(){start=end=undefined},
    moveTo(x,y){start=[x,y]},lineTo(x,y){end=[x,y]},
    stroke(){strokes.push({from:start,to:end,width:this.lineWidth,color:this.strokeStyle})}
  }
  const canvas={width:0,height:0,getContext(kind){assert.equal(kind,'2d');return ctx}}
  return {canvas,ctx,get image(){return image},strokes}
}
function actualTexture(){
 const rec=recorder()
 const run=new Function('THREE','document',transpile(functionSource('paperTexture')+'\nreturn paperTexture()'))
 const texture=run(THREE,{createElement(kind){assert.equal(kind,'canvas');return rec.canvas}})
 return {...texture,rec}
}
const hash=(bytes)=>createHash('sha256').update(bytes).digest('hex')
test('legacy cotton paper source generates deterministic 512² grain and 14,500 real fibre stroke commands',()=>{
 const a=actualTexture(),b=actualTexture()
 try{
  const image=a.rec.image
  assert.equal(image.width,512);assert.equal(image.height,512)
  assert.equal(a.rec.strokes.length,14500)
  assert.deepEqual(a.rec.strokes,b.rec.strokes)
  assert.equal(hash(image.data),hash(b.rec.image.data))
  const histogram=new Set()
  for(let i=0;i<image.data.length;i+=4){
   histogram.add(image.data[i])
   assert.equal(image.data[i],image.data[i+1]);assert.equal(image.data[i],image.data[i+2]);assert.equal(image.data[i+3],255)
  }
  assert.ok(histogram.size>=26,'texture requires nonuniform greyscale mottling')
  const colors=new Set(a.rec.strokes.map(x=>x.color));assert.equal(colors.size,2)
  assert.ok(a.rec.strokes.every(({from,to,width})=>from&&to&&Number.isFinite(to[0])&&Number.isFinite(to[1])&&width>=.45&&width<=1.1),'invalid fibre strokes')
 }finally{a.tex.dispose();a.bump.dispose();b.tex.dispose();b.bump.dispose()}
})
test('real Three.js legacy paper uses distinct color/bump textures and matte dielectric material',()=>{
 const {tex,bump,rec}=actualTexture()
 const fn=new Function('THREE','tex','bump',transpile('const factory = '+paperFactory+';\nreturn factory'))
 const material=fn(THREE,tex,bump)(0xf4e8d6)
 try{
  assert.ok(tex instanceof THREE.CanvasTexture);assert.ok(bump instanceof THREE.Texture)
  assert.notEqual(tex,bump);assert.equal(tex.image,rec.canvas);assert.equal(bump.image,tex.image)
  assert.equal(tex.colorSpace,THREE.SRGBColorSpace);assert.equal(bump.colorSpace,THREE.NoColorSpace)
  assert.equal(tex.wrapS,THREE.RepeatWrapping);assert.equal(tex.wrapT,THREE.RepeatWrapping)
  assert.deepEqual(tex.repeat.toArray(),[1.5,1.5]);assert.equal(tex.anisotropy,4)
  assert.ok(material instanceof THREE.MeshStandardMaterial);assert.equal(material.map,tex);assert.equal(material.bumpMap,bump)
  assert.equal(material.metalness,0);assert.ok(material.roughness>=0.9);assert.ok(material.bumpScale>0&&material.bumpScale<0.1)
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
  assert.match(art,new RegExp('id="'+side+'-lift"'));assert.match(art,/feTurbulence type="fractalNoise"/);assert.match(art,/feDropShadow/)
  assert.match(art,/viewBox="0 0 1000 625"/);assert.match(art,/stop-color="#fff4e4"/)
 }
 assert.doesNotMatch(front,/id="back-/);assert.doesNotMatch(back,/id="front-/)
 assert.match(css,/@media\(max-width:600px\) and \(orientation:portrait\)/)
 assert.match(css,/height:min\(76svh,calc\(100svh - 145px\)\);width:94vw/)
 assert.match(css,/\.fallback-art,\.real-scene\{height:62\.5cqw;top:auto;bottom:0;/)
})
