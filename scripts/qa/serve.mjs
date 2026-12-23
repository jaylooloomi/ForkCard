// Review server: no hot reload, so edits by one author never restart another author's render.
import {createServer} from 'vite'
const s=await createServer({root:process.cwd(),server:{host:'127.0.0.1',port:Number(process.argv[2]||5173),strictPort:true,hmr:false}});await s.listen();s.printUrls()
