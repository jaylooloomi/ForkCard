import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readdirSync} from 'node:fs'
import {catalog} from '../src/assets/catalog.ts'
const root=new URL('../',import.meta.url)
const promotedEffects=new Set(['embers','sakura','golden-dust'])
const isNative=(axis,e)=>!e.legacy||(axis==='effects'&&promotedEffects.has(e.id))
const legacyIDs={materials:['paper-studio'],themes:['ai-robots'],effects:['none','rain','sakura','embers','golden-dust']}
test('final inventory contains 150 unique board entries with independent source and verification evidence',()=>{
 for(const [axis,entries] of Object.entries(catalog)){
  assert.equal(entries.length,50)
  assert.deepEqual(entries.map(e=>e.number),Array.from({length:50},(_,i)=>i+1))
  assert.equal(new Set(entries.map(e=>e.id)).size,50)
  assert.deepEqual(entries.filter(e=>e.legacy).map(e=>e.id).sort(),legacyIDs[axis].slice().sort())
  for(const entry of entries){
   const folder=entry.legacy?(axis==='materials'?'src/assets/legacy/':'tests/legacy/')+axis+'/'+entry.id+'/':'src/assets/'+axis+'/'+entry.id+'/'
   const dir=new URL(folder,root)
   assert.ok(existsSync(new URL('README.md',dir)),folder+' README')
   assert.ok(readdirSync(dir).some(name=>/(?:\.test\.(?:mjs|ts)|^test\.mjs|^verify\.mjs)$/.test(name)),folder+' tests')
   if(isNative(axis,entry))assert.ok(existsSync(new URL('src/assets/'+axis+'/'+entry.id+'/index.ts',root)),entry.id+' native module')
   else assert.ok(!existsSync(new URL('src/assets/'+axis+'/'+entry.id+'/index.ts',root)),folder+' no duplicate dynamic module')
  }
  const installed=readdirSync(new URL('src/assets/'+axis+'/',root),{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>d.name).sort()
  assert.deepEqual(installed,entries.filter(e=>isNative(axis,e)).map(e=>e.id).sort())
 }
})
