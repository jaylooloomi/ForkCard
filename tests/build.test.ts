import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {build} from 'vite'
import {catalog} from '../src/assets/catalog.ts'
const at=(path:string)=>fileURLToPath(new URL('../'+path,import.meta.url))
test('the first script names the pictures of all sixty rooms but carries none of them',async()=>{
 const result=await build({root:at(''),configFile:at('vite.config.ts'),logLevel:'silent',build:{write:false,rollupOptions:{input:at('src/site/world.ts'),preserveEntrySignatures:'strict'}}})
 const {output}=(Array.isArray(result)?result[0]:result) as {output:{type:string,fileName:string,code?:string}[]}
 const code=output.filter(file=>file.type==='chunk').map(file=>file.code).join('')
 // One room and two print variants per theme.
 assert.equal(output.filter(file=>file.fileName.endsWith('.webp')).length,catalog.themes.length*3)
 assert.doesNotMatch(code,/data:image/)
 assert.ok(code.length<60_000,'the list of rooms weighs '+code.length)
})
test('the grain over the rooms is a small tile',()=>{assert.ok(statSync(at('src/assets/site/grain.png')).size<10_000)})
