import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
test('curl capture uses selected material background/accent; default keeps warm paper',async()=>{
 const vite=await createServer({configFile:false,root:new URL('../',import.meta.url).pathname,server:{middlewareMode:true,watch:null,hmr:false,ws:false},appType:'custom'})
 try{
  const savedImage=globalThis.Image
  globalThis.Image=class Image {complete=true;naturalWidth=384;src=''}
  let snapshotFace
  try{({snapshotFace}=await vite.ssrLoadModule('/src/page-curl.ts'))}finally{if(savedImage===undefined)delete globalThis.Image;else globalThis.Image=savedImage}
  const savedDocument=globalThis.document,savedStyle=globalThis.getComputedStyle
  const rect={left:0,top:0,width:400,height:700}
  const divider={hidden:false,classList:{contains:x=>x==='foil-divider'},getClientRects:()=>[rect],getBoundingClientRect:()=>({left:20,top:80,width:34,height:2})}
  const face={getBoundingClientRect:()=>rect,querySelector:s=>s==='canvas.real-scene'?{getBoundingClientRect:()=>({left:0,top:350,width:400,height:350})}:null,querySelectorAll:()=>[divider]}
  function capture(custom){
   const fills=[],images=[],grad={gradient:true,stops:[],addColorStop(at,color){this.stops.push([at,color])}}
   const ctx={scale(){},createLinearGradient(){return grad},fillRect(){fills.push(this.fillStyle)},drawImage(image,x,y,w,h){images.push({image,x,y,w,h,opacity:this.globalAlpha})}}
   globalThis.document={documentElement:{dataset:custom?{customMaterial:'true'}:{}},createElement:()=>({getContext:()=>ctx})}
   globalThis.getComputedStyle=(el,pseudo)=>pseudo==='::before'?{display:'block',backgroundImage:'url(/portrait-fibres.png)',opacity:'.76'}:{backgroundColor:el===face?'rgb(28, 48, 60)':'rgb(92, 170, 190)'}
   snapshotFace(face,{width:0,height:0})
   return {fills,grad,images}
  }
  try{
   const actual=capture(true)
   assert.deepEqual(actual.fills,['rgb(28, 48, 60)','rgb(92, 170, 190)'])
   assert.equal(actual.images.length,0)
   const defaultPaper=capture(false)
   assert.equal(defaultPaper.fills[0],defaultPaper.grad)
   assert.deepEqual(defaultPaper.grad.stops,[[0,'#fff3e1'],[1,'#eddbc1']])
   assert.equal(defaultPaper.fills[1],'#b68d57')
   assert.equal(defaultPaper.images.length,1)
   const {image,...drawing}=defaultPaper.images[0];assert.match(image.src,/portrait-fibres/);assert.deepEqual(drawing,{x:0,y:0,w:400,h:700,opacity:.76})
  }finally{
   if(savedDocument===undefined)delete globalThis.document;else globalThis.document=savedDocument
   if(savedStyle===undefined)delete globalThis.getComputedStyle;else globalThis.getComputedStyle=savedStyle
  }
 }finally{await vite.close()}
})
