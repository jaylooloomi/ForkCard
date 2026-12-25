import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, existsSync } from 'node:fs'
import { catalog,canonicalAssetId,defaults } from '../src/assets/catalog.ts'

test('distinct numbered board IDs in each of three axes',()=>{
  for(const [axis,entries] of Object.entries(catalog)){
    const count=axis==='themes'?62:60
    assert.equal(entries.length,count)
    assert.deepEqual(entries.map(e=>e.number),Array.from({length:count},(_,i)=>i+1))
    assert.equal(new Set(entries.map(e=>e.id)).size,count)
    for(const entry of entries)assert.match(entry.id,/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    assert.ok(entries.find(e=>e.id===defaults[axis]))
  }
  assert.equal(canonicalAssetId('effects','fire'),'embers')
  assert.equal(canonicalAssetId('effects','particles'),'golden-dust')
  assert.equal(canonicalAssetId('effects','constructor'),undefined)
})
test('each shipped module has exact catalog identity, contract and provenance',async()=>{
  for(const [axis,entries] of Object.entries(catalog)){
    const dir=new URL('../src/assets/'+axis+'/',import.meta.url)
    if(!existsSync(dir))continue
    const actual=readdirSync(dir,{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>e.name)
    for(const name of actual){
      assert.ok(entries.some(e=>e.id===name),'unknown asset folder: '+axis+'/'+name)
      const root=new URL(name+'/',dir)
      assert.ok(existsSync(new URL('README.md',root)))
      assert.ok(existsSync(new URL('index.ts',root)))
      const {default:asset}=await import(new URL('index.ts',root).href)
      assert.equal(asset.kind,axis.slice(0,-1));assert.equal(asset.id,name);assert.equal(typeof asset.create,'function')
      assert.ok(typeof asset.title==='string'&&asset.title.trim())
    }
  }
})

import * as THREE from 'three'
import {createArt,artworkBounds,disposeArt} from '../src/assets/runtime.ts'
test('each installed theme stays inside the actual shared layout safe zone',async()=>{
 const dir=new URL('../src/assets/themes/',import.meta.url)
 if(!existsSync(dir))return
 for(const name of readdirSync(dir,{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>e.name)){
   const {default:theme}=await import(new URL(name+'/index.ts',dir).href)
   for(const mode of ['front','back'] as const)for(const mobile of [true,false]){
     const ctx={width:10,height:6.25,mobile,mode,seed:519}
     const b=artworkBounds(mode,'theme',mobile)
     const a=createArt(theme,ctx,'theme')!
     try{
       for(const time of [0,.5,1,2,4]){
         a.update({time,delta:.1,motion:true})
         const box=new THREE.Box3().setFromObject(a.group,true)
         assert.ok(box.min.x>=b.minX-.001&&box.max.x<=b.maxX+.001&&box.min.y>=b.minY-.001&&box.max.y<=b.maxY+.001, name+' '+mode+' '+mobile+' '+JSON.stringify(box))
       }
       a.update({time:10,delta:0,motion:false})
       const box=new THREE.Box3().setFromObject(a.group,true)
       assert.ok(box.min.x>=b.minX-.001&&box.max.x<=b.maxX+.001&&box.min.y>=b.minY-.001&&box.max.y<=b.maxY+.001)
     }finally{a.dispose?.();disposeArt(a.group)}
   }
 }
})
