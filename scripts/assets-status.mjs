import { readdirSync, existsSync } from 'node:fs'
import { catalog } from '../src/assets/catalog.ts'
const root=new URL('../src/assets/',import.meta.url)
const summary={}
for (const [axis,entries] of Object.entries(catalog)){
  const directory=new URL(axis+'/',root)
  const names=existsSync(directory)?readdirSync(directory,{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>e.name):[]
  const available=[],legacy=[],planned=[]
  for(const entry of entries){
    if(names.includes(entry.id)&&existsSync(new URL(entry.id+'/index.ts',directory)))available.push(entry.id)
    else if(entry.legacy)legacy.push(entry.id)
    else planned.push(entry.id)
  }
  summary[axis]={total:entries.length,module:available.length,builtIn:legacy.length,planned:planned.length,available,legacy,queue:planned}
}
console.log(JSON.stringify(summary,null,2))
