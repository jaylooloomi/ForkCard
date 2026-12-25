import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {catalog,type Axis} from '../src/assets/catalog.ts'
import {locales} from '../src/config.ts'
import {nameFrom,matchesWork,type WorkBook} from '../src/work-names.ts'
const axes=['materials','themes','effects'] as const satisfies readonly Axis[]
const book=(locale:string)=>JSON.parse(readFileSync(new URL('../src/locales/works/'+locale+'.json',import.meta.url),'utf8')) as WorkBook
test('all 182 works carry a title and a plain name in all eight languages, in catalogue order',()=>{
 for(const locale of locales){
  const names=book(locale)
  for(const axis of axes){
   assert.deepEqual(Object.keys(names[axis]),catalog[axis].map(entry=>entry.id),locale+' '+axis)
   for(const [id,pair] of Object.entries(names[axis])){
    assert.equal(pair.length,2,locale+' '+id)
    const {title,plain}=nameFrom(names,axis,id)
    for(const text of [title,plain]){assert.equal(text,text.trim());assert.ok(text.length>0&&text.length<=26,locale+' '+id+' '+text);assert.doesNotMatch(text,/\||  /,'marks for the typesetter are not shown')}
   }
   // Two works with one title could not be told apart in the picker.
   for(const column of [0,1])assert.equal(new Set(Object.values(names[axis]).map(pair=>pair[column])).size,catalog[axis].length,locale+' '+axis)
  }
 }
})
test('titles are written for each language rather than copied from English',()=>{
 const en=book('en')
 for(const locale of locales){
  if(locale==='en')continue
  const names=book(locale)
  for(const axis of axes)for(const id of Object.keys(names[axis]))assert.notEqual(names[axis][id][0],en[axis][id][0],locale+' '+id)
 }
})
test('an unloaded language falls back to the catalogue word instead of an empty label',()=>{
 assert.deepEqual(nameFrom(undefined,'materials','walnut'),{title:'Walnut',plain:'Walnut',marked:'Walnut'})
 assert.deepEqual(nameFrom(book('zh-TW'),'themes','coffee'),{title:'夜半手沖',plain:'咖啡',marked:'夜半手沖'})
})
test('search answers to title, plain name, English name and number, ignoring accents and case',()=>{
 const find=(locale:string,axis:Axis,query:string)=>{
  const names=book(locale)
  return catalog[axis].filter(entry=>matchesWork(nameFrom(names,axis,entry.id),entry,query)).map(entry=>entry.id)
 }
 assert.deepEqual(find('zh-TW','materials','胡桃'),['walnut'])
 assert.deepEqual(find('zh-TW','materials','walnut'),['walnut'])
 assert.deepEqual(find('zh-TW','themes','手沖'),['coffee'])
 assert.deepEqual(find('fr','materials','CHENE'),['oak'])
 assert.deepEqual(find('en','themes','07'),['industrial-pc'])
 assert.deepEqual(find('en','themes','late pour'),['coffee'])
 // Where a title breaks makes no difference to who looks for it.
 assert.deepEqual(find('en','themes','jug of peonies'),['florist'])
 assert.deepEqual(find('ja','themes','ひと筆アンパサンド'),['graphic-design'])
 assert.equal(find('en','effects','  ').length,60)
 assert.deepEqual(find('en','effects','zzzz'),[])
})
