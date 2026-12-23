// Development-only contact sheet. It draws through the shipping scene host, so
// what is reviewed here is exactly what the card shows. Never part of the build.
import * as THREE from 'three'
import {loadAssets} from '../../src/assets/loader'
import {createPaperScene} from '../../src/scene'
type Cell={m?:string,t?:string,e?:string,face?:'front'|'back',time?:number,label?:string,/** no theme window */bare?:boolean,/** x0,y0,x1,y1 overriding the sheet crop */crop?:number[],/** a flat colour instead of a material, for effect thumbnails */plain?:string,/** only the ink, on nothing: `plain` still says which stock it was mixed for */ink?:boolean,/** the whole scene, not dissolved into the stock */whole?:boolean}
const q=new URLSearchParams(location.search)
const cells=JSON.parse(q.get('cells')||'[]') as Cell[],w=Number(q.get('w')||480),tight=q.has('tight'),h=Math.round(w*Number(q.get('ratio')||.6)),cols=Number(q.get('cols')||4)
const sheetCrop=(q.get('crop')||'0,0,1,1').split(',').map(Number),oversample=Number(q.get('ss')||1)
const state=window as unknown as {done:boolean,report:unknown[]};state.report=[]
const sheet=document.getElementById('sheet') as HTMLCanvasElement,bar=tight?0:18,gap=tight?0:6
sheet.width=cols*(w+gap);sheet.height=Math.ceil(cells.length/cols)*(h+bar+gap)
const g=sheet.getContext('2d')!;g.fillStyle='#77736d';g.fillRect(0,0,sheet.width,sheet.height);g.font='12px sans-serif';g.imageSmoothingQuality='high'
const errors:string[]=[];const err=console.error,warn=console.warn
const known=/THREE.Clock|PCFSoftShadowMap/
const note=(a:unknown[])=>{const s=a.join(' ').slice(0,900);if(!known.test(s))errors.push(s)}
console.error=(...a)=>{note(a);err(...a)};console.warn=(...a)=>{note(a);warn(...a)}
type RGB=[number,number,number]
const linear=(v:number)=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4},lum=(r:number,g:number,b:number)=>.2126*linear(r)+.7152*linear(g)+.0722*linear(b)
/** 5th-percentile WCAG contrast of the ink over the text block, plus share of blown-out pixels on the card. */
function measure(snap:HTMLCanvasElement,ink:string,face:string){
 const W=250,H=150,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d')!;x.drawImage(snap,0,0,W,H);const d=x.getImageData(0,0,W,H).data,n=parseInt(ink.slice(1),16),rgb:RGB=[n>>16&255,n>>8&255,n&255],L=lum(...rgb),ratios:number[]=[];let blown=0,black=0
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=(j*W+i)*4,r=d[k]!,g=d[k+1]!,b=d[k+2]!;if(r>250&&g>250&&b>250)blown++;if(r<4&&g<4&&b<4)black++;if(i>W*.085&&i<W*.62&&j>H*.1&&j<H*(face==='back'?.55:.72)){const l=lum(r,g,b);ratios.push((Math.max(l,L)+.05)/(Math.min(l,L)+.05))}}
 ratios.sort((a,b)=>a-b);return{contrast:Number(ratios[Math.floor(ratios.length*.05)]!.toFixed(2)),blown:Number((blown/W/H*100).toFixed(1)),black:Number((black/W/H*100).toFixed(1)),pixels:d}
}
/** Texture clutter behind the text: detail at letter scale (1-14 px on a 760 px card) as a percentage of the ink/stock lightness gap. */
function clutter(snap:HTMLCanvasElement,ink:string,face:string){
 const W=760,H=456,at=(blur:number)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true})!;x.filter=`blur(${blur}px)`;x.drawImage(snap,0,0,W,H);return x.getImageData(0,0,W,H).data}
 const L=(y:number)=>y>.008856?116*Math.cbrt(y)-16:903.3*y,fine=at(1),broad=at(14),n=parseInt(ink.slice(1),16),li=L(lum(n>>16&255,n>>8&255,n&255));let sum=0,sq=0,mean=0,count=0
 for(let j=Math.round(H*.1);j<H*(face==='back'?.55:.72);j+=2)for(let i=Math.round(W*.09);i<W*.62;i+=2){const k=(j*W+i)*4,b=L(lum(broad[k]!,broad[k+1]!,broad[k+2]!)),d=L(lum(fine[k]!,fine[k+1]!,fine[k+2]!))-b;sum+=d;sq+=d*d;mean+=b;count++}
 return Number((Math.sqrt(sq/count-(sum/count)**2)/Math.max(1,Math.abs(li-mean/count))*100).toFixed(1))
}
async function run(){
 for(const [i,c] of cells.entries()){
  errors.length=0;const x=i%cols*(w+gap),y=Math.floor(i/cols)*(h+bar+gap),label=c.label||[c.m,c.t,c.e,c.face,c.time].filter(v=>v!==undefined).join(' · ')
  const crop=c.crop||sheetCrop,span=w*oversample/(crop[2]!-crop[0]!),canvas=document.createElement('canvas');canvas.style.cssText=`position:fixed;left:-9999px;width:${span}px;height:${span*.6}px`;document.body.append(canvas)
  let calls=0,triangles=0,ms=0,fps:number|undefined,contrast=0,blown=0,black=0,motion:number|undefined,visible:number|undefined,noise:number|undefined
  try{
   const assets=await loadAssets({material:c.m||'paper-studio',theme:c.t||'ai-robots',effect:c.e||'none'})
   if(c.bare)assets.theme=undefined
   if(c.whole&&assets.theme){const theme=assets.theme;assets.theme={...theme,create:ctx=>{const art=theme.create(ctx);((art.group.getObjectByName('world-ink') as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uWhole!.value=1;return art}}}
   const plain=c.plain;if(plain)assets.material={kind:'material',id:'paper-studio',title:'Plain',create:()=>({surface:c.ink?new THREE.MeshBasicMaterial({colorWrite:false}):new THREE.MeshPhysicalMaterial({color:plain,roughness:.8,envMapIntensity:.35}),ink:'#ffffff',accent:'#ffffff',background:plain})}
   const t0=performance.now(),scene=createPaperScene(canvas,c.face||'front',assets);ms=performance.now()-t0
   const info=scene.renderAt(c.time??2);calls=info.calls;triangles=info.triangles
   const snap=scene.capture(),stats=measure(snap,scene.palette?.ink??'#34281f',c.face||'front');contrast=stats.contrast;blown=stats.blown;black=stats.black
   if(q.has('metrics')){noise=clutter(snap,scene.palette?.ink??'#34281f',c.face||'front');const base=scene.renderAt.bind(scene);base((c.time??2)+.7);const later=measure(scene.capture(),'#000000','front').pixels;motion=0;for(let k=0;k<later.length;k++)motion+=Math.abs(later[k]!-stats.pixels[k]!);motion=Number((motion/later.length/.75).toFixed(2))
    if(c.e&&c.e!=='none'){const bare=document.createElement('canvas');bare.style.cssText=canvas.style.cssText;document.body.append(bare);const s2=createPaperScene(bare,c.face||'front',{...assets,effect:undefined});s2.renderAt(c.time??2);const p=measure(s2.capture(),'#000000','front').pixels;let sum=0;for(let k=0;k<p.length;k++)sum+=Math.abs(p[k]!-stats.pixels[k]!);visible=Number((sum/p.length/.75).toFixed(2));s2.dispose();bare.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();bare.remove()}}
   if(c.ink)g.clearRect(x,y,w,h)
   g.drawImage(snap,crop[0]!*canvas.width,crop[1]!*canvas.height,(crop[2]!-crop[0]!)*canvas.width,(crop[3]!-crop[1]!)*canvas.height,x,y,w,h)
   if(q.has('bench')){const gl=canvas.getContext('webgl2')!,px=new Uint8Array(4);const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);sync();const b0=performance.now();for(let n=0;n<40;n++){scene.renderAt(2+n/60);sync()}fps=Math.round(40000/(performance.now()-b0))}
   scene.dispose();(canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context'))?.loseContext()
  }catch(e){errors.push(String(e))}
  canvas.remove();if(!tight){g.fillStyle=errors.length?'#ff5a4a':'#fff';g.fillText(label,x+4,y+h+13)}
  state.report.push({label,calls,triangles,createMs:Math.round(ms),fps,contrast,blown,black,motion,visible,noise,errors:[...errors]})
 }
 state.done=true
}
void run()
