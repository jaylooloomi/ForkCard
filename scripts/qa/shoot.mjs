// Usage: node scripts/qa/shoot.mjs out.png '<cells json | axis:id,id… | axis:all[:from-to]>' [--w 480] [--cols 4] [--crop x0,y0,x1,y1]
//        [--face front|back|both] [--times 1,3] [--m id] [--t id] [--e id] [--gpu] [--metrics] [--bench] [--url http://127.0.0.1:5173]
// Renders on the CPU (SwiftShader) unless --gpu, so many reviews may run at once.
import {spawn} from 'node:child_process';import {writeFileSync,mkdtempSync,rmSync} from 'node:fs';import {join} from 'node:path';import {tmpdir} from 'node:os'
import {catalog} from '../../src/assets/catalog.ts'
const [out,spec,...rest]=process.argv.slice(2),opt=(n,d)=>{const i=rest.indexOf('--'+n);return i<0?d:rest[i+1]},gpu=rest.includes('--gpu')
const base={m:opt('m'),t:opt('t'),e:opt('e')},faces=opt('face','front')==='both'?['front','back']:[opt('face','front')],times=opt('times','2').split(',').map(Number)
let cells
if(spec.startsWith('['))cells=JSON.parse(spec)
else{const [axis,list,range]=spec.split(':'),key={materials:'m',themes:'t',effects:'e'}[axis];let ids=list==='all'?catalog[axis].map(x=>x.id):list.split(',')
 if(range){const [a,b]=range.split('-').map(Number);ids=ids.slice(a-1,b)}
 cells=ids.flatMap(id=>faces.flatMap(face=>times.map(time=>({...base,[key]:id,face,time,...(rest.includes('--bare')?{bare:true}:{}),label:id+' '+face+' '+time+'s'}))))}
const w=+opt('w',480),cols=+opt('cols',4),host=opt('url','http://127.0.0.1:5173'),ratio=+opt('ratio',.6),h=Math.round(w*ratio)
const url=`${host}/scripts/qa/review.html?`+new URLSearchParams({cells:JSON.stringify(cells),w,cols,crop:opt('crop','0,0,1,1'),...(ratio===.6?{}:{ratio}),...(rest.includes('--tight')?{tight:'1'}:{}),...(rest.includes('--metrics')?{metrics:'1'}:{}),...(rest.includes('--bench')?{bench:'1'}:{}),...(opt('ss','1')==='1'?{}:{ss:opt('ss','1')})})
const chrome=process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',prof=mkdtempSync(join(tmpdir(),'fcqa-')),sleep=m=>new Promise(r=>setTimeout(r,m))
const ch=spawn(chrome,['--headless=new','--remote-debugging-port=0',`--user-data-dir=${prof}`,'--no-first-run','--hide-scrollbars',...(gpu?[]:['--use-angle=swiftshader','--enable-unsafe-swiftshader']),'about:blank'],{stdio:['ignore','ignore','pipe']})
const kill=()=>{try{ch.kill()}catch{}};let code=0
try{
 const port=await new Promise((res,rej)=>{let b='';ch.stderr.on('data',d=>{b+=d;const m=b.match(/ws:\/\/127\.0\.0\.1:(\d+)/);if(m)res(m[1])});ch.on('exit',()=>rej(Error('chrome exited')));setTimeout(()=>rej(Error('chrome start timeout')),30000)})
 const t=await(await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json(),ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r)
 let n=0;const wait=new Map(),errs=[]
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)return wait.get(m.id)(m);if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)}
 const c=(method,params={})=>new Promise(r=>{wait.set(++n,r);ws.send(JSON.stringify({id:n,method,params}))}),ev=async x=>(await c('Runtime.evaluate',{expression:x,returnByValue:true})).result?.result?.value
 await c('Runtime.enable');await c('Page.enable');await c('Emulation.setDeviceMetricsOverride',{width:cols*(w+6),height:Math.ceil(cells.length/cols)*(h+24),deviceScaleFactor:1,mobile:false})
 const t0=Date.now();await c('Page.navigate',{url});while(!(await ev('window.done'))&&!errs.length&&Date.now()-t0<+opt('timeout',240)*1000)await sleep(200)
 const png=await ev(`document.getElementById('sheet')?.toDataURL('image/${out.endsWith('.webp')?'webp':'png'}',.88)`)
 if(png)writeFileSync(out,Buffer.from(png.split(',')[1],'base64'))
 const report=await ev('window.report')||[]
 for(const r of report)console.log(`${r.label}  draws=${r.calls} tris=${r.triangles} create=${r.createMs}ms contrast=${r.contrast} blown=${r.blown}%${r.motion===undefined?'':' motion='+r.motion}${r.visible===undefined?'':' visible='+r.visible}${r.noise===undefined?'':' clutter='+r.noise}${r.fps?' fps='+r.fps:''}${r.errors.length?'  ERROR '+r.errors.join(' | '):''}`)
 if(errs.length||report.length<cells.length||report.some(r=>r.errors.length))code=1
 for(const e of errs)console.log('PAGE ERROR',e);console.log(`${report.length}/${cells.length} cells in ${((Date.now()-t0)/1000).toFixed(1)}s -> ${out}`)
}catch(e){console.log(String(e));code=1}finally{kill();await sleep(400);try{rmSync(prof,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}}
process.exit(code)
