// Run after scripts/qa/shots.mjs. Requires FFmpeg with libx264 and libwebp_anim.
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cwd=fileURLToPath(new URL('../../docs/',import.meta.url))
const run=args=>execFileSync(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{cwd,stdio:'inherit'})
const views=['card','edit','customize','photograph','save']
const index=process.argv.indexOf('--lang')
const lang=index<0?'zh-TW':process.argv[index+1]
if(!['en','zh-TW'].includes(lang))throw Error('Expected --lang en or --lang zh-TW')
const suffix=lang==='en'?'-en':''
const movie='media/fork-card-tour'+suffix
const inputs=views.flatMap(view=>['-loop','1','-framerate','24','-t','3','-i','site-'+view+suffix+'.webp'])
const cuts=views.slice(1).map((_,i)=>
  '['+(i?'cut'+i:'0:v')+']['+(i+1)+':v]xfade=transition=fade:duration=0.5:offset='+((i+1)*2.5)+'[cut'+(i+1)+']')
run([...inputs,'-filter_complex_threads','2','-filter_complex',[...cuts,'[cut4]split[film][preview]','[preview]fps=6[loop]'].join(';'),'-map','[film]','-an','-c:v','libx264','-threads','4','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',movie+'.mp4',
  '-map','[loop]','-an','-c:v','libwebp_anim','-quality','90','-loop','0',movie+'.webp'])
