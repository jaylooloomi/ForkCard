import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
import {fileURLToPath} from 'node:url'
test('curl capture uses selected material background/accent; default keeps warm paper',async()=>{
 const vite=await createServer({configFile:false,root:fileURLToPath(new URL('../',import.meta.url)),server:{middlewareMode:true,watch:null,hmr:false,ws:false},appType:'custom'})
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

test('rotated portrait display captures a landscape curl texture with correct art and QR coordinates',async()=>{
 const vite=await createServer({configFile:false,root:fileURLToPath(new URL('../',import.meta.url)),server:{middlewareMode:true,watch:null,hmr:false,ws:false},appType:'custom'})
 const savedDocument=globalThis.document,savedStyle=globalThis.getComputedStyle,savedImage=globalThis.Image
 try{
  globalThis.Image=class Image {complete=true;naturalWidth=384;src=''}
  const {snapshotFace}=await vite.ssrLoadModule('/src/page-curl.ts')
  const box={left:20,top:40,width:300,height:500}
  const rect=(x,y,w,h)=>({left:box.left+box.width-y-h,top:box.top+x,width:h,height:w})
  const make=(r,attrs={})=>({getBoundingClientRect:()=>r,getClientRects:()=>[r],hidden:false,...attrs})
  const scene=make(rect(0,0,500,300)),qr=make(rect(354,44,72,72))
  const caption=make(rect(350,118,80,12),{id:'qr-caption',textContent:'QR'})
  const tile=make(rect(350,40,80,90),{querySelector:()=>caption})
  const divider=make(rect(20,80,34,2),{classList:{contains:x=>x==='foil-divider'}})
  const face=make(box,{querySelector:s=>({'canvas.real-scene':scene,'#qr-code':qr,'#qr-link':tile})[s]||null,querySelectorAll:()=>[divider]})
  const canvases=[]
  globalThis.document={documentElement:{dataset:{cardOrientation:'rotated',customMaterial:'true'}},createElement:()=>{
   const calls={draw:[],fill:[],stroke:[]}
   const ctx={scale(){},createLinearGradient(){return {addColorStop(){}}},fillRect(...args){calls.fill.push(args)},drawImage(...args){calls.draw.push(args)},save(){},restore(){},strokeRect(...args){calls.stroke.push(args)},fillText(){}}
   const c={getContext:()=>ctx,calls};canvases.push(c);return c
  }}
  globalThis.getComputedStyle=()=>({backgroundColor:'#ddd',fontWeight:'500',fontSize:'12px',fontFamily:'sans-serif',color:'#222',lineHeight:'12px'})
  const source={width:500,height:300}
  const result=snapshotFace(face,source)
  assert.deepEqual([result.width,result.height],[1000,600])
  assert.deepEqual(result.calls.fill[0],[0,0,500,300])
  assert.deepEqual(result.calls.fill[1],[20,80,34,2])
  assert.deepEqual(result.calls.draw[0].slice(1),[0,0,500,300])
  assert.equal(result.calls.fill.length,2)
  assert.equal(result.calls.stroke.length,0)
  assert.deepEqual(result.calls.draw[1].slice(1),[354,44,72,72])
 }finally{
  if(savedDocument===undefined)delete globalThis.document;else globalThis.document=savedDocument
  if(savedStyle===undefined)delete globalThis.getComputedStyle;else globalThis.getComputedStyle=savedStyle
  if(savedImage===undefined)delete globalThis.Image;else globalThis.Image=savedImage
  await vite.close()
 }
})
