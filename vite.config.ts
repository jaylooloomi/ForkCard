import {readFileSync, readdirSync} from 'node:fs'
import templates from './templates/templates.json'
import { defineConfig } from 'vite'
const guideEntries=Object.fromEntries(['guide','welcome'].flatMap(dir=>readdirSync(dir,{recursive:true,encoding:'utf8'})
  .filter(file=>file.endsWith('index.html'))
  .map(file=>dir+'/'+file.replaceAll('\\','/')))
  .map(file=>[file,file]))
export default defineConfig({
  base: './',
  plugins:[{
    name:'agent-sample-faces',
    generateBundle(options,bundle){
      if(!Object.values(bundle).some(file=>file.type==='chunk'&&file.isEntry&&file.facadeModuleId?.endsWith('/index.html')))return
      for(const {file} of templates){
        const fileName='templates/'+file
        this.emitFile({type:'asset',fileName,source:readFileSync(fileName)})
      }
    }
  }],
  define: {
    __GITHUB_OWNER__: JSON.stringify(process.env.GITHUB_REPOSITORY_OWNER || process.env.VITE_GITHUB_OWNER || ''),
    __GITHUB_REPOSITORY__: JSON.stringify(process.env.GITHUB_REPOSITORY || process.env.VITE_GITHUB_REPOSITORY || '')
  },
  build: {
    rollupOptions: {input:{app:'index.html',...guideEntries}},
    target: 'es2022', chunkSizeWarningLimit: 900,
    // A visitor sees one room of fifty. Small pictures would otherwise all travel inside the first script.
    assetsInlineLimit: file => /[\\/]src[\\/]assets[\\/](site|swatches|fonts)[\\/]/.test(file) ? false : undefined
  }
})
