// Review server: no hot reload, so edits by one author never restart another author's render.
import {createServer} from 'vite'
const s=await createServer({root:process.cwd(),server:{host:'127.0.0.1',port:Number(process.argv[2]||5173),strictPort:true,hmr:false}})
// Without hot reload nobody tells the loader that an asset folder was added, and a
// new asset would silently be shown as the fallback. Its list is read again then.
const listed=/\/src\/assets\/(materials|themes|effects)\/[^/]+\/(index\.ts|person\.json)$/
const relist=file=>{if(listed.test(file.replaceAll('\\','/')))for(const module of s.moduleGraph.getModulesByFile(s.config.root+'/src/assets/loader.ts')??[])s.moduleGraph.invalidateModule(module)}
s.watcher.on('add',relist).on('unlink',relist)
await s.listen();s.printUrls()
