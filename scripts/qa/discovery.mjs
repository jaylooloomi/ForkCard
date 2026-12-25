// Run against the actual Pages artifact so incorrect project prefixes fail before publishing.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'

assert.ok(process.env.SITE_URL,'Build and check with SITE_URL set to the Pages base URL')
const base=new URL(process.env.SITE_URL.replace(/\/?$/,'/'))
const read=path=>readFileSync(resolve('dist',path),'utf8')
const topics=['','3d-business-card/','ai-business-card/','qr-code-business-card/','github-pages-business-card/']
const guides=['welcome/','welcome/zh-tw/',...topics.flatMap(topic=>['guide/'+topic,'guide/zh-tw/'+topic])]
const sitemap=read('sitemap.xml')
assert.equal(sitemap.match(/<loc>/g)?.length,guides.length+1)
const titles=new Set()
for(const path of ['',...guides]){
 const html=read(path+'index.html')
 const page=new URL(path,base)
 assert.ok(sitemap.includes('<loc>'+page.href+'</loc>'),page.href)
 assert.ok(html.includes('<link rel="canonical" href="'+page.href+'">'),page.href)
 assert.match(html,/<meta name="description" content="[^"]+"/)
 const data=JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])
 assert.equal(data.url,page.href)
 assert.ok(data.image.startsWith(base.href)&&existsSync(resolve('dist',data.image.slice(base.href.length))))
 const title=html.match(/<title>([^<]+)<\/title>/)[1]
 assert.ok(!titles.has(title),title)
 titles.add(title)
 assert.equal(html.match(/<h1\b/g)?.length,1)
 if(path){
  const en=path.replace('/zh-tw/','/')
  const zh=en.replace('/','/zh-tw/')
  for(const [lang,target] of [['en',en],['zh-TW',zh],['x-default',en]]){
   assert.ok(html.includes('hreflang="'+lang+'" href="'+new URL(target,base).href+'"'),lang)
  }
  const translated=path.includes('/zh-tw/')
  assert.equal(data.inLanguage,translated?'zh-TW':'en')
  if(en==='welcome/'){
   assert.ok(html.includes('href="'+(translated?'../':'zh-tw/')+'"'),'Missing language switch for '+path)
  }else if(en==='guide/'){
   assert.match(html,/<section id="ai"/)
   assert.match(html,/<section id="publish"/)
   for(const topic of topics.slice(1))assert.ok(html.includes('href="'+topic+'"'),topic)
  }else{
   assert.match(html,/id="steps"/)
   assert.ok(html.includes('<img class="screen"'))
   assert.ok(data.image.includes('/site-')&&!data.image.includes('site-card'))
   assert.equal(data.image.includes('-en-'),!translated,'Wrong screenshot locale for '+path)
   assert.ok(read('llms.txt').includes('](./'+path+')'),path+' missing from agent index')
   assert.ok(html.includes('href="'+(translated?'../../':'../zh-tw/')+en.slice('guide/'.length)+'"'),'Missing language switch for '+path)
  }
 }
 for(const [,href] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
  const asset=new URL(href.replaceAll('&amp;','&'),page)
  if(asset.origin!==base.origin)continue
  assert.ok(asset.pathname.startsWith(base.pathname),'Local link outside deployed directory: '+href)
  const tail=asset.pathname.slice(base.pathname.length)
  assert.ok(existsSync(resolve('dist',tail,asset.pathname.endsWith('/')?'index.html':'')),href)
 }
}
console.log('Verified',titles.size,'public pages and their local links at',base.href)
