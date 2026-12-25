// GitHub Pages provides the deployed base (including the project path or custom domain).
// A local build stays portable and never points crawlers to the upstream demo.
import {readFileSync, writeFileSync, copyFileSync, readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')

export function generateMetadata(site,dist='dist'){
 if(!site)return
 const base=new URL(site)
 if(!/^https?:$/.test(base.protocol)||base.username||base.password||base.search||base.hash)throw Error('Invalid SITE_URL')
 if(!base.pathname.endsWith('/'))base.pathname+='/'
 const url=path=>escape(new URL(path,base).href)
 const pages=['',...['guide','welcome'].flatMap(dir=>readdirSync(resolve(dist,dir),{recursive:true})
  .filter(file=>file.endsWith('index.html')).map(file=>dir+'/'+file.replaceAll('\\','/').slice(0,-'index.html'.length)).sort())]
 for(const image of ['site-card.webp','site-card-en.webp'])copyFileSync(resolve('docs',image),resolve(dist,image))
 for(const path of pages){
  const file=resolve(dist,path,'index.html')
  const html=readFileSync(file,'utf8')
  const lang=html.match(/<html lang="([^"]+)"/)[1]
  const en=path.replace('/zh-tw/','/')
  const alternates=[['en',en],['zh-TW',en.replace('/','/zh-tw/')],['x-default',en]]
  const screenshot=html.match(/<img class="screen" src="([^"]+)"/)?.[1]
  const image=screenshot?new URL(screenshot,new URL(path,base)).href:'site-card'+(lang==='en'?'-en':'')+'.webp'
  const tags=[
   `<link rel="canonical" href="${url(path)}">`,
   `<meta property="og:url" content="${url(path)}">`,
   `<meta property="og:image" content="${url(image)}">`,
   '<meta property="og:image:width" content="1440">',
   '<meta property="og:image:height" content="900">',
   '<meta name="twitter:card" content="summary_large_image">'
  ]
  if(path)for(const [code,target] of alternates)tags.push(`<link rel="alternate" hreflang="${code}" href="${url(target)}">`)
  const data={
   '@context':'https://schema.org','@type':path.startsWith('welcome/')?'WebPage':path?'TechArticle':'WebApplication',
   url:new URL(path,base).href,inLanguage:lang,image:new URL(image,base).href,
   ...(path?{headline:html.match(/<title>([^<]+)<\/title>/)[1],about:{'@type':'WebApplication',name:'ForkCard',url:base.href}}:
    {name:'ForkCard',alternateName:'方寸',applicationCategory:'DesignApplication',operatingSystem:'Web browser'})
  }
  tags.push(`<script type="application/ld+json">${JSON.stringify(data).replaceAll('<','\\u003c')}</script>`)
  writeFileSync(file,html.replace('</head>',()=>tags.join('\n')+'\n</head>'))
 }
 const entries=pages.map(path=>`  <url><loc>${url(path)}</loc></url>`).join('\n')
 writeFileSync(resolve(dist,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`)
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)generateMetadata(process.env.SITE_URL)
