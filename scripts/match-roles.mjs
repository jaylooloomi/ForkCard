// Rebuild the local search corpus from the bundled examples only. Never index a fork's profile.
import {readFileSync,writeFileSync} from 'node:fs'
const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'))
const ids=new Set(read('../templates/templates.json').map(entry=>entry.theme))
const rows={}
for(const id of ids){
 if(id==='ai-robots')continue
 const person=read('../src/assets/themes/'+id+'/person.json')
 rows[id]=Object.values(person.localized).map(info=>info.title)
}
writeFileSync(new URL('../src/smart/roles.json',import.meta.url),JSON.stringify(rows,null,1)+'\n')
