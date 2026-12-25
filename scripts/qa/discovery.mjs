// Run against the actual Pages artifact so incorrect project prefixes fail before publishing.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'

assert.ok(process.env.SITE_URL,'Build and check with SITE_URL set to the Pages base URL')
const base=new URL(process.env.SITE_URL.replace(/\/?$/,'/'))
const read=path=>readFileSync(resolve('dist',path),'utf8')
const guides=['guide/','guide/zh-tw/']
const sitemap=read('sitemap.xml')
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
  for(const [lang,target] of [['en',guides[0]],['zh-TW',guides[1]],['x-default',guides[0]]]){
   assert.ok(html.includes('hreflang="'+lang+'" href="'+new URL(target,base).href+'"'),lang)
  }
  assert.match(html,/<section id="ai"/)
  assert.match(html,/<section id="publish"/)
 }
 for(const [,href] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
  const asset=new URL(href.replaceAll('&amp;','&'),page)
  if(asset.origin!==base.origin)continue
  assert.ok(asset.pathname.startsWith(base.pathname),'Local link outside deployed directory: '+href)
  const tail=asset.pathname.slice(base.pathname.length)
  assert.ok(existsSync(resolve('dist',tail,asset.pathname.endsWith('/')?'index.html':'')),href)
 }
}
console.log('Verified three public pages and their local links at',base.href)
