import {spawnSync} from 'node:child_process'
import {readdirSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const root=new URL('../',import.meta.url)
const patterns=['tests/','src/assets/']
const tests=[]
function walk(url){
  if(!existsSync(url))return
  for(const item of readdirSync(url,{withFileTypes:true})){
    if(item.isDirectory())walk(new URL(item.name+'/',url))
    else if(/(?:\.test\.(?:mjs|ts)|\/test\.mjs|\/verify\.mjs)$/.test(new URL(item.name,url).pathname)) tests.push(fileURLToPath(new URL(item.name,url)))
  }
}
for(const p of patterns)walk(new URL(p,root))
const result=spawnSync(process.execPath,['--experimental-strip-types','--test',...tests.sort()],{stdio:'inherit',cwd:fileURLToPath(root)})
process.exit(result.status??1)
