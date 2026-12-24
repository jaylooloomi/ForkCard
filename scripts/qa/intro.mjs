// Usage: node scripts/qa/intro.mjs <folder> [--lang en|zh-TW] [--only card,look,write,showroom] [--every 15] [--span 3.5-4.1,5.9-6.9] [--url http://127.0.0.1:5173/]
// (start scripts/qa/serve.mjs first)
// Films the page for the intro of the README: every scene as numbered pictures of 1280x640, 30 for a second, and a
// track.json that says where the pointer was and when it pressed. Captions, title and pointer are put on afterwards.
// Nothing is filmed in real time. The page gets a clock of its own that only moves from picture to picture, and
// stands while something loads. So a slow computer without a graphics card films as smoothly as a fast one, no waiting
// is ever seen, and filming twice gives the same film. To try something out, --every 15 keeps every 15th picture only
// and --span the ones between two seconds of the film.
import {spawn} from 'node:child_process';import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';import {join} from 'node:path';import {tmpdir} from 'node:os'
const args=process.argv.slice(2),take=(flag,otherwise)=>{const at=args.indexOf(flag);return at<0?otherwise:args.splice(at,2)[1]}
const lang=take('--lang','en'),only=take('--only')?.split(','),every=Number(take('--every',1)),spans=take('--span','0-99').split(',').map(span=>span.split('-').map(Number)),base=take('--url','http://127.0.0.1:5173/'),out=join(args[0]||'intro',lang)
const FPS=30,WIDTH=1280,HEIGHT=640,/** pictures a scene goes on under the next one */OVER=8
const sleep=ms=>new Promise(r=>setTimeout(r,ms))

