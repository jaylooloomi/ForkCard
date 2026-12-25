// Split the exact showroom and swatch sheets into small, addressable previews.
// Only needed when artwork changes. Set FFMPEG to a local executable if needed.
import {spawnSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import manifest from '../src/assets/swatches/manifest.json' with {type:'json'}
import looks from '../templates/templates.json' with {type:'json'}

const run=(args,input)=>{
 const proc=spawnSync(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','error',...args],{input,maxBuffer:32*1024**2})
 if(proc.status!==0)throw proc.error||Error(proc.stderr.toString())
 return proc.stdout
}
function split(axis,source,[width,height],[cols,rows],count){
 const dir=new URL('../public/api/v1/images/'+axis+'/',import.meta.url)
 mkdirSync(dir,{recursive:true})
 const pixels=run(['-i',fileURLToPath(new URL('../src/assets/'+source,import.meta.url)),'-f','rawvideo','-pix_fmt','rgba','pipe:1'])
 const stride=width*4,tiles=Buffer.alloc(pixels.length)
 if(pixels.length!==stride*height*cols*rows)throw Error('Unexpected atlas size: '+axis)
 for(let i=0;i<cols*rows;i++)for(let y=0;y<height;y++){
  const src=((Math.floor(i/cols)*height+y)*cols+i%cols)*stride
  pixels.copy(tiles,(i*height+y)*stride,src,src+stride)
 }
 run(['-y','-f','rawvideo','-pix_fmt','rgba','-s',width+'x'+height,'-i','pipe:0','-c:v','libwebp','-frames:v',String(count),'-quality','93','-f','image2',fileURLToPath(dir)+'%d.webp'],tiles)
}
for(const [axis,asset] of Object.entries(manifest))split(axis,'swatches/'+asset.atlas,asset.tileSize,asset.grid,asset.cells.length)
split('templates','showcase/looks.webp',[240,144],[12,Math.ceil(looks.length/12)],looks.length)
