// Development-only. Draws one finished card, front above back, through the same
// code that makes a visitor's download, so a template shows exactly what they get.
import '../../src/card-copy.css'
import profile from '../../profile.json'
import type {Profile} from '../../src/config'
import {cardDownloadUrl} from '../../src/export-route'
import {renderCardFaces} from '../../src/download'
import type {TextFinish} from '../../src/text-finish'
import type {Locale} from '../../src/config'
type Template={material:string;theme:string;effect:string;textFinish:TextFinish;locale:Locale}
const GAP=24,RADIUS=30
Object.assign(window,{async draw(site:string,look:Template,width:number,quality:number){
 // The code printed on the card leads to this very look on the live site.
 const href=cardDownloadUrl(site,look,profile as unknown as Profile,look.locale,look.textFinish)!
 const {front,rear,fallback}=await renderCardFaces(profile as unknown as Profile,href)
 if(fallback)throw Error('drawn without WebGL')
 const k=width/front.width,h=Math.round(front.height*k),canvas=document.createElement('canvas'),g=canvas.getContext('2d')!
 canvas.width=width;canvas.height=2*h+GAP;g.imageSmoothingQuality='high'
 for(const [i,face] of [front,rear].entries()){
  g.save();g.beginPath();g.roundRect(0,i*(h+GAP),width,h,RADIUS);g.clip();g.drawImage(face,0,i*(h+GAP),width,h);g.restore()
 }
 return canvas.toDataURL('image/webp',quality)
}})
document.documentElement.dataset.ready='1'
