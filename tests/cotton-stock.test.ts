import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {cottonStockField} from '../src/cotton-stock.ts'
test('premium cardstock texture is deterministic, neutral, quiet, and has independent height',()=>{
 const a=cottonStockField(256),b=cottonStockField(256)
 assert.deepEqual(a,b);assert.notDeepEqual(a.diffuse,a.height)
 const v=a.diffuse.filter((_c,i)=>i%4===0)
 const mean=v.reduce((sum,n)=>sum+n,0)/v.length,sd=Math.sqrt(v.reduce((sum,n)=>sum+(n-mean)**2,0)/v.length)
 assert.ok(mean>245&&mean<249);assert.ok(sd>.5&&sd<2)
 assert.ok(v.every(n=>n>=240&&n<=254))
 for(let i=0;i<a.diffuse.length;i+=4){assert.equal(a.diffuse[i],a.diffuse[i+1]);assert.equal(a.diffuse[i],a.diffuse[i+2]);assert.equal(a.diffuse[i+3],255)}
})
test('real material connects separate albedo/bump fields and shallow optical relief',()=>{
 const scene=readFileSync(new URL('../src/scene.ts',import.meta.url),'utf8')
 assert.match(scene,/make\(diffuse,THREE.SRGBColorSpace\)/)
 assert.match(scene,/make\(height,THREE.NoColorSpace\)/)
 assert.match(scene,/bumpScale:\.009/);assert.match(scene,/surface\?2.0:1.35/)
 const fallback=readFileSync(new URL('../src/fallback.ts',import.meta.url),'utf8')
 assert.match(fallback,/flood-opacity="\.23"/);assert.match(fallback,/slope="\.14"/)
})
test('front typography establishes print groups and matching Canvas rule',()=>{
 const css=readFileSync(new URL('../src/card-copy.css',import.meta.url),'utf8'),exp=readFileSync(new URL('../src/download.ts',import.meta.url),'utf8')
 assert.match(css,/\.front-copy #company\{order:4\}/);assert.match(css,/\.front-copy \.foil-divider\{order:5\}/)
 assert.match(css,/\.front-copy \.contact-card\{order:6\}/);assert.match(css,/width:17cqw;height:\.16cqw/)
 assert.match(exp,/paintFinishedRule\(ctx,x,y,255,2.4/)
 assert.ok(exp.indexOf('y+=6.75+fitLine(ctx,info.company')<exp.indexOf('y+=24;paintFinishedRule(ctx,x,y,255'))
})

test('back tagline and expertise are contact-sized, wrapped rather than shrunk',()=>{
 const css=readFileSync(new URL('../src/card-copy.css',import.meta.url),'utf8'),exp=readFileSync(new URL('../src/download.ts',import.meta.url),'utf8')
 assert.match(css,/#tagline\[data-long=true\]\{font-size:3\.15cqw\}/)
 assert.match(css,/\.expertise p\{\s*font-family:var\(--card-sans\);font-size:3\.15cqw/)
 assert.match(exp,/ctx.font='400 '\+CONTACT_LAYOUT.fontSize/)
 assert.match(exp,/printBody\(ctx,info.tagline/)
 assert.match(exp,/printBody\(ctx,area/)
})