/** Who is written on the card, in the language of the film and in the two it is turned into. */
const words={
 en:{main:'en',next:['ja','es'],name:'Alex Rivera',title:'Senior Process Engineer',others:{ja:{name:'アレックス・リベラ',title:'シニアプロセスエンジニア'},es:{name:'Alex Rivera',title:'Especialista sénior en procesos'}}},
 'zh-TW':{main:'zh-TW',next:['en','ja'],name:'陳柏翰',title:'資深製程工程師',others:{en:{name:'Po-Han Chen',title:'Senior Process Engineer'},ja:{name:'チェン・ボーハン',title:'シニアプロセスエンジニア'}}}
}[lang]
const theme='flagship-chip',effect='signal-waves',faded=60,/** the ready-made look that is tried on, counted along the strip */another=2
const card=(look={})=>'?'+new URLSearchParams({preview:1,material:'paper-studio',theme:'ai-robots',effect:'none',finish:'ink',l:lang,...look}),ready=`document.documentElement.dataset.boot==='ready'&&document.documentElement.dataset.previewStatus==='three'`
/** What was written before a scene begins: the lines nobody sees being written, or all of them. */
const written=all=>({'forkcard:card:v1:/':JSON.stringify({theme,main:lang,shared:{email:'hello@longnoon.example'},words:{[lang]:{alternateName:'',...all&&{name:words.name,title:words.title}},...Object.fromEntries(Object.entries(words.others).map(([key,each])=>[key,{alternateName:'',...each}]))}})})
/** The scenes, in seconds of the film. Their times follow the music, which has an accent at 1.74, 6.74, 10.94, 14.74 and 19.09. */
const scenes={
 card:{from:1.6,to:5.05,
  async before(p){await p.open(card());await p.wait(ready);await p.run(4);await p.place([330,600])},
  async play(p){
   await p.till(1.8);await p.glide(await p.spot('#card',.12,.2),.75,-.12);await p.glide(await p.spot('#card',.86,.74),.85,.1)
   await p.till(3.5);await p.press();await p.till(4.1);await p.glide(await p.spot('#card',.66,.2),.75,-.1)
  }},
 look:{from:5.05,to:10.8,
  async before(p){await p.open(card());await p.wait(ready);await p.run(4);await p.place(await p.spot('#card',.66,.2))},
  async play(p){
   await p.glide(await p.spot('#appearance-toggle',.6,.62),.36);await p.press();await p.till(5.55)
   // Where a frame opens under the pointer; the open one makes room, so its place is not where it lies now.
   const tile=(id,over=.55)=>p.ev(`import('/src/site/film-layout.ts').then(({stripX})=>{const all=[...document.querySelectorAll('#film .tile')],k=all.findIndex(each=>each.id.endsWith(${JSON.stringify('-'+id)})),film=document.querySelector('#film').getBoundingClientRect();return [film.left+stripX(k,k,all.length,all[0].offsetWidth,film.width),film.top+film.height*${over}]})`)
   await p.sweep([[380,420],[430,598],await tile(theme,.58)],1);await p.till(6.67);await p.press();await p.wait(`document.documentElement.dataset.theme==='${theme}'&&${ready}`)
   // Straight up out of the film first: every frame that is brushed would show its name.
   await p.till(7.25);await p.sweep([[920,250],[420,250],await p.spot('#slot-effects',.42,.5)],.5);await p.press()
   await p.till(7.95);await p.glide(await tile(effect),.55);await p.press();await p.wait(`document.documentElement.dataset.effect==='${effect}'&&${ready}`)
   await p.till(8.9);await p.sweep([[985,270],[620,270],await p.spot('#effect-strength',.97)],.45);await p.down();await p.till(9.45)
   await p.glide(await p.spot('#effect-strength',.08),.62,0);await p.till(10.25);await p.glide(await p.spot('#effect-strength',.6),.35,0);await p.up()
  }},
 write:{from:10.8,to:16.4,
  async before(p){
   await p.open(card({theme,effect,strength:faded}),written(false));await p.wait(ready);await p.click('#write-toggle');await p.run(1)
   // Every language is spoken once, so that its letters are there.
   for(const each of [...words.next,lang]){await p.click(`.write .tongues [data-locale=${each}]`);await p.wait(`document.documentElement.lang==='${each}'`);await p.run(.5)}
   await p.ev('document.activeElement.blur()');await p.run(3);await p.place(await p.spot('#card',.2,.62))
  },
  async play(p){
   // Just behind the words that stand there now, not on them.
   const behind=id=>p.ev(`(()=>{const r=document.createRange();r.selectNodeContents(document.querySelector('${id}'));const b=r.getBoundingClientRect();return [b.right+14,b.top+b.height*.55]})()`),[first,second]=words.next
   await p.till(10.95);await p.glide(await behind('#name'),.4);await p.press();await p.type(words.name,lang==='en'?2:6)
   await p.glide(await behind('#title'),.35);await p.press();await p.type(words.title,lang==='en'?1.6:5)
   const speak=async(to,at,seconds)=>{await p.till(at-seconds-.13);await p.glide(await p.spot(`.write .tongues [data-locale=${to}]`,.62,.7),seconds);await p.till(at-.07);await p.press();await p.wait(`document.documentElement.lang==='${to}'`)}
   await speak(first,14.74,.45);await speak(second,15.6,.35)
  }},
 showroom:{from:16.4,to:20,
  async before(p){
   await p.open(card({theme,effect,strength:faded}),written(true));await p.wait(ready);const url=await p.ev(`document.querySelector('#showcase-link').href`)
   await p.open(url,written(true));await p.wait(`document.querySelector('.picture.done[aria-busy=false]')`);await p.run(2);await p.place([560,300])
  },
  async play(p){
   await p.till(16.6);await p.glide(await p.spot('.scene[data-preset=marble]',.6,.4),.4);await p.press();await p.develop()
   await p.till(17.55);await p.glide(await p.spot('.scene[data-preset=stacked]',.6,.4),.4);await p.press();await p.develop()
   await p.till(18.5);await p.glide(await p.spot(`.look:nth-child(${another})`,.6,.4),.42);await p.till(19.02);await p.press();await p.develop()
  }}
}

/** Runs in the page before its own scripts. `film` is the time everything on the page believes in. While the page
 * `waits` it stands, and only timers that were set since then (or are very short) run on, in real time. */
