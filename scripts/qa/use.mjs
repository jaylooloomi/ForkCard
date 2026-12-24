// Usage: node scripts/qa/use.mjs [name…] [--url http://127.0.0.1:5173/] [--cpu]   (start scripts/qa/serve.mjs first)
// Uses the page with a real mouse, finger and keyboard and says what does not happen. Run it before a release:
// npm test cannot see any of this. The paper card is enough for most of it, so only "links" and "strength" draw in 3D;
// with --cpu they do so without the graphics card.
import {spawn} from 'node:child_process';import {mkdtempSync,rmSync} from 'node:fs';import {join} from 'node:path';import {tmpdir} from 'node:os'
const args=process.argv.slice(2),cpu=args.indexOf('--cpu'),drawing=cpu<0?[]:(args.splice(cpu,1),['--use-angle=swiftshader','--enable-unsafe-swiftshader']),at=args.indexOf('--url'),base=at<0?'http://127.0.0.1:5173/':args.splice(at,2)[1],sleep=ms=>new Promise(r=>setTimeout(r,ms))
const vk={Tab:9,Enter:13,Escape:27,ArrowLeft:37,ArrowUp:38,ArrowRight:39,ArrowDown:40}
async function open({url='',phone=false,gpu=false,block=[],ready=true}={}){
 const prof=mkdtempSync(join(tmpdir(),'fcuse-')),ch=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=0',`--user-data-dir=${prof}`,'--no-first-run',...(gpu?drawing:['--disable-gpu','--disable-3d-apis']),'about:blank'],{stdio:['ignore','ignore','pipe']})
 const port=await new Promise(r=>{let b='';ch.stderr.on('data',d=>{b+=d;const m=b.match(/127\.0\.0\.1:(\d+)/);if(m)r(m[1])})})
 const t=await(await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json(),ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r)
 let n=0;const wait=new Map(),errors=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)wait.get(m.id)(m);else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description?.split('\n')[0])}
 const c=(method,params={})=>new Promise(r=>{wait.set(++n,r);ws.send(JSON.stringify({id:n,method,params}))}),ev=async expression=>(await c('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})).result?.result?.value
 const until=async(x,limit=60000)=>{const t0=Date.now();while(!await ev(x)){if(Date.now()-t0>limit)throw Error('waited in vain for '+x);await sleep(100)}}
 for(const domain of ['Page','Runtime','Network'])await c(domain+'.enable')
 await c('Emulation.setDeviceMetricsOverride',phone?{width:390,height:844,deviceScaleFactor:2,mobile:true}:{width:1280,height:800,deviceScaleFactor:1,mobile:false});if(phone)await c('Emulation.setTouchEmulationEnabled',{enabled:true})
 if(block.length)await c('Network.setBlockedURLs',{urls:block})
 const booted=async()=>{await until(`document.documentElement.dataset.boot==='ready'`);await sleep(700)}
 await c('Page.navigate',{url:base+url});if(ready)await booted()
 const mouse=(type,x,y)=>c('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1}),centre=`(()=>{const r=document.querySelector('#card').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`
 return {ev,until,errors,unblock:()=>c('Network.setBlockedURLs',{urls:[]}),press:async selector=>{await ev(`document.querySelector('${selector}').click()`);await sleep(700)},focus:selector=>ev(`document.querySelector('${selector}').focus()`),write:async(field,text)=>{await ev(`(()=>{const at=document.querySelector('#write-${field}');at.focus();at.select()})()`);if(text)await c('Input.insertText',{text});else await c('Input.dispatchKeyEvent',{type:'keyDown',key:'Delete',code:'Delete',windowsVirtualKeyCode:46});await sleep(500)},
  mouse,
  key:async key=>{for(const type of ['keyDown','keyUp'])await c('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:vk[key]});await sleep(500)},
  tapCard:async()=>{const [x,y]=await ev(centre);if(phone){await c('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await c('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}else{await mouse('mousePressed',x,y);await mouse('mouseReleased',x,y)}await sleep(1100)},
  resize:(width,height)=>c('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false}),
  reload:async()=>{await c('Page.reload');await sleep(500);await booted()},
  close:async()=>{ch.kill();await sleep(300);try{rmSync(prof,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}}}
}
let failed=0;const check=(what,ok,note)=>{if(!ok)failed++;console.log((ok?'ok    ':'FAIL  ')+what+(ok||note===undefined?'':'  '+JSON.stringify(note)))}
const view=`document.documentElement.dataset.view`,face=`document.querySelector('#card').dataset.face`,active=`document.activeElement.id||document.activeElement.tagName`
const checks={
 async escape(p){
  for(const [from,go] of [['the panel',async()=>{}],['the card',()=>p.tapCard()],['Reset',()=>p.focus('#appearance-reset')],['Done',()=>p.focus('#appearance-close')],['the languages button',()=>p.focus('#locale-toggle')]]){
   await p.press('#appearance-toggle');await go();await p.key('Escape');check('Escape leaves the tools from '+from,await p.ev(view)==='viewer'&&await p.ev(active)==='appearance-toggle',[await p.ev(view),await p.ev(active)])
  }
  await p.press('#locale-toggle');await p.key('Escape');check('Escape leaves the languages',await p.ev(view)==='viewer'&&await p.ev(active)==='locale-toggle')
 },
 async languages(p){
  await p.press('#locale-toggle');await p.tapCard();check('a tap on the card puts the languages away and does not turn it',await p.ev(view)==='viewer'&&await p.ev(face)==='0',[await p.ev(view),await p.ev(face)])
  await p.tapCard();check('the next tap turns it',await p.ev(face)==='1')
 },
 async turning(p){
  // The first opening builds the film; after that every frame of the turn should be there.
  await p.press('#appearance-toggle');await p.press('#appearance-close')
  for(const [button,where] of [['#appearance-toggle','customise'],['#locale-toggle','language']]){
   // Without a graphics card a busy computer can drop most frames of one turn, so a miss gets two more tries.
   let angles,ok;for(let n=0;n<3&&!ok;n++){
    if(n){await p.key('Escape');await sleep(400)}
    angles=await p.ev(`new Promise(done=>{const seen=[],turn=document.querySelector('#turn');turn.click();setTimeout(()=>document.querySelector('${button}').click(),120);const t0=performance.now();(function look(){if(document.documentElement.dataset.view==='${where}')seen.push(Math.round(+/rotateY\\((-?[\\d.]+)/.exec(document.querySelector('#card-body').style.transform)[1]));if(performance.now()-t0<1300)requestAnimationFrame(look);else done(seen)})()})`)
    ok=new Set(angles.filter(a=>a>15&&a<165)).size>=2&&!await p.ev(`'turning' in document.querySelector('#card').dataset`)
   }
   check(`a turn runs on while the card moves to its ${where} place`,ok,angles.join(' '))
   await p.key('Escape')
  }
  const from=await p.ev(face),press=n=>p.ev(`(async()=>{for(let i=0;i<${n};i++){document.querySelector('#turn').click();await new Promise(r=>setTimeout(r,60))}})()`)
  await press(3);await sleep(900);check('three quick presses turn it once',await p.ev(face)!==from);await press(2);await sleep(900);check('two leave it as it was',await p.ev(face)!==from)
  const before=await p.ev(face);await p.ev(`document.querySelector('#turn').click()`);await sleep(120);await p.resize(1280,740);await sleep(900);check('a turn survives a change of the window',await p.ev(face)!==before)
 },
 async focus(p){
  await p.key('ArrowRight');await sleep(700);await p.focus('#qr-link');await p.key('ArrowLeft');await sleep(700)
  check('the focus does not vanish with the side that turns away',await p.ev(active)==='turn',await p.ev(active))
  await p.press('#motion');await p.reload();check('movement that was stopped stays stopped',await p.ev(`document.documentElement.dataset.motion`)==='off');await p.press('#motion');await p.reload();check('and starts again when asked',await p.ev(`document.documentElement.dataset.motion`)==='on')
 },
 links:{url:'?preview=1&material=paper-studio&theme=ai-robots&effect=none&l=ja&finish=ink',gpu:true,async run(p){
  const state=()=>p.ev(`[document.documentElement.lang,document.documentElement.dataset.theme,location.search]`)
  await p.press('#locale-toggle');await p.press('[data-locale=de]');await p.reload();let now=await state();check('a language chosen on a preview link survives a reload',now[0]==='de',now)
  await p.press('#appearance-toggle');await p.press('#frame-themes-ocean');await p.until(`document.documentElement.dataset.theme==='ocean'`);await sleep(400);await p.reload();now=await state()
  check('a look chosen on a preview link is kept together with the language',now.join()==='de,ocean,',now)
 }},
 async editor(p){
  const said=selector=>p.ev(`document.querySelector('${selector}').textContent`),speak=async lang=>{await p.press(`.tongues [data-locale=${lang}]`);await p.until(`document.documentElement.lang==='${lang}'`)}
  await p.press('#locale-toggle');await p.press('.locale-menu [data-locale=zh-TW]');await p.press('#write-toggle');const before=await said('#name')
  await p.write('name','陳柏翰');await p.write('company','方寸精密');check('the card shows what is written',await said('#name')==='陳柏翰'&&await said('#company')==='方寸精密',[before,await said('#name'),await said('#company')])
  await speak('en');await p.write('company','Fangcun Precision');await speak('zh-TW');check('each language keeps its own words',await said('#company')==='方寸精密',await said('#company'))
  await p.press('#write-back');check('the sheet and the card turn together',await p.ev(face)==='1');await p.write('qrUrl','http://example.com');await p.focus('#write-back')
  check('an address without https is refused and the QR code stays',await p.ev(`document.querySelector('#write-qrUrl').getAttribute('aria-invalid')`)==='true'&&!(await p.ev(`document.querySelector('#qr-link').href`)).includes('example.com'))
  await p.write('qrUrl','https://example.com/me');check('a good one is taken',await p.ev(`document.querySelector('#qr-link').href`)==='https://example.com/me',await p.ev(`document.querySelector('#qr-link').href`))
  await p.key('Escape');check('Escape leaves the sheet',await p.ev(view)==='viewer'&&await p.ev(active)==='write-toggle',[await p.ev(view),await p.ev(active)])
  await p.reload();check('it is still there after a reload',await said('#name')==='陳柏翰'&&await said('#company')==='方寸精密',await said('#name'))
  await p.press('#write-toggle');await p.press('#write-reset');check('Reset brings the first card back',await said('#name')===before,await said('#name'));await p.press('#write-reset');check('and can be taken back',await said('#name')==='陳柏翰',await said('#name'))
  await p.tapCard();check('a tap on a line opens its field and does not turn the card',(await p.ev(active)).startsWith('write-')&&await p.ev(face)==='0',[await p.ev(active),await p.ev(face)])
 },
 strength:{url:'?preview=1&material=paper-studio&theme=ai-robots&effect=snow&l=en&strength=62',gpu:true,async run(p){
  const slider='#effect-strength',now=()=>p.ev(`document.querySelector('${slider}').value`)
  await p.press('#appearance-toggle');await p.press('#slot-effects');check('the slider shows the exact preview value',await now()==='62',await now());await p.focus(slider);for(let i=0;i<8;i++)await p.key('ArrowRight');check('the arrow keys move the slider',await now()==='70',await now())
  check('the QR code and the save link carry it',(await p.ev(`document.querySelector('#save-link').href`)).includes('s=70'),await p.ev(`document.querySelector('#save-link').href`))
  await p.reload();check('it is kept after a reload',await now()==='70',await now());await p.press('#appearance-toggle');await p.press('#appearance-reset');await sleep(1500);check('Reset brings it back',await now()==='100',await now())
 }},
 showroom:{url:'?view=showcase&t=42&l=zh-TW',ready:false,async run(p){
  const still=`!!document.querySelector('.picture.done[aria-busy=false]')`,picture=()=>p.ev(`document.querySelector('.picture img').src`);await p.until(still)
  const archive=`document.querySelector('.page-acts a[download][href]')`
  await p.until(archive+`?.download.endsWith('zh-TW.zip')`)
  const [x,y]=await p.ev(`(()=>{const b=document.querySelector('.look-strip').getBoundingClientRect();return [b.left+b.width*.6,b.top+30]})()`)
  const offset=()=>p.ev("document.querySelector('.look-strip').scrollLeft")
  const before=await offset(),original=await picture()
  const drag=async dx=>{
   await p.mouse('mousePressed',x,y)
   for(let i=1;i<=8;i++)await p.mouse('mouseMoved',x+dx*i/8,y)
   await p.mouse('mouseReleased',x+dx,y);await sleep(250)
  }
  await drag(-120);const left=await offset()
  await drag(120);const right=await offset()
  check('dragging the strip in either direction keeps the selected card',left>before+90&&right<left-90&&await picture()===original,[before,left,right])
  const first=await picture();await p.press('.tongues [data-locale=ja]');await p.until(`document.documentElement.lang==='ja'&&${still}`);await p.until(`document.querySelector('.picture img').src!==${JSON.stringify(first)}`)
  check('another language prints the photographed card again',true);check('the address says which',(await p.ev('location.search')).includes('l=ja'),await p.ev('location.search'))
  const second=await picture();await p.press('#looks-all');await p.press('.look:nth-child(6)');await p.until(`document.querySelector('.picture img').src!==${JSON.stringify(second)}`);await p.until(still)
  check('another look is photographed in the same language',await p.ev('document.documentElement.lang')==='ja'&&!(await p.ev('location.search')).includes('t=42'),await p.ev('location.search'))
  await p.until(archive+`?.download.endsWith('ja.zip')`)
 }},
 async lost(){
  for(const [url,block] of [['?view=download&l=fr',['*src/download*','*/download-*']],['?view=showcase&l=fr',['*src/showcase.ts*','*/showcase-*']]]){
   const p=await open({url,block,ready:false});await p.until(`document.querySelector('.page-acts .btn')`,20000);const said=await p.ev(`[document.documentElement.lang,document.querySelector('.page-status').textContent]`)
   await p.unblock();await p.press('.page-acts .btn');await p.until(`document.querySelector('.picture.done')`);check(`${url}: says that its script did not come, and loading again helps`,said[0]==='fr'&&said[1].length>10,said);await p.close()
  }
 }
}
for(const [name,each] of Object.entries(checks)){
 if(args.length&&!args.includes(name))continue
 for(const phone of name==='languages'?[false,true]:[false]){
  console.log('- '+name+(phone?', by finger':''));let p
  try{if(name==='lost'){await each();continue}p=await open({phone,...(each.run?each:{})});await (each.run??each)(p);check('no script errors',!p.errors.length,p.errors)}catch(error){check(name,false,error.message)}finally{await p?.close()}
 }
}
console.log(failed?failed+' failed':'all well');process.exit(failed?1:0)
