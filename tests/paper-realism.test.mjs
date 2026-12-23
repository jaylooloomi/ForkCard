import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
const fallback=readFileSync(new URL('../src/fallback.ts',import.meta.url),'utf8')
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
