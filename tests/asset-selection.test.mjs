import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { createServer } from 'vite'
import {fileURLToPath} from 'node:url'
import { catalog, defaults } from '../src/assets/catalog.ts'
const axes={materials:'material',themes:'theme',effects:'effect'}
test('Vite-transformed loader exposes each installed axis ID and chooses only requested modules or real legacy fallback',async()=>{
 const vite=await createServer({configFile:false,root:fileURLToPath(new URL('../',import.meta.url)),server:{middlewareMode:true,watch:null,hmr:false,ws:false},appType:'custom'})
 try{
   const loader=await vite.ssrLoadModule('/src/assets/loader.ts')
   for(const [axis,entries] of Object.entries(catalog)){
     const singular=axes[axis]
     const choices=loader.assetChoices(axis)
     assert.equal(choices.length,entries.length)
     for(const entry of entries){
       const installed=existsSync(new URL('../src/assets/'+axis+'/'+entry.id+'/index.ts',import.meta.url))
       assert.equal(choices.find(c=>c.id===entry.id).available,installed||Boolean(entry.legacy),axis+'/'+entry.id)
       const assets=await loader.loadAssets({[singular]:entry.id})
       assert.equal(assets[singular+'Id'],installed||entry.legacy?entry.id:defaults[axis],axis+'/'+entry.id)
       if(installed){
         assert.equal(assets[singular].kind,singular,axis+'/'+entry.id)
         assert.equal(assets[singular].id,entry.id,axis+'/'+entry.id)
         assert.equal(typeof assets[singular].create,'function')
       }
     }
   }
   assert.equal((await loader.loadAssets({effect:'fire'})).effectId,'embers')
   assert.equal((await loader.loadAssets({effect:'particles'})).effectId,'golden-dust')
   for(const [axis,singular] of Object.entries(axes)){
     assert.equal((await loader.loadAssets({[singular]:'unrecognized-id'}))[singular+'Id'],defaults[axis])
   }
 }finally{await vite.close()}
})
