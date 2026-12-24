import {mkdirSync,writeFileSync} from 'node:fs'
import {catalogueData} from '../src/smart/route.ts'

const dir=new URL('../public/',import.meta.url)
mkdirSync(dir,{recursive:true})
writeFileSync(new URL('claude.json',dir),JSON.stringify(catalogueData(),null,2)+'\n')
