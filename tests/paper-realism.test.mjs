import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import ts from 'typescript'
const source=readFileSync(new URL('../src/scene.ts',import.meta.url),'utf8')
const fallback=readFileSync(new URL('../src/fallback.ts',import.meta.url),'utf8')
const parsed=ts.createSourceFile('scene.ts',source,ts.ScriptTarget.Latest,true)
function extract(name){
 const fn=parsed.statements.find(s=>ts.isFunctionDeclaration(s)&&s.name?.text===name)
 assert.ok(fn,name)
 return fn.getText(parsed)
}
const transpile=code=>ts.transpileModule(code,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText
test('cotton sculpture is thick beveled geometry with separately shaded exposed cut edges',()=>{
 const cutout=new Function('THREE',transpile(extract('mesh')+'\n'+extract('cutout')+'\nreturn cutout'))(THREE)
 const shape=new THREE.Shape();shape.moveTo(0,0);shape.lineTo(1,0);shape.lineTo(1,1);shape.lineTo(0,1);shape.closePath()
 const face=new THREE.MeshStandardMaterial({color:0xfff2e3}),edge=new THREE.MeshStandardMaterial({color:0xc6a785})
 face.userData.cutEdge=edge
 const piece=cutout(shape,face,.5)
 try{
   piece.geometry.computeBoundingBox();const b=piece.geometry.boundingBox
   assert.ok(b.max.z-b.min.z>.17&&b.max.z-b.min.z<.20)
   assert.deepEqual(piece.material,[face,edge])
   assert.deepEqual(new Set(piece.geometry.groups.map(g=>g.materialIndex)),new Set([0,1]))
   assert.ok(piece.castShadow&&piece.receiveShadow)
 }finally{piece.geometry.dispose();face.dispose();edge.dispose()}
})
test('fallback texture stays inside individual raised paper layers and exported art retains visible stock',()=>{
 const exports={};new Function('exports',ts.transpileModule(fallback,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText)(exports)
 for(const side of ['front','back']){
  const svg=exports.fallbackArt(side)
  assert.ok(svg.includes('id="'+side+'-grain"'))
  assert.ok(svg.includes('id="'+side+'-lift"'))
  assert.ok(svg.includes('in2="SourceAlpha" operator="in"'))
  assert.ok(svg.includes('dy="2.8"')&&svg.includes('fill="#b5987a"'))
  assert.ok(!svg.includes('<image'),'fallback uses live procedural vector/textural geometry, not the concept raster')
 }
})
