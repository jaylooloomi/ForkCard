import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {projectQuad,layouts,showcasePresets,renderPhotoPixels,SHOWCASE_WIDTH,SHOWCASE_HEIGHT,PRINT_INSET} from '../src/showcase-render.ts'
import {homography,invert,transform,insidePolygon,compositePlacement,type Quad,type Pixels} from '../src/showcase-photo.ts'
import {PHOTO_WIDTH,PHOTO_HEIGHT} from '../src/showcase-layouts.ts'
import {showcaseCopy} from '../src/showcase-copy.ts'
import {siteCopy} from '../src/site-copy.ts'
import {locales} from '../src/config.ts'
import {unzipSync} from 'fflate'
import {showcaseArchive} from '../src/showcase-archive.ts'
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b)
const make=(width:number,height:number,color:readonly number[]):Pixels=>{
 const data=new Uint8ClampedArray(width*height*4)
 for(let i=0;i<data.length;i+=4)data.set(color,i)
 return {width,height,data}
}
const pixel=(image:Pixels,x:number,y:number)=>Array.from(image.data.subarray((y*image.width+x)*4,(y*image.width+x)*4+4))
test('four photographic layouts map exact corners, inverse and interior, with two distinct faces',()=>{
 for(const preset of showcasePresets){
  assert.equal(layouts[preset].length,2)
  assert.deepEqual(new Set(layouts[preset].map(c=>c.side)),new Set([0,1]))
  for(const entry of layouts[preset]){
   const m=homography(entry.quad),inverse=invert(m)
   for(const [i,[u,v]] of [[0,0],[1,0],[1,1],[0,1]].entries()){
    const dst=projectQuad(entry.quad,u,v);near(dst[0],entry.quad[i][0]);near(dst[1],entry.quad[i][1])
   }
   for(let u=0;u<=1;u+=.1)for(let v=0;v<=1;v+=.1){
    const [x,y]=transform(m,u,v);assert.ok(x>0&&x<PHOTO_WIDTH&&y>0&&y<PHOTO_HEIGHT)
    const [a,b]=transform(inverse,x,y);near(a,u);near(b,v)
   }
  }
 }
 assert.throws(()=>homography([[0,0],[1,1],[2,2],[3,3]]),/Degenerate/)
})
test('inverse texture projection preserves photographic backdrop and foreground occlusion; lighting modulates the card',()=>{
 const photo=make(100,100,[220,220,220,255]),src=make(50,30,[160,48,32,255])
 const out={...photo,data:new Uint8ClampedArray(photo.data)},quad:Quad=[[10,10],[90,10],[80,90],[20,90]]
 const left=(45*100+26)*4
 photo.data.set([100,100,100,255],left);out.data.set([100,100,100,255],left)
 const mask=[[40,40],[60,40],[60,70],[40,70]] as const
 compositePlacement(out,photo,src,{side:0,quad,occlusions:[mask]})
 assert.deepEqual(pixel(out,0,0),[220,220,220,255])
 assert.deepEqual(pixel(out,50,50),[220,220,220,255])
 assert.ok(insidePolygon(50,50,mask));assert.equal(insidePolygon(70,50,mask),false)
 assert.deepEqual(pixel(out,30,45),[160,48,32,255])
 assert.ok(pixel(out,26,45)[0]<150)
 // No internal seams or holes; the entire unoccluded inner run is printed.
 for(let x=25;x<=37;x++)assert.ok(pixel(out,x,30)[0]<200)
})
test('each photo mockup draws both exact card sources; inset physically removes stock bevel only',()=>{
 const front=make(1500,900,[130,32,20,255]),back=make(1500,900,[25,90,140,255]),photo=make(PHOTO_WIDTH,PHOTO_HEIGHT,[224,224,224,255])
 assert.deepEqual(PRINT_INSET,{x:21,y:19})
 // Contrasting perimeter must not appear on printed face.
 for(let x=0;x<front.width;x++)front.data.set([0,255,0,255],x*4)
 for(const preset of showcasePresets){
  const result=renderPhotoPixels(front,back,photo,preset)
  assert.deepEqual([result.width,result.height],[PHOTO_WIDTH,PHOTO_HEIGHT])
  assert.deepEqual(pixel(result,0,0),[224,224,224,255])
  for(const entry of layouts[preset]){
   const [x,y]=projectQuad(entry.quad,.5,.4)
   assert.deepEqual(pixel(result,Math.floor(x),Math.floor(y)),entry.side===0?[130,32,20,255]:[25,90,140,255])
  }
 }
})
test('browser wrapper retains final format 1800x1200 and uses same native compositor',()=>{
 const src=readFileSync(new URL('../src/showcase-render.ts',import.meta.url),'utf8')
 assert.match(src,/renderPhotoPixels\(frontCtx.getImageData/)
 assert.match(src,/final\.drawImage\(native,0,0,SHOWCASE_WIDTH,SHOWCASE_HEIGHT\)/)
 assert.equal(SHOWCASE_WIDTH,1800);assert.equal(SHOWCASE_HEIGHT,1200)
 const ui=readFileSync(new URL('../src/showcase.ts',import.meta.url),'utf8')
 assert.match(ui,/photo\.src=photoUrl\[preset\];await photo\.decode\(\)/)
 // Every scene is photographed once and shown in its own frame; the file you save is that picture.
 assert.match(ui,/before=prints\.get\(preset\);if\(before\)return before/)
 assert.match(ui,/download\.download=`forkcard-showcase-\$\{locale\}\.zip`/)
 assert.match(ui,/download\.removeAttribute\('href'\)/)
 assert.match(ui,/if\(token!==version\)return/)
 assert.match(ui,/URL\.revokeObjectURL/)
 for(const name of showcasePresets){
  const webp=readFileSync(new URL('../src/assets/showcase/'+name+'.webp',import.meta.url))
  assert.equal(webp.subarray(0,4).toString(),'RIFF');assert.equal(webp.subarray(8,12).toString(),'WEBP')
  assert.ok(webp.length<320000)
 }
})
test('the ZIP contains all four original images with localized names and never returns a partial download',async()=>{
 for(const locale of locales){
  const names=showcaseCopy[locale].presets
  const bundle=await showcaseArchive(names,async scene=>new Blob([scene]))
  assert.equal(bundle.type,'application/zip')
  const contents=unzipSync(new Uint8Array(await bundle.arrayBuffer()))
  assert.equal(Object.keys(contents).length,4)
  showcasePresets.forEach((scene,i)=>assert.equal(new TextDecoder().decode(contents[`0${i+1}-${names[scene]}.png`]),scene))
 }
 await assert.rejects(showcaseArchive(showcaseCopy.en.presets,async scene=>{
  if(scene==='marble')throw Error('missing scene')
  return new Blob([scene])
 }),/missing scene/)
})
test('eight localized controls and one shared plain PNG face renderer preserve explicit finish',()=>{
 assert.equal(Object.keys(showcaseCopy).length,8);for(const words of Object.values(showcaseCopy)){assert.equal(Object.keys(words.presets).length,4);assert.ok(words.fallback)}
 for(const locale of locales){const words=siteCopy[locale];assert.ok(words.showTitle&&words.showText&&words.download&&words.shooting&&words.failed)}
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8'),download=readFileSync(new URL('../src/download.ts',import.meta.url),'utf8')
 assert.match(main,/cardDownloadUrl\(location.href,applied,shown,locale,textFinish,strength\)/)
 assert.match(main,/query.get\('view'\)==='showcase'/)
 // One studio draws the faces for both pages. It makes the picture once for a look; another language only prints other words.
 assert.match(download,/faces=createStudio\(profile,href\)/);assert.match(download,/stackCardFaces\(front,rear\)/);assert.match(download,/mountShowcase\(mount,\{locale:first,look,lead,keep,faces\}\)/)
 assert.match(download,/if\(art\?\.key!==key\)art=\{key,done:captureArt\(look,step\)\}/)
})
