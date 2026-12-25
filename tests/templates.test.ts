import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs'
import {catalog} from '../src/assets/catalog.ts'
import {groups,inGroup,showroomLook} from '../src/site/look-groups.ts'
import {isLocale} from '../src/config.ts'
import {TEXT_FINISHES,type TextFinish} from '../src/text-finish.ts'
// @ts-expect-error a plain script without types
import {pages,templates} from '../scripts/qa/templates.mjs'
type Look={file:string;theme:string;material:string;effect:string;textFinish:TextFinish;effectStrength?:number;series?:string;locale:string}
const looks=templates as Look[],root=new URL('../',import.meta.url)
test('seventy-four different looks use the whole catalogue and every print finish',()=>{
 assert.equal(groups[0],'all')
 for(const look of looks){
  const displayed=showroomLook(look)
  assert.ok(catalog.materials.some(item=>item.id===displayed.material))
  assert.ok(catalog.effects.some(item=>item.id===displayed.effect))
  if(look.theme==='insurance'){
   assert.equal(look.effect,'rainbow-prism')
   assert.equal(displayed.material,'midnight-glass')
   assert.equal(displayed.effect,'none')
  }
  const visible=groups.filter(group=>inGroup(group,look.theme,look.series==='tech'))
  assert.equal(visible.length,2,look.file+' should appear in All and one category')
  if(look.series==='tech')assert.ok(visible.includes('tech'))
 }
 for(const group of groups)assert.ok(looks.some(look=>inGroup(group,look.theme,look.series==='tech')),group)
 assert.equal(looks.length,74)
 assert.equal(new Set(looks.map(look=>[look.theme,look.material,look.effect].join())).size,74)
 for(const [axis,key] of [['themes','theme'],['materials','material'],['effects','effect']] as const){
  const used=new Set(looks.map(look=>look[key])),known=catalog[axis].map(entry=>entry.id)
  assert.deepEqual(known.filter(id=>!used.has(id)),[],axis+' missing');assert.deepEqual([...used].filter(id=>!known.includes(id)),[],axis+' unknown')
 }
 assert.deepEqual(TEXT_FINISHES.filter(id=>!looks.some(look=>look.textFinish===id)),[])
 // Twelve of them are made for technology companies: numbers 51 to 60 of every shelf, and an effect that keeps to the background.
 const tech=looks.filter(look=>look.series==='tech');assert.equal(tech.length,12)
 for(const [axis,key] of [['themes','theme'],['materials','material'],['effects','effect']] as const)assert.deepEqual(catalog[axis].slice(50,60).map(entry=>entry.id).filter(id=>!tech.some(look=>look[key]===id)),[],axis+' of the series')
 assert.ok(looks.every(look=>look.effectStrength===undefined||look.effect!=='none'&&look.effectStrength>0&&look.effectStrength<100&&look.effectStrength%5===0))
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
test('the READMEs show the current list',()=>{
 for(const [file,write] of Object.entries(pages as Record<string,(text:string)=>string>)){
  const text=readFileSync(new URL(file,root),'utf8').replaceAll('\r\n','\n')
  assert.equal(text,write(text),file+': run scripts/qa/templates.mjs tables')
 }
})
test('each README uses its own interface screenshots and tour at the same display width',()=>{
 for(const [file,suffix] of [['README.md','-en'],['README.zh-TW.md','']]){
  const text=readFileSync(new URL(file,root),'utf8')
  const tour='docs/media/fork-card-tour'+suffix
  const pictures=['card','agent','edit','customize','photograph','save'].map(view=>'docs/site-'+view+suffix+'.webp')
  pictures.push(tour+'.webp','docs/media/fork-card-flight.webp')
  for(const path of pictures){
   const tag=text.match(/<img [^>]+>/g)?.find(tag=>tag.includes('src="'+path+'"'))
   assert.ok(tag?.includes('width="900"')&&!tag.includes('height='),file+' '+path)
   assert.ok(existsSync(new URL(path,root)),path)
  }
  assert.ok(text.includes('href="'+tour+'.mp4"')&&existsSync(new URL(tour+'.mp4',root)),file)
 }
})
