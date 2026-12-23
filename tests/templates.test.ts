import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs'
import {catalog} from '../src/assets/catalog.ts'
import {isLocale} from '../src/config.ts'
import {TEXT_FINISHES,type TextFinish} from '../src/text-finish.ts'
// @ts-expect-error a plain script without types
import {pages,templates} from '../scripts/qa/templates.mjs'
type Look={file:string;theme:string;material:string;effect:string;textFinish:TextFinish;locale:string}
const looks=templates as Look[],root=new URL('../',import.meta.url)
test('sixty different looks use the whole catalogue and every print finish',()=>{
 assert.equal(looks.length,60)
 assert.equal(new Set(looks.map(look=>[look.theme,look.material,look.effect].join())).size,60)
 for(const [axis,key] of [['themes','theme'],['materials','material'],['effects','effect']] as const){
  const used=new Set(looks.map(look=>look[key])),known=catalog[axis].map(entry=>entry.id)
  assert.deepEqual(known.filter(id=>!used.has(id)),[],axis+' missing');assert.deepEqual([...used].filter(id=>!known.includes(id)),[],axis+' unknown')
 }
 assert.deepEqual(TEXT_FINISHES.filter(id=>!looks.some(look=>look.textFinish===id)),[])
 assert.ok(looks.every(look=>isLocale(look.locale)&&TEXT_FINISHES.includes(look.textFinish)))
})
test('every look has its picture and no picture is left over',()=>{
 for(const [i,look] of looks.entries()){
  assert.equal(look.file,`${String(i+1).padStart(2,'0')}-${look.theme}-${look.material}.webp`)
  const file=new URL('templates/'+look.file,root);assert.ok(existsSync(file),look.file)
  assert.equal(readFileSync(file).subarray(8,12).toString(),'WEBP');assert.ok(statSync(file).size<400_000,look.file+' is too heavy')
 }
 assert.equal(readdirSync(new URL('templates/',root)).filter(name=>name.endsWith('.webp')).length,looks.length)
})
test('both READMEs show the current list',()=>{
 for(const [file,write] of Object.entries(pages as Record<string,(text:string)=>string>)){
  const text=readFileSync(new URL(file,root),'utf8').replaceAll('\r\n','\n')
  assert.equal(text,write(text),file+': run scripts/qa/templates.mjs tables')
 }
})