function clock(){
 const native={frame:requestAnimationFrame.bind(window),every:setInterval.bind(window),stop:clearInterval.bind(window)}
 let film=1000,waited=0,waiting=true,began=true,blind=false,last=0,busy=0,frames=new Map(),running=null
 const timers=new Map(),known=new WeakSet()
 performance.now=()=>film;Date.now=()=>1.8e12+film
 window.requestAnimationFrame=fn=>{frames.set(++last,fn);return last}
 window.cancelAnimationFrame=id=>{frames.delete(id);running?.delete(id)}
 const timer=repeat=>(fn,ms,...rest)=>{ms=Math.max(repeat?1:0,Number(ms)||0);timers.set(++last,{at:film+waited+ms,ms,repeat,since:waiting,run:()=>fn(...rest)});return last}
 window.setTimeout=timer(false);window.setInterval=timer(true);window.clearTimeout=window.clearInterval=id=>{timers.delete(id)}
 const attempt=run=>{try{run()}catch(error){console.error(error)}}
 function fire(){
  for(let n=0;n<500;n++){
   let id=0,due;for(const [key,each] of timers)if(each.at<=film+waited&&(!waiting||each.since||each.ms<=50)&&(!due||each.at<due.at)){id=key;due=each}
   if(!due)return
   if(due.repeat)due.at+=due.ms;else timers.delete(id)
   attempt(due.run)
  }
 }
 function tick(){running=frames;frames=new Map();for(const fn of running.values())attempt(()=>fn(film));running=null}
 /** Transitions and animations hang on the same clock: a new one is stopped at its beginning. */
 function catchUp(ms=0){
  for(const each of document.getAnimations()){
   if(!known.has(each)){known.add(each);each.pause();each.currentTime=0}
   if(!ms)continue
   const to=Number(each.currentTime)+ms;if(to>=each.effect.getComputedTiming().endTime)each.finish();else each.currentTime=to
  }
 }
 // What the browser does beside the scripts is waited for before a picture is taken.
 const count=(host,name)=>{const own=host[name];host[name]=function(...rest){busy++;const done=()=>{busy--};if(name==='toBlob'){const [then,...more]=rest;return own.call(this,blob=>{done();then(blob)},...more)}const made=own.apply(this,rest);made.then(done,done);return made}}
 count(HTMLImageElement.prototype,'decode');count(HTMLCanvasElement.prototype,'toBlob');count(window,'createImageBitmap');count(window,'fetch')
 for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements','clear','generateMipmap']){const own=WebGL2RenderingContext.prototype[name];WebGL2RenderingContext.prototype[name]=function(...rest){if(!blind)own.apply(this,rest)}}
 const scroll=Element.prototype.scrollTo
 Element.prototype.scrollTo=function(...rest){
  const {left=this.scrollLeft,top=this.scrollTop,behavior}=rest[0]??{};if(behavior!=='smooth')return scroll.apply(this,rest)
  const x=this.scrollLeft,y=this.scrollTop,start=film,move=()=>{const t=Math.min(1,(film-start)/500),by=t*t*(3-2*t);scroll.call(this,{left:x+(left-x)*by,top:y+(top-y)*by,behavior:'instant'});if(t<1)window.requestAnimationFrame(move)};window.requestAnimationFrame(move)
 }
 // What a press sets off is stopped in the same moment, or a busy page would let it run to its end.
 for(const type of ['pointerdown','pointerup','click','input'])window.addEventListener(type,()=>catchUp())
 // The browser blinks the cursor of a field by its own clock; here it stands.
 const steady=new CSSStyleSheet();steady.replaceSync('input{caret-animation:manual}');document.adoptedStyleSheets=[steady]
 const frame=()=>new Promise(native.frame)
 async function still(){await frame();for(let n=0;n<300&&(busy||document.fonts.status!=='loaded');n++)await frame();catchUp();await frame();catchUp()}
 function advance(ms,see){blind=!see;film+=ms;catchUp(ms);fire();tick();catchUp();blind=false}
 window.film={
  /** One picture. The page sees 60 frames a second and so draws at its best; only every other one is really drawn. */
  async step(ms,see=true){advance(ms/2,false);advance(ms/2,see);if(see)await still();else await frame()},
  /** Time that nobody sees. */
  async run(ms){for(let n=0;n<ms;n+=1000/60){advance(1000/60,false);if(!(n%10|0))await frame()}for(let n=0;n<3;n++)advance(1000/60,true);await still()},
  /** The film stands until something is there. */
  wait(there,limit=240000){
   if(!waiting){waiting=true;waited=0;for(const each of timers.values())each.since=false}
   return new Promise((resolve,reject)=>{
    let before=new Date().getTime(),spent=0,over=false
    const look=()=>{
     const now=new Date().getTime();waited+=now-before;spent+=now-before;before=now;fire()
     if(!over&&(there()||spent>limit)){
      over=true;native.stop(pump);waiting=false;for(const each of timers.values())if(each.since)each.at-=waited
      waited=0
      if(began){began=false;for(const each of document.getAnimations())if(each.effect.getComputedTiming().endTime<Infinity)each.finish()}
      catchUp();if(spent>limit)reject(Error('waited in vain for '+there));else resolve()
     }
    },pump=native.every(look,4)
    ;(function again(){if(over)return;if(!began)catchUp();tick();native.frame(again)})()
   })
  }
 }
}

