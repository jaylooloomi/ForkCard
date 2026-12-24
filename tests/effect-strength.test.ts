import test from 'node:test'
import assert from 'node:assert/strict'
import {initialStrength,normalizeStrength,persistStrength,STRENGTH_STEP} from '../src/effect-strength.ts'
import {cardDownloadUrl,cardPageUrl,readExportStrength} from '../src/export-route.ts'

const page='https://example.org/card/'
const selection={material:'graphite',theme:'flagship-chip',effect:'soft-sheen'}
const profile={...selection,locale:'en' as const,qrUrl:'',effectStrength:65}

test('every whole percentage survives the slider, download URL and return to the card',()=>{
 for(let value=0;value<=100;value++){
  assert.equal(value%STRENGTH_STEP,0)
  const query=new URL(cardDownloadUrl(page,selection,profile,'en','ink',value)!).searchParams
  assert.equal(query.has('s'),value!==profile.effectStrength)
  const saved=readExportStrength(profile,query)
  assert.equal(saved,value)
  const back=new URL(cardPageUrl(page,selection,'en','ink',saved)).searchParams
  assert.equal(initialStrength(profile.effectStrength,back),value)
 }
})
test('local strength is restored, preview overrides it, and reset returns to profile defaults',()=>{
 const values=new Map<string,string>()
 const storage={getItem:(k:string)=>values.get(k)??null,setItem:(k:string,v:string)=>values.set(k,v),removeItem:(k:string)=>values.delete(k)}
 const read=(params='')=>initialStrength(65,new URLSearchParams(params),storage)
 persistStrength(0,false,storage)
 assert.equal(read(),0)
 assert.equal(read('preview=1&strength=62'),62)
 assert.equal(read('preview=1'),65)
 assert.equal(read(),0)
 persistStrength(65,true,storage)
 assert.equal(read(),65)
 for(const bad of [null,undefined,true,Infinity,'',-1,'1.5','101','60%'])assert.equal(normalizeStrength(bad,65),65)
})
