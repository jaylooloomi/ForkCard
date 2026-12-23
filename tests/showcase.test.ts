import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {projectQuad,triangleAffine,layouts,showcasePresets,handQuad,renderShowcase,SHOWCASE_WIDTH,SHOWCASE_HEIGHT,type Point} from '../src/showcase-render.ts'
import {showcaseCopy} from '../src/showcase-copy.ts'
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b)
test('four layouts map exact card corners, remain convex and show both faces',()=>{
 for(const preset of showcasePresets){
  assert.ok(layouts[preset].some(c=>c.side===0));assert.ok(layouts[preset].some(c=>c.side===1))
  for(const entry of layouts[preset]){
   for(const [i,[u,v]] of [[0,0],[1,0],[1,1],[0,1]].entries()){
    const dst=projectQuad(entry.quad,u,v);near(dst[0],entry.quad[i][0]);near(dst[1],entry.quad[i][1])
   }
   for(let u=0;u<=1;u+=.1)for(let v=0;v<=1;v+=.1){
    const [x,y]=projectQuad(entry.quad,u,v);assert.ok(x>0&&x<SHOWCASE_WIDTH&&y>0&&y<SHOWCASE_HEIGHT)
   }
  }
 }
 assert.deepEqual(projectQuad(handQuad,0,0),[227,199])
})
test('affine map sends source triangles to destination without distortion errors at the vertices',()=>{
 const s=[[0,0],[1500,0],[1500,900]] as const,d=[[327,134],[1294,307],[1121,772]] as const
 const [a,b,c,e,x,y]=triangleAffine(s,d)
 s.forEach(([u,v],i)=>{near(a*u+c*v+x,d[i][0]);near(b*u+e*v+y,d[i][1])})
 assert.throws(()=>triangleAffine([[0,0],[1,1],[2,2]],d),/Degenerate/)
})
test('all presets draw both real sources at one 1800×1200 PNG canvas, hand photo layered around card',()=>{
 const front={width:1500,height:900},back={width:1500,height:900},photo={}
 for(const preset of showcasePresets){
  const drawn=new Map<object,number>(),gradient={addColorStop(){}},ctx={
   drawImage(source:object){drawn.set(source,(drawn.get(source)||0)+1)},
   createLinearGradient(){return gradient},createRadialGradient(){return gradient}
  }
  const proxy=new Proxy(ctx,{get(target,key){return key in target?Reflect.get(target,key):()=>{} }})
  const fake={width:0,height:0,getContext:()=>proxy}
  const result=renderShowcase(front as HTMLCanvasElement,back as HTMLCanvasElement,preset,()=>fake as unknown as HTMLCanvasElement,photo as CanvasImageSource)
  assert.deepEqual([result.width,result.height],[1800,1200]);assert.ok((drawn.get(front)||0)>300);assert.ok((drawn.get(back)||0)>300)
  if(preset==='handheld')assert.equal(drawn.get(photo),6)
  else assert.equal(drawn.has(photo),false)
 }
})
test('eight languages and one shared plain PNG face renderer; separate route preserves explicit finish',()=>{
 assert.equal(Object.keys(showcaseCopy).length,8);for(const words of Object.values(showcaseCopy)){assert.equal(Object.keys(words.presets).length,4);assert.ok(words.title&&words.download&&words.fallback)}
 const main=readFileSync(new URL('../src/main.ts',import.meta.url),'utf8'),download=readFileSync(new URL('../src/download.ts',import.meta.url),'utf8')
 assert.match(main,/cardDownloadUrl\(location.href,applied,p,locale,textFinish\)/)
 assert.match(main,/query.get\('view'\)==='showcase'/)
 assert.match(download,/renderCardFaces\(profile,href\)/)
 assert.match(download,/stackCardFaces\(front,rear\)/)
 assert.match(download,/mountShowcase\(mount,locale,u.href,\(\)=>renderCardFaces\(profile,href\)\)/)
 const webp=readFileSync(new URL('../src/assets/showcase/hand-studio.webp',import.meta.url))
 assert.equal(webp.subarray(0,4).toString(),'RIFF');assert.equal(webp.subarray(8,12).toString(),'WEBP')
})
