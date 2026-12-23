// The gallery of ready-made looks: templates/templates.json is the list, this
// draws the pictures beside it and writes the tables in both READMEs.
// Usage: node --experimental-strip-types --no-warnings scripts/qa/templates.mjs [render [3,7-9]] [tables]
//        [--jobs 4] [--cpu] [--url http://127.0.0.1:5173]      (rendering needs scripts/qa/serve.mjs)
import {spawn} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {catalog} from '../../src/assets/catalog.ts'
import {finishLabels,TEXT_FINISHES} from '../../src/text-finish.ts'
export const SITE='https://jaylooloomi.github.io/fork-card/'
const root=new URL('../../',import.meta.url),read=path=>readFileSync(new URL(path,root),'utf8')
export const templates=JSON.parse(read('templates/templates.json'))
const titleOf=book=>(axis,id)=>book[axis][id][0].replaceAll('|',' ').replace(/ +/g,' ')
const books={zh:JSON.parse(read('src/locales/works/zh-TW.json')),en:JSON.parse(read('src/locales/works/en.json'))}
const zh=titleOf(books.zh),en=titleOf(books.en),plain=(book,axis,id)=>books[book][axis][id][1]
const finish=(id,locale)=>finishLabels(locale).options[TEXT_FINISHES.indexOf(id)]
export const openLink=look=>SITE+'?'+new URLSearchParams({preview:'1',material:look.material,theme:look.theme,effect:look.effect,finish:look.textFinish,l:look.locale})
const parts=(look,book)=>[plain(book,'themes',look.theme),plain(book,'materials',look.material),...(look.effect==='none'?[]:[plain(book,'effects',look.effect)]),...(look.textFinish==='ink'?[]:[finish(look.textFinish,book==='zh'?'zh-TW':'en')])]
/** Three to a row; the picture opens in full, the title opens the card itself. */
export function gallery(base){
 const cell=(look,i)=>`<td width="33%" valign="top"><a href="${base}${look.file}"><img src="${base}${look.file}" width="100%" alt="${parts(look,'en').join(', ')}"></a><br><b>${i+1}. <a href="${openLink(look).replaceAll('&','&amp;')}">${zh('themes',look.theme)}<br>${en('themes',look.theme)}</a></b><br>${parts(look,'zh').join('・')}<br><sub>${parts(look,'en').join(' · ')}</sub></td>`
 const rows=[];for(let i=0;i<templates.length;i+=3)rows.push(`<tr>\n${templates.slice(i,i+3).map((look,k)=>cell(look,i+k)).join('\n')}\n</tr>`)
 return `<table>\n${rows.join('\n')}\n</table>`
}
export function settingsTable(){
 return ['| # | 主題 Theme | `theme` | `material` | `effect` | `textFinish` |','| --- | --- | --- | --- | --- | --- |',...templates.map((look,i)=>`| ${i+1} | [${zh('themes',look.theme)} / ${en('themes',look.theme)}](${openLink(look)}) | \`${look.theme}\` | \`${look.material}\` | \`${look.effect}\` | \`${look.textFinish}\` |`)].join('\n')
}
export const between=(text,mark,body)=>{
 const a=`<!-- ${mark}:start -->`,b=`<!-- ${mark}:end -->`,i=text.indexOf(a),j=text.indexOf(b)
 if(i<0||j<i)throw Error('No place for '+mark)
 return text.slice(0,i+a.length)+'\n'+body+'\n'+text.slice(j)
}
export const pages={'README.md':text=>between(text,'templates',gallery('templates/')),'templates/README.md':text=>between(text,'settings',settingsTable())}
async function render(only,{jobs,cpu,host}){
 const left=templates.map((look,i)=>({look,i})).filter(({i})=>!only||only.has(i+1)),chrome=process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe'
 let failed=0
 await Promise.all(Array.from({length:jobs},async()=>{
  const profile=mkdtempSync(join(tmpdir(),'fcqa-')),child=spawn(chrome,['--headless=new','--remote-debugging-port=0',`--user-data-dir=${profile}`,'--no-first-run',...(cpu?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--use-angle=d3d11','--ignore-gpu-blocklist']),'about:blank'],{stdio:['ignore','ignore','pipe']})
  const port=await new Promise((done,stop)=>{let log='';child.stderr.on('data',d=>{log+=d;const m=log.match(/ws:\/\/127\.0\.0\.1:(\d+)/);if(m)done(m[1])});child.on('exit',()=>stop(Error('Chrome ended')))})
  const tab=await(await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json(),socket=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(done=>{socket.onopen=done})
  let n=0;const waiting=new Map();socket.onmessage=event=>{const m=JSON.parse(event.data);waiting.get(m.id)?.(m)}
  const send=(method,params={})=>new Promise(done=>{waiting.set(++n,done);socket.send(JSON.stringify({id:n,method,params}))})
  const run=async expression=>{const {result}=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result.value}
  await send('Page.enable')
  for(let job;(job=left.shift());){
   const {look,i}=job
   try{
    await send('Page.navigate',{url:host+'/scripts/qa/templates.html'})
    for(let k=0;k<200&&!(await run('document.documentElement.dataset.ready||""').catch(()=>''));k++)await new Promise(done=>setTimeout(done,150))
    const data=Buffer.from((await run(`draw(${JSON.stringify(SITE)},${JSON.stringify(look)},1000,.86)`)).split(',')[1],'base64')
    writeFileSync(new URL('templates/'+look.file,root),data);console.log(`${i+1}/${templates.length} ${look.file} ${Math.round(data.length/1024)} KB`)
   }catch(error){failed++;console.log(`${i+1} ${look.file} FAILED ${error.message}`)}
  }
  child.kill();await new Promise(done=>setTimeout(done,400));try{rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200})}catch{}
 }))
 return failed
}
if(process.argv[1]?.replaceAll('\\','/').endsWith('scripts/qa/templates.mjs')){
 const args=process.argv.slice(2),option=(name,other)=>{const i=args.indexOf('--'+name);return i<0?other:args[i+1]},at=args.indexOf('render')
 if(at>=0){
  const list=/^[\d,-]+$/.test(args[at+1]||'')?new Set(args[at+1].split(',').flatMap(part=>{const [a,b=a]=part.split('-').map(Number);return Array.from({length:b-a+1},(_,k)=>a+k)})):null
  if(await render(list,{jobs:Number(option('jobs',3)),cpu:args.includes('--cpu'),host:option('url','http://127.0.0.1:5173')}))process.exitCode=1
 }
 if(!args.length||args.includes('tables'))for(const [file,write] of Object.entries(pages))writeFileSync(new URL(file,root),write(read(file)))
}