const profile=mkdtempSync(join(tmpdir(),'fcintro-')),chrome=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=0',`--user-data-dir=${profile}`,'--no-first-run','--hide-scrollbars','--disable-lcd-text','--force-color-profile=srgb','--use-angle=swiftshader','--enable-unsafe-swiftshader','about:blank'],{stdio:['ignore','ignore','pipe']})
let failed=false
try{
 const port=await new Promise((r,j)=>{let b='';chrome.stderr.on('data',d=>{b+=d;const m=b.match(/127\.0\.0\.1:(\d+)/);if(m)r(m[1])});setTimeout(()=>j(Error('no browser')),30000).unref()})
 const tab=await(await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json(),ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r)
 let calls=0;const answers=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){answers.get(m.id)(m);answers.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')console.log('page error',m.params.exceptionDetails.exception?.description?.split('\n')[0]);else if(m.method==='Runtime.consoleAPICalled'&&['error','warning','info'].includes(m.params.type))console.log('page says',m.params.args.map(a=>a.value??a.description).join(' ').slice(0,200))}
 const call=(method,params={})=>new Promise(r=>{answers.set(++calls,r);ws.send(JSON.stringify({id:calls,method,params}))})
 const ev=async expression=>{const {result}=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(result.exceptionDetails)throw Error((result.exceptionDetails.exception?.description||'failed')+' in '+expression.slice(0,160));return result.result?.value}
 for(const domain of ['Page','Runtime'])await call(domain+'.enable')
 await call('Emulation.setDeviceMetricsOverride',{width:WIDTH,height:HEIGHT,deviceScaleFactor:1,mobile:false})
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`(${clock})()`})

 let scene,number,last,x=0,y=0,down=false,typing=false,points,presses,swaps,folder,spent=0,taken=0
 const mouse=(type,held=down)=>call('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'&&!held?'none':'left',buttons:held?1:0,clickCount:type==='mouseMoved'?0:1})
 const now=()=>number/FPS
 /** One picture further. */
 async function shoot(){
  if(number>last)throw Error(`${scene} is longer than its ${last+1} pictures`)
  const seen=(number-Math.round(scenes[scene].from*FPS))%every===0&&spans.some(([since,until])=>now()>=since&&now()<=until),began=Date.now()
  await ev(`film.step(${1000/FPS},${seen})`)
  if(seen){const {result}=await call('Page.captureScreenshot',{format:'png',optimizeForSpeed:true});writeFileSync(join(folder,String(number).padStart(4,'0')+'.png'),Buffer.from(result.data,'base64'));spent+=Date.now()-began;taken++}
  points.push([Number(x.toFixed(2)),Number(y.toFixed(2)),down?1:0,typing?1:0]);number++
 }
 const hand={
  words,ev,now,
  /** A place on something: the middle of it, or as far across and down it as said. */
  spot:(selector,across=.5,over=.5)=>ev(`(()=>{const at=[...document.querySelectorAll(${JSON.stringify(selector)})].find(each=>each.checkVisibility({visibilityProperty:true})),b=at.getBoundingClientRect();return [b.left+b.width*${across},b.top+b.height*${over}]})()`),
  async open(url,storage={}){
   await call('Page.navigate',{url:new URL('src/assets/site/seal.svg',base).href});await sleep(300)
   await ev(`localStorage.clear();for(const [key,value] of Object.entries(${JSON.stringify(storage)}))localStorage.setItem(key,value)`)
   await call('Page.navigate',{url:new URL(url,base).href});await sleep(300)
  },
  wait:condition=>ev(`film.wait(()=>${condition})`),
  /** The next photograph is there. Where it lies is noted, so that the last one can fade into it. */
  async develop(){await hand.wait(`document.querySelector('.picture.done[aria-busy=false]')`);swaps.push([number,...await ev(`(()=>{const b=document.querySelector('.picture').getBoundingClientRect();return [b.left,b.top,b.width,b.height].map(Math.round)})()`)])},
  /** Unseen: a press on something, and time that passes. */
  click:selector=>ev(`document.querySelector(${JSON.stringify(selector)}).click()`),
  run:seconds=>ev(`film.run(${seconds*1000})`),
  async place(at){[x,y]=at;await mouse('mouseMoved')},
  /** Goes there like a hand: off quickly, in slowly, on a slight curve. */
  async glide(to,seconds,bend=.07){
   const [fromX,fromY]=[x,y],[toX,toY]=to,count=Math.max(1,Math.round(seconds*FPS)),far=[toX-fromX,toY-fromY]
   for(let n=1;n<=count;n++){
    const t=(n/count)**.88,by=t**3*(10-15*t+6*t*t),out=Math.sin(Math.PI*by)*bend
    x=fromX+far[0]*by+far[1]*out;y=fromY+far[1]*by-far[0]*out
    await mouse('mouseMoved');await shoot()
   }
  },
  /** In one go along a longer way: two points that draw the path to them, and where it ends. */
  async sweep([a,b,to],seconds){
   const from=[x,y],count=Math.round(seconds*FPS),along=(t,k)=>(1-t)**3*from[k]+3*(1-t)**2*t*a[k]+3*(1-t)*t*t*b[k]+t**3*to[k]
   for(let n=1;n<=count;n++){const t=n/count,by=t*t*(3-2*t);[x,y]=[along(by,0),along(by,1)];await mouse('mouseMoved');await shoot()}
  },
  async till(time){while(number<Math.round(time*FPS))await shoot()},
  async down(){down=true;presses.push([number,Number(x.toFixed(1)),Number(y.toFixed(1))]);await mouse('mousePressed')},
  async up(){down=false;await mouse('mouseReleased',false)},
  /** A press lasts two pictures. */
  async press(){await hand.down();await shoot();await shoot();await hand.up()},
  /** Letter by letter; `pace` is how many pictures one of them takes. The pointer is out of the way meanwhile. */
  async type(text,pace){typing=true;const from=number;let n=0;for(const letter of text){await call('Input.insertText',{text:letter});n++;while(number<Math.round(from+n*pace))await shoot()}typing=false}
 }
 for(const [name,each] of Object.entries(scenes)){
  if(only&&!only.includes(name))continue
  scene=name;folder=join(out,name);rmSync(folder,{recursive:true,force:true});mkdirSync(folder,{recursive:true})
  points=[];presses=[];swaps=[];down=typing=false;spent=taken=number=0;const began=Date.now()
  try{
  await each.before(hand);number=Math.round(each.from*FPS);last=Math.round(each.to*FPS)+OVER-1
  const ready=Date.now()
  await each.play(hand);await hand.till((last+1)/FPS)
  writeFileSync(join(folder,'track.json'),JSON.stringify({scene:name,lang,first:Math.round(each.from*FPS),end:Math.round(each.to*FPS),points,presses,swaps}))
  console.log(`${lang} ${name}: ${taken} pictures in ${folder}, ready after ${((ready-began)/1000).toFixed(0)} s, ${(spent/1000/(taken||1)).toFixed(2)} s for a picture`)
  }catch(error){
   // What the page looked like then says more than the message.
   failed=true;console.log(`${lang} ${name} failed at ${now().toFixed(2)}:`,error.message);const {result}=await call('Page.captureScreenshot',{format:'png'});writeFileSync(join(folder,'failed.png'),Buffer.from(result.data,'base64'))
  }
 }
}catch(error){failed=true;console.log('failed:',error.message)}finally{chrome.kill();await sleep(500);try{rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}}
process.exit(failed?1:0)
