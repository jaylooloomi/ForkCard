import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { catalog } from '../src/assets/catalog.ts'
import { thumbnailPosition } from '../src/assets/swatches/position.ts'
const load=(name:string)=>readFileSync(new URL('../src/assets/swatches/'+name,import.meta.url))
const manifest=JSON.parse(load('manifest.json').toString())
/** Canvas size from the header of a lossy (VP8) or extended (VP8X) WebP. */
const webpSize=(b:Buffer)=>b.toString('latin1',12,16)==='VP8X'?[b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1]:[b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff]
test('182 rendered thumbnails match the catalogue order, IDs and titles',()=>{
 const looks=JSON.parse(readFileSync(new URL('../templates/templates.json',import.meta.url),'utf8'))
 const previews=readFileSync(new URL('../src/assets/showcase/looks.webp',import.meta.url))
 assert.deepEqual(webpSize(previews),[12*240,Math.ceil(looks.length/12)*144],'showroom needs one thumbnail for every look')
 const fields={materials:'m',themes:'t',effects:'e'} as const
 for(const axis of ['materials','themes','effects'] as const){
  const sheet=manifest[axis],count=catalog[axis].length,rows=Math.ceil(count/10);assert.deepEqual(sheet.grid,[10,rows]);assert.deepEqual(sheet.tileSize,[216,168]);assert.equal(sheet.cells.length,count)
  const atlas=load(sheet.atlas)
  assert.deepEqual(webpSize(atlas),[2160,168*rows],axis+' atlas size')
  assert.equal(createHash('sha256').update(atlas).digest('hex'),sheet.atlasSha256,axis+' atlas and manifest belong together')
  assert.deepEqual(sheet.cells.map(({number,id,title}:{number:number,id:string,title:string})=>({number,id,title})),catalog[axis].map(({number,id,title})=>({number,id,title})))
  for(const entry of sheet.cells){
    assert.equal(entry.render[fields[axis]],entry.id,'the tile shows its own asset')
    const [x0,y0,x1,y1]=entry.render.crop;assert.ok(x0>=0&&y0>=0&&x1<=1&&y1<=1&&x0<x1&&y0<y1,entry.id+' crop stays on the card')
    const {x,y}=thumbnailPosition(entry.number,rows);assert.ok(x>=0&&x<=100&&y>=0&&y<=100)
  }
 }
})
