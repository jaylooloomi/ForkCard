import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readdirSync} from 'node:fs'
import {catalog} from '../src/assets/catalog.ts'
const root=new URL('../',import.meta.url)
// Aliases keep earlier forks' profile.json working; every entry is now a native module.
const aliases={materials:{'paper-studio':'paper-studio'},themes:{'ai-robots':'ai-robots'},effects:{none:'none',embers:'fire',rain:'rain',sakura:'sakura','golden-dust':'particles'}}
test('final inventory contains 150 unique board entries, each a native documented module (None is intentionally empty)',()=>{
 for(const [axis,entries] of Object.entries(catalog)){
  assert.equal(entries.length,50)
  assert.deepEqual(entries.map(e=>e.number),Array.from({length:50},(_,i)=>i+1))
  assert.equal(new Set(entries.map(e=>e.id)).size,50)
  assert.deepEqual(Object.fromEntries(entries.filter(e=>e.legacy).map(e=>[e.id,e.legacy])),aliases[axis])
  const native=entries.filter(e=>e.id!=='none').map(e=>e.id).sort()
  assert.deepEqual(readdirSync(new URL('src/assets/'+axis+'/',root),{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>d.name).sort(),native)
  for(const id of native)for(const file of ['index.ts','README.md'])assert.ok(existsSync(new URL('src/assets/'+axis+'/'+id+'/'+file,root)),id+' '+file)
 }
})
