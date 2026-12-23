// Usage: node scripts/qa/plates.mjs <out dir> [wide|tall] [from-to]
// Renders what each theme shows in its two windows, for scripts/prepare-site-assets.py:
//   <out>/wide/<theme>.png  the panorama on the back, 1434 x 332
//   <out>/tall/<theme>.png  the scene on the front, exactly the size of its window
// Needs the review server (node scripts/qa/serve.mjs). Ten themes per sheet, on the CPU.
import {spawnSync} from 'node:child_process';import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';import {join} from 'node:path';import {tmpdir} from 'node:os';import {fileURLToPath} from 'node:url'
import pngjs from 'pngjs'
import {catalog} from '../../src/assets/catalog.ts'
const [out,which,range='1-50']=process.argv.slice(2),[from,to]=range.split('-').map(Number)
// A live card face shows 10.417 x 6.25 units with its centre at 0,0; the windows are PORTAL in src/assets/kit/world.ts.
const H=6.25,W=H/.6,portal=(x0,x1,y0,y1)=>[.5+x0/W,.5-y1/H,.5+x1/W,.5-y0/H]
const views={wide:{face:'back',w:1434,h:332,cols:1,crop:[.05,.59,.95,.937]},tall:{face:'front',w:260,cols:10,crop:portal(1.9,4.7,-2.83,2.83)}}
const temp=mkdtempSync(join(tmpdir(),'plates-'))
for(const name of which?[which]:['wide','tall']){
 const v=views[name],h=v.h??Math.round(v.w*(v.crop[3]-v.crop[1])*.6/(v.crop[2]-v.crop[0]));mkdirSync(join(out,name),{recursive:true})
 for(let i=from-1;i<to;i+=10){
  const themes=catalog.themes.slice(i,Math.min(to,i+10)),sheet=join(temp,'sheet.png')
  const cells=themes.map(({id})=>({t:id,face:v.face,time:2,plain:'#e9e6e0',crop:v.crop}))
  const run=spawnSync(process.execPath,['--experimental-strip-types','--no-warnings',fileURLToPath(new URL('./shoot.mjs',import.meta.url)),sheet,JSON.stringify(cells),'--w',String(v.w),'--cols',String(v.cols),'--ratio',String(h/v.w),'--tight','--timeout','1200'],{stdio:'inherit'})
  if(run.status)process.exit(run.status)
  const png=pngjs.PNG.sync.read(readFileSync(sheet))
  themes.forEach(({id},n)=>{const cell=new pngjs.PNG({width:v.w,height:h});pngjs.PNG.bitblt(png,cell,(n%v.cols)*v.w,Math.floor(n/v.cols)*h,v.w,h,0,0);writeFileSync(join(out,name,id+'.png'),pngjs.PNG.sync.write(cell))})
 }
}
rmSync(temp,{recursive:true,force:true})
