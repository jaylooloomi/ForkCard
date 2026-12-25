// Takes the pictures of the running site for the READMEs: docs/site-*.webp, 1440 × 900.
// Usage: node scripts/qa/shots.mjs [card|agent|customize|edit|photograph|save …] [--cpu] [--url http://127.0.0.1:5173/]
// (start scripts/qa/serve.mjs first; run it again after a change that can be seen on them)
import {spawn} from 'node:child_process';import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';import {join} from 'node:path';import {tmpdir} from 'node:os'
const args=process.argv.slice(2),at=args.indexOf('--url'),base=at<0?'http://127.0.0.1:5173/':args.splice(at,2)[1],cpu=args.includes('--cpu'),wanted=args.filter(x=>x!=='--cpu'),sleep=ms=>new Promise(r=>setTimeout(r,ms))
const card="document.documentElement.dataset.boot==='ready'",picture="!!document.querySelector('.picture.done[aria-busy=false]')"
/** Where to go, what to wait for, what to press; the last wait lets the scene move on to a good moment. */
const shots={
 card:{url:'?preview=1&material=light-guide&theme=kinetic-sculpture&effect=breathing-glow&finish=emboss&strength=70&l=zh-TW',ready:card,rest:3000},
 agent:{url:'?preview=1&material=light-guide&theme=kinetic-sculpture&effect=breathing-glow&finish=emboss&strength=70&l=zh-TW#agent',ready:"!!document.querySelector('#copy-prompt')",rest:800},
 customize:{url:'?preview=1&material=graphite&theme=flagship-chip&effect=signal-waves&strength=60&finish=silver-foil&l=en',ready:card,press:['#appearance-toggle','#slot-effects'],rest:4000},
 edit:{url:'?preview=1&material=smooth-white&theme=semiconductor-fab&effect=fine-grid&strength=60&l=zh-TW',ready:card,press:['#write-toggle'],focus:'#write-title',rest:3500},
 photograph:{url:'?view=showcase&m=54&t=51&e=51&s=80&f=3&l=zh-TW',ready:picture,press:['.scene:nth-child(3)'],again:picture+" && !!document.querySelector('.page-acts a[download][href]')",rest:1500},
 save:{url:'?view=download&m=58&t=53&e=59&s=70&f=3&l=en',ready:picture,rest:1500}
}
const profile=mkdtempSync(join(tmpdir(),'fcshot-')),chrome=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=0',`--user-data-dir=${profile}`,'--no-first-run','--hide-scrollbars',...(cpu?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]),'about:blank'],{stdio:['ignore','ignore','pipe']})
try{
 const port=await new Promise(r=>{let b='';chrome.stderr.on('data',d=>{b+=d;const m=b.match(/127\.0\.0\.1:(\d+)/);if(m)r(m[1])})})
 const tab=await(await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json(),ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r)
 let n=0;const wait=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)wait.get(m.id)(m)}
 const send=(method,params={})=>new Promise(r=>{wait.set(++n,r);ws.send(JSON.stringify({id:n,method,params}))}),ev=async expression=>(await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})).result?.result?.value
 const until=async(x,limit=240000)=>{const t0=Date.now();while(!await ev(x)){if(Date.now()-t0>limit)throw Error('waited in vain for '+x);await sleep(150)}}
 await send('Page.enable');await send('Runtime.enable');await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false})
 for(const [name,shot] of Object.entries(shots)){
  if(wanted.length&&!wanted.includes(name))continue
  await send('Page.navigate',{url:base+shot.url});await sleep(800);await until(shot.ready);await sleep(1500)
  for(const each of shot.press??[]){await ev(`document.querySelector('${each}').click()`);await sleep(1500)}
  if(shot.again)await until(shot.again)
  // Document the public guide URL even when capturing on a local preview server.
  if(name==='agent')await ev("const p=document.querySelector('#agent-text');p.textContent=p.textContent.replace(new URL('agent.md',location.href).href,'https://jaylooloomi.github.io/fork-card/agent.md')")
  if(shot.focus)await ev(`document.querySelector('${shot.focus}').focus({preventScroll:true})`)
  await ev('document.fonts.ready.then(()=>true)');await sleep(shot.rest*(cpu?3:1))
  const {result}=await send('Page.captureScreenshot',{format:'webp',quality:88}),data=Buffer.from(result.data,'base64')
  writeFileSync(new URL(`../../docs/site-${name}.webp`,import.meta.url),data);console.log(`docs/site-${name}.webp ${Math.round(data.length/1024)} KB`)
 }
}catch(error){console.error(error.message);process.exitCode=1}finally{chrome.kill();await sleep(400);try{rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}}
