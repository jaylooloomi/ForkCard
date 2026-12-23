import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { catalog } from '../src/assets/catalog.ts'
import { thumbnailPosition } from '../src/assets/swatches/position.ts'
const load=(name:string)=>readFileSync(new URL('../src/assets/swatches/'+name,import.meta.url))
const manifest=JSON.parse(load('manifest.json').toString())
test('150 exact numbered source crops match the supported catalogue order, IDs and titles',()=>{
 for(const axis of ['materials','themes','effects'] as const){
  const board=manifest[axis];assert.deepEqual(board.grid,[10,5]);assert.deepEqual(board.tileSize,[144,112]);assert.equal(board.cells.length,50)
  assert.match(board.source,/^docs\/50-[a-z-]+\.png$/)
  assert.equal(createHash('sha256').update(readFileSync(new URL('../'+board.source,import.meta.url))).digest('hex'),board.sourceSha256)
  assert.deepEqual(board.cells.map(({number,id,title}:{number:number,id:string,title:string})=>({number,id,title})),catalog[axis].map(({number,id,title})=>({number,id,title})))
  assert.equal(createHash('sha256').update(load(board.atlas)).digest('hex'),board.atlasSha256)
  assert.equal(new Set(board.cells.map((x:{sourceCrop:number[]})=>x.sourceCrop.join(','))).size,50)
  for(const entry of board.cells){
    const [x0,y0,x1,y1]=entry.sourceCrop;assert.ok(x0>=0&&y0>=0&&x1<=1536&&y1<=1024&&x0<x1&&y0<y1)
    const {x,y}=thumbnailPosition(entry.number);assert.ok(x>=0&&x<=100&&y>=0&&y<=100)
  }
 }
})
test('atlas positions target exact cell corners and cover unique 50 selections',()=>{
 assert.deepEqual(thumbnailPosition(1),{x:0,y:0})
 assert.deepEqual(thumbnailPosition(10),{x:100,y:0})
 assert.deepEqual(thumbnailPosition(11),{x:0,y:25})
 assert.deepEqual(thumbnailPosition(50),{x:100,y:100})
 assert.equal(new Set(Array.from({length:50},(_,i)=>JSON.stringify(thumbnailPosition(i+1)))).size,50)
 for(const n of [0,51,1.5,NaN])assert.throws(()=>thumbnailPosition(n))
})
