// Usage: node scripts/qa/steady.mjs [WIDTHxHEIGHT…] [--url http://127.0.0.1:5173/] [--only front,back,…] [--all]
//        [--look "material=walnut&theme=coffee&effect=none"] [--jobs 3]
// (start scripts/qa/serve.mjs first)
// Changing the language may change words and nothing else. This switches every view of the page through all eight
// languages, in one window and without a reload, and says which boxes moved or changed their size, which lines of the
// card do not begin at the same place, and which words do not fit the room they have. With --look the card wears
// another look, whose names are longer or shorter; the save and showcase pages name none and are left out.
import {spawn} from 'node:child_process';import {mkdtempSync,rmSync} from 'node:fs';import {join} from 'node:path';import {tmpdir} from 'node:os'
const args=process.argv.slice(2),take=flag=>{const at=args.indexOf(flag);return at<0?undefined:args.splice(at,2)[1]}
const jobs=Number(take('--jobs')||3),base=take('--url')||'http://127.0.0.1:5173/',only=take('--only')?.split(','),dress=take('--look')||'',all=args.includes('--all')
const windows=args.filter(x=>/^\d+x\d+$/.test(x)).map(x=>x.split('x').map(Number))
if(!windows.length)windows.push([1440,900],[2560,1440],[1024,768],[1180,560],[768,1024],[844,390],[568,320],[390,844],[360,640],[320,568])
const locales=['zh-TW','en','ja','ko','de','fr','es','pt'],sleep=ms=>new Promise(r=>setTimeout(r,ms)),near=1

