// Re-renders the three appearance-menu atlases (10 tiles per row) from the
// shipping scenes, so a thumbnail always shows what the card will show.
// Needs the review server: node scripts/qa/serve.mjs
// Usage: node --experimental-strip-types --no-warnings scripts/qa/swatches.mjs [materials|themes|effects …]
import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {catalog} from '../../src/assets/catalog.ts'
const TILE=[216,168],COLUMNS=10,RATIO=TILE[1]/TILE[0]
const dir=new URL('../../src/assets/swatches/',import.meta.url),manifestUrl=new URL('manifest.json',dir)
const round=n=>Math.round(n*1e4)/1e4
/** A tile-shaped crop of the card (its canvas is 1 × .6), from its width and centre. */
const crop=(width,x,y)=>{const h=width*RATIO/.6;return [round(x-width/2),round(y-h/2),round(x+width/2),round(y+h/2)]}
// Where the hero sits in the tall front window (0 = top, 1 = bottom of the card), or [height, centre, width] for a wide one.
const FOCUS={'red-core':[.39,.792,.316],'dust-rover':[.345,.825,.315],'ic-design':.63,'factory-automation':.58,dentistry:.44,pharmacy:.6,law:.3,investment:.4,education:.37,consulting:.6,insurance:.45,music:.62,illustration:.3,'interior-design':.57,'game-development':.42,coffee:.42,bakery:.68,travel:.28,sailing:.6,cycling:.55,'japanese-zen':.61,ocean:.36,forest:.42,dinosaurs:.35,'space-station':.35,cyberpunk:.62,'art-deco':.3,origami:.36,climbing:.5,architecture:.4,'mechanical-cad':.55,accounting:.5,'science-lab':.5,
 'flagship-chip':.52,'semiconductor-fab':.31,'data-center':.42,'cloud-platform':.38,'wireless-network':.24,'precision-assembly':.35,'electric-mobility':[.74,.79,.31],'quantum-computer':.38,headquarters:.38,'kinetic-sculpture':[.37,.82,.27]}
const frame=at=>{const [y,x=.83,width=.236]=[at].flat();return crop(width,x,y)}
const DARK='#12141b',PALE='#f3eee4'
const ON_PALE=new Set(['butterflies','cloud-drift','ink-swirls'])
const TIMES={'lightning-glow':4}
const cell={
 materials:id=>({m:id,bare:true,time:2,crop:crop(.62,.665,.597)}),
 themes:id=>({t:id,time:2,plain:PALE,ink:true,whole:true,crop:frame(FOCUS[id]??.47)}),
 effects:id=>({plain:ON_PALE.has(id)?PALE:DARK,e:id,bare:true,time:TIMES[id]??5,crop:crop(.7,.44,.545)})
}
const shoot=(axis,cells)=>new Promise((resolve,reject)=>{
 const child=spawn(process.execPath,['--experimental-strip-types','--no-warnings',fileURLToPath(new URL('shoot.mjs',import.meta.url)),fileURLToPath(new URL(axis+'.webp',dir)),JSON.stringify(cells),'--w',String(TILE[0]),'--cols',String(COLUMNS),'--ratio',String(RATIO),'--ss','2','--tight','--timeout','900'],{stdio:'inherit'})
 child.on('exit',code=>code?reject(Error(axis+' failed')):resolve())
})
const wanted=process.argv.slice(2),axes=['materials','themes','effects'].filter(a=>!wanted.length||wanted.includes(a))
const manifest=JSON.parse(readFileSync(manifestUrl,'utf8'))
await Promise.all(axes.map(async axis=>{
 const entries=catalog[axis].map(({number,id,title})=>({number,id,title,render:cell[axis](id)}))
 await shoot(axis,entries.map(e=>e.render))
 manifest[axis]={atlas:axis+'.webp',atlasSha256:createHash('sha256').update(readFileSync(new URL(axis+'.webp',dir))).digest('hex'),tileSize:TILE,grid:[COLUMNS,Math.ceil(entries.length/COLUMNS)],cells:entries}
}))
writeFileSync(manifestUrl,JSON.stringify(manifest,null,1)+'\n')
