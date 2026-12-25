// Usage: node scripts/qa/plates.mjs <out dir> [wide|tall] [from-to] [--cpu]
// Renders the two pictures of each theme for scripts/prepare-site-assets.py:
//   <out>/wide/<theme>.png  the whole panorama on the back, 1434 x 332, before it dissolves into the stock
//   <out>/tall/<theme>.png  the ink on the front, alone on a clear ground, 420 x 564
// Needs the review server (node scripts/qa/serve.mjs). Ten themes per sheet.
import {spawnSync} from 'node:child_process';import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';import {join} from 'node:path';import {tmpdir} from 'node:os';import {fileURLToPath} from 'node:url'
import pngjs from 'pngjs'
import {catalog} from '../../src/assets/catalog.ts'
const args=process.argv.slice(2),cpu=args.includes('--cpu'),[out,...rest]=args.filter(arg=>arg!=='--cpu'),which=rest.find(arg=>/^(wide|tall)$/.test(arg)),range=rest.find(arg=>/^\d+-\d+$/.test(arg))||'1-'+catalog.themes.length,[from,to]=range.split('-').map(Number)
// A live card face shows 10.417 x 6.25 units with its centre at 0,0; the ink is PRINT in src/assets/print.ts.
const views={wide:{face:'back',w:1434,h:332,cols:1,crop:[.05,.59,.95,.937]},tall:{face:'front',w:420,h:564,cols:10,crop:[.5528,0,1,1]}}
const temp=mkdtempSync(join(tmpdir(),'plates-'))
for(const name of which?[which]:['wide','tall']){
 const v=views[name],h=v.h??Math.round(v.w*(v.crop[3]-v.crop[1])*.6/(v.crop[2]-v.crop[0]));mkdirSync(join(out,name),{recursive:true})
 for(let i=from-1;i<to;i+=10){
  const themes=catalog.themes.slice(i,Math.min(to,i+10)),sheet=join(temp,'sheet.png')
  const cells=themes.map(({id})=>({t:id,face:v.face,time:2,plain:'#e9e6e0',ink:true,whole:name==='wide',crop:v.crop}))
  const run=spawnSync(process.execPath,['--experimental-strip-types','--no-warnings',fileURLToPath(new URL('./shoot.mjs',import.meta.url)),sheet,JSON.stringify(cells),'--w',String(v.w),'--cols',String(v.cols),'--ratio',String(h/v.w),'--tight',...(cpu?[]:['--gpu']),'--timeout','1200'],{stdio:'inherit'})
  if(run.status)process.exit(run.status)
  const png=pngjs.PNG.sync.read(readFileSync(sheet))
  themes.forEach(({id},n)=>{const cell=new pngjs.PNG({width:v.w,height:h});pngjs.PNG.bitblt(png,cell,(n%v.cols)*v.w,Math.floor(n/v.cols)*h,v.w,h,0,0);writeFileSync(join(out,name,id+'.png'),pngjs.PNG.sync.write(cell))})
 }
}
rmSync(temp,{recursive:true,force:true})