/** Runs in the page. A box is every element that is not part of a line of text; `starts` are where lines of the card begin. */
function look(){
 // Compact actions follow their translation. Check their right anchor, height and gaps instead of fixed widths.
 const boxes={},starts={},tight=[],round=n=>Math.round(n*10)/10
 const shown=el=>el.checkVisibility({opacityProperty:true,visibilityProperty:true})
 const packed=new Set()
 function checkRow(name,selector){
  const row=[...document.querySelectorAll(selector)].filter(shown)
  if(!row.length)return
  const rects=row.map(el=>el.getBoundingClientRect())
  boxes[name]=[rects.at(-1).right,rects[0].top,0,rects[0].height].map(round)
  row.forEach((el,i)=>{
   packed.add(el)
   const r=rects[i]
   if(r.width<44||r.height<44||r.right>innerWidth+1) tight.push(el.id+' target does not fit')
   if(el.matches('.bar-back')&&el.querySelector('.icon-back')?.getBoundingClientRect().width!==20)
    tight.push('Back to card needs a visible 20px arrow')
   const ink=[...el.querySelectorAll(':scope > svg,:scope > .words > .on')].filter(shown).map(child=>child.getBoundingClientRect())
   if(ink.length){
    const left=Math.min(...ink.map(b=>b.left)),right=Math.max(...ink.map(b=>b.right))
    const style=getComputedStyle(el),end=el.matches('.end')&&el.querySelector('.words')?.offsetWidth
    const delta=end?r.right-right-parseFloat(style.paddingRight):(left+right-r.left-r.right)/2
    if(left<r.left-1||Math.abs(delta)>1.5||style.getPropertyValue('--box').trim()!=='1')
     tight.push((el.id||el.className)+' is not aligned in its highlight')
   }
   if(i){
    const gap=r.left-rects[i-1].right
    if(gap<0||gap>8) tight.push(el.id+' gap '+round(gap))
   }
  })
 }
 checkRow('header actions','.card-actions>.btn')
 if(matchMedia('(min-width:1081px) and (min-height:521px) and (min-aspect-ratio:1001/1000)').matches)
  checkRow('card actions','#match-toggle,#write-toggle,#save-link,#showcase-link')
 const step=el=>{
  if(el.id)return '#'+el.id
  // Of eight translations lying on one another only one is seen; it stands for all of them.
  const like=[...el.parentElement.children].filter(x=>x.tagName===el.tagName)
  if(el.lang&&like.length>1&&like.every(x=>x.lang)&&like.filter(shown).length===1)return 'translation'
  const name=el.classList[0]?'.'+el.classList[0]:el.tagName.toLowerCase(),same=[...el.parentElement.children].filter(x=>(x.classList[0]?'.'+x.classList[0]:x.tagName.toLowerCase())===name)
  return name+(same.length>1?`(${same.indexOf(el)+1})`:'')
 }
 const walk=(el,path)=>{
  const style=getComputedStyle(el);if(style.display==='none')return
  const r=el.getBoundingClientRect(),line=style.display==='inline'||style.display==='contents',tiny=r.width<=1.5&&r.height<=1.5
  // A clipped one-pixel accessibility label has no visible text to measure.
  if(tiny&&style.clipPath==='inset(50%)')return
  if(shown(el)&&!line&&!tiny&&!packed.has(el.closest('.btn'))&&!el.matches('.card-actions')&&!el.closest('[data-follows]')&&!el.closest('.btn>.words>*'))boxes[path]=[r.left,r.top,r.width,r.height].map(round)
  const words=[...el.childNodes].filter(n=>n.nodeType===3&&n.data.trim())
  if(words.length&&shown(el)&&!tiny){
   let box=el;while(['inline','contents'].includes(getComputedStyle(box).display))box=box.parentElement
   const room=box.getBoundingClientRect(),range=document.createRange();range.setStart(words[0],0);range.setEnd(words.at(-1),words.at(-1).length)
   const t=range.getBoundingClientRect(),slack=parseFloat(getComputedStyle(el).fontSize)*.4,say=el.textContent.trim().slice(0,40)
   if(t.width>1){
    if(t.left<room.left-slack||t.right>room.right+slack||t.top<room.top-slack||t.bottom>room.bottom+slack)tight.push(`${path} “${say}” runs out of its box`)
    if((box.scrollWidth>box.clientWidth+2||box.scrollHeight>box.clientHeight+4)&&/hidden|clip/.test(getComputedStyle(box).overflow))tight.push(`${path} “${say}” is cut off`)
    if(!el.closest('.film,.scenes,.look-strip')&&(t.left<-1||t.right>innerWidth+1))tight.push(`${path} “${say}” leaves the page`)
    if(el.closest('.card')){const first=range.getClientRects()[0];starts[path]=[round(first.left),round(first.bottom)]}
   }
  }
  for(const child of el.children)if(!(child instanceof SVGElement)||child.tagName.toLowerCase()==='svg')if(!(el instanceof SVGElement))walk(child,path+' '+step(child))
 }
 for(const child of document.body.children)if(!/^(SCRIPT|STYLE)$/.test(child.tagName))walk(child,step(child))
 const doc=document.documentElement
 return {lang:doc.lang,boxes,starts,tight,scroll:[doc.scrollWidth>innerWidth+1,doc.scrollHeight-innerHeight]}
}

