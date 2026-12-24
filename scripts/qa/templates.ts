// Development-only. Draws one finished card, front above back, through the same
// code that makes a visitor's download, so a template shows exactly what they get.
import '../../src/card-copy.css'
import profile from '../../profile.json'
import type {Profile} from '../../src/config'
import {cardDownloadUrl} from '../../src/export-route'
import {renderCardFaces} from '../../src/download'
import {createPaperScene} from '../../src/scene'
import {loadAssets} from '../../src/assets/loader'
import {LOOK_COLUMNS} from '../../src/site/looks'
import type {TextFinish} from '../../src/text-finish'
import type {Locale} from '../../src/config'
type Template={material:string;theme:string;effect:string;textFinish:TextFinish;effectStrength?:number;locale:Locale}
const GAP=24,RADIUS=30
Object.assign(window,{async draw(site:string,look:Template,width:number,quality:number){
 // The code printed on the card leads to this very look on the live site.
 const href=cardDownloadUrl(site,look,profile as unknown as Profile,look.locale,look.textFinish,look.effectStrength??100)!
 const {front,rear,fallback}=await renderCardFaces(profile as unknown as Profile,href)
 if(fallback)throw Error('drawn without WebGL')
 const k=width/front.width,h=Math.round(front.height*k),canvas=document.createElement('canvas'),g=canvas.getContext('2d')!
 canvas.width=width;canvas.height=2*h+GAP;g.imageSmoothingQuality='high'
 for(const [i,face] of [front,rear].entries()){
  g.save();g.beginPath();g.roundRect(0,i*(h+GAP),width,h,RADIUS);g.clip();g.drawImage(face,0,i*(h+GAP),width,h);g.restore()
 }
 return canvas.toDataURL('image/webp',quality)
},
/** The front as it is before the words are printed, for the strip of looks in the showroom. */
async thumb(look:Template){
 const assets=await loadAssets(look),art=document.createElement('canvas'),work=document.createElement('div')
 if(assets.materialId!==look.material||assets.themeId!==look.theme||assets.effectId!==look.effect)throw Error('not loaded')
 work.style.cssText='position:fixed;left:0;top:0;width:900px;height:540px';art.style.cssText='display:block;width:900px;height:540px';work.append(art);document.body.append(work)
 const scene=createPaperScene(art,'front',{...assets,effectStrength:(look.effectStrength??100)/100},{width:900,height:540})
 if((assets.material&&!scene.renderedMaterial)||(assets.theme&&!scene.renderedTheme)||(assets.effect&&!scene.renderedEffect))throw Error('not drawn')
 await scene.prepare();scene.setMotion(false);scene.setActive(true)
 const canvas=document.createElement('canvas'),pen=canvas.getContext('2d')!,small=await createImageBitmap(scene.capture(),{resizeWidth:240,resizeHeight:144,resizeQuality:'high'})
 canvas.width=240;canvas.height=144;pen.drawImage(small,0,0);scene.dispose();work.remove()
 return canvas.toDataURL('image/png')
},
async sheet(pictures:string[]){
 const canvas=document.createElement('canvas'),pen=canvas.getContext('2d')!
 canvas.width=LOOK_COLUMNS*240;canvas.height=Math.ceil(pictures.length/LOOK_COLUMNS)*144
 for(const [i,src] of pictures.entries()){const image=new Image();image.src=src;await image.decode();pen.drawImage(image,i%LOOK_COLUMNS*240,Math.floor(i/LOOK_COLUMNS)*144)}
 return canvas.toDataURL('image/webp',.82)
}})
document.documentElement.dataset.ready='1'