async function open(width,height){
 const profile=mkdtempSync(join(tmpdir(),'fcsteady-')),chrome=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=0',`--user-data-dir=${profile}`,'--no-first-run','--disable-gpu','--disable-3d-apis','--hide-scrollbars','about:blank'],{stdio:['ignore','ignore','pipe']})
 const port=await new Promise(r=>{let b='';chrome.stderr.on('data',d=>{b+=d;const m=b.match(/127\.0\.0\.1:(\d+)/);if(m)r(m[1])})})
 const tab=await(await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json(),ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r)
 let n=0;const wait=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)wait.get(m.id)(m)}
 const send=(method,params={})=>new Promise(r=>{wait.set(++n,r);ws.send(JSON.stringify({id:n,method,params}))})
 const ev=async expression=>{const {result}=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description?.split('\n')[0]);return result.result.value}
 const until=async(x,limit=90000)=>{const t0=Date.now();while(!await ev(x).catch(()=>false)){if(Date.now()-t0>limit)throw Error('waited in vain for '+x);await sleep(100)}}
 for(const domain of ['Page','Runtime'])await send(domain+'.enable')
 const phone=width<800||height<500
 await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:phone});if(phone)await send('Emulation.setTouchEmulationEnabled',{enabled:true})
 const go=async(url,ready)=>{await send('Page.navigate',{url:base+url});await sleep(400);await until(ready);await ev('document.fonts.ready.then(()=>true)');await sleep(900)}
 return {ev,until,go,close:async()=>{chrome.kill();await sleep(300);try{rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}}}
}
const press=selector=>`document.querySelector(${JSON.stringify(selector)}).click()`
const views={
 front:[],back:[press('#turn')],
 materials:[press('#appearance-toggle'),press('[role=tab][data-slot=materials]')],themes:[press('#appearance-toggle'),press('[role=tab][data-slot=themes]')],
 effects:[press('#appearance-toggle'),press('[role=tab][data-slot=effects]')],finish:[press('#appearance-toggle'),press('[role=tab][data-slot=finish]')],
 wall:[press('#appearance-toggle'),press('#film-spread')],
 languages:[press('#locale-toggle')],
 write:[press('#write-toggle')],'write back':[press('#write-toggle'),press('#write-back')],
}
const pages=dress?{}:{save:'?view=download',showcase:'?view=showcase'}
let moved=0,checked=0
function judge(where,seen){
 const lines=[],paths=new Set(seen.flatMap(x=>Object.keys(x.boxes)))
 for(const path of paths){
  const all8=seen.map(x=>x.boxes[path]);checked++
  const missing=seen.filter((x,i)=>!all8[i]).map(x=>x.lang)
  if(missing.length){lines.push(`${path} is not there in ${missing.join(' ')}`);continue}
  const off=['left','top','width','height'].flatMap((side,i)=>{const values=all8.map(v=>v[i]),by=Math.max(...values)-Math.min(...values);return by>near?[`${side} ${Math.min(...values)}–${Math.max(...values)}`]:[]})
  if(off.length)lines.push(`${path}  ${off.join(', ')}`)
 }
 for(const path of new Set(seen.flatMap(x=>Object.keys(x.starts)))){
  if(/qr-|missing/.test(path))continue
  const at=seen.map(x=>x.starts[path]).filter(Boolean),spread=i=>Math.max(...at.map(v=>v[i]))-Math.min(...at.map(v=>v[i]))
  if(spread(0)>near*2)lines.push(`${path} begins ${spread(0).toFixed(1)} px apart`)
 }
 for(const x of seen){
  for(const say of new Set(x.tight))lines.push(`[${x.lang}] ${say}`)
  if(x.scroll[0])lines.push(`[${x.lang}] the page scrolls sideways`)
  if(x.scroll[1]>0)lines.push(`[${x.lang}] the page scrolls vertically by ${x.scroll[1]}px`)
 }
 moved+=lines.length
 console.log((lines.length?'FAIL  ':'ok    ')+where+(lines.length?`  ${lines.length}`:''))
 // A box that moves takes everything inside along: the outermost ones say enough.
 const short=all?lines:lines.filter(line=>!lines.some(other=>other!==line&&line.startsWith(other.split('  ')[0]+' ')&&!line.startsWith('['))).slice(0,14)
 for(const line of short)console.log('        '+line);if(short.length<lines.length)console.log(`        … ${lines.length-short.length} more (--all)`)
}
async function check([width,height]){
 const name=`${width}×${height}`,p=await open(width,height)
 try{
  if(!dress&&(!only||only.includes('match'))){
   await p.go('#agent',"!!document.querySelector('.agent-prompt[open]')")
   const fits=await p.ev(`(()=>{
    const box=document.querySelector('.agent-prompt'),button=box.querySelector('#copy-prompt')
    const r=button.getBoundingClientRect(),guide=new URL('api/v1/agent.json',location.href).href
    return r.top>=0&&r.bottom<=innerHeight&&box.scrollWidth===box.clientWidth
     &&box.querySelectorAll('.brief-field>input').length===14 && box.querySelectorAll('.brief-field>input:required').length===4
     &&box.querySelector('.brief-modes button:first-child[aria-pressed=true]')?.getAttribute('aria-controls')==='agent-text'
     &&box.querySelector('#agent-text').textContent.includes(guide)
     &&!box.querySelector('#agent-text').textContent.includes('#brief')
   })()`)
   if(!fits)throw Error('Smart match prompt is incomplete or copy action is clipped')
   await p.ev("window.ForkCard.preview({looks:[61,62,64],strength:22}).then(()=>true)")
   await p.until("!!document.querySelector('.agent-review[open] canvas')")
   const seen=[]
   for(const id of [61,62,64]){
    await p.ev(press('.smart [data-look="'+id+'"]')+';0')
    seen.push(await p.ev(`(async()=>{
     await document.fonts.ready
     const boxes={}
     for(const key of ['.smart-figure','.smart-meta','.smart-results','h3','[data-apply]']){
      const r=document.querySelector('.smart '+key).getBoundingClientRect()
      boxes[key]=[r.left,r.top,r.width,r.height]
     }
     return {boxes,lang:'look ${id}',starts:{},tight:[],scroll:[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight]}
    })()`))
   }
   judge(name+' match',seen)
   await p.ev(press('#smart-cancel')+';0')
  }
  for(const [view,steps] of Object.entries(views)){
   if(only&&!only.includes(view))continue
   await p.go(dress&&'?preview=1&'+dress,'document.documentElement.dataset.boot==="ready"')
   for(const step of steps){await p.ev(step+';0');await sleep(900)}
   const seen=[]
   for(const locale of [...locales,locales[0]]){
    await p.ev(press(`.locale-menu [data-locale="${locale}"]`)+';0');await p.until(`document.documentElement.lang==='${locale}'`);await sleep(120)
    if(view==='languages')await p.ev(press('#locale-toggle')+';0')
    await p.ev('document.fonts.ready.then(()=>true)');await sleep(view==='languages'?1300:650);await p.ev('document.activeElement?.blur()')
    // On a slow machine a title may still be fading in; only a page at rest says where things are.
    await p.ev('Promise.allSettled(document.getAnimations().filter(a=>a instanceof CSSTransition).map(a=>a.finished)).then(()=>true)')
    seen.push(await p.ev(`(${look})()`))
   }
   judge(`${name} ${view}`,seen)
  }
  for(const [page,url] of Object.entries(pages)){
   if(only&&!only.includes(page))continue
   const seen=[]
   // The row of languages on the page itself: the picture is printed again, and nothing else may happen.
   const still=`!!document.querySelector('.picture.done[aria-busy=false]')`
   await p.go(url+'&l='+locales[0],still)
   for(const locale of [...locales,locales[0]]){
    await p.ev(press(`.tongues [data-locale="${locale}"]`)+';0');await p.until(`document.documentElement.lang==='${locale}'&&${still}`);await p.ev('document.fonts.ready.then(()=>true)');await sleep(700)
    await p.ev('document.activeElement?.blur()');await p.ev('Promise.allSettled(document.getAnimations().filter(a=>a instanceof CSSTransition).map(a=>a.finished)).then(()=>true)');seen.push(await p.ev(`(${look})()`))
   }
   judge(`${name} ${page}`,seen)
  }
 }catch(error){moved++;console.log(`FAIL  ${name}  ${error.message}`)}finally{await p.close()}
}
const queue=[...windows];await Promise.all(Array.from({length:Math.min(jobs,queue.length)},async()=>{while(queue.length)await check(queue.shift())}))
console.log(moved?`${moved} things move, change their size or do not fit`:`all still: ${checked} boxes checked`);process.exit(moved?1:0)
