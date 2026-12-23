import { compositePlacement,type Pixels } from './showcase-photo.ts'
import { layouts,PHOTO_WIDTH,PHOTO_HEIGHT,SHOWCASE_WIDTH,SHOWCASE_HEIGHT,type ShowcasePreset } from './showcase-layouts.ts'
export {layouts,showcasePresets,SHOWCASE_WIDTH,SHOWCASE_HEIGHT,type ShowcasePreset} from './showcase-layouts.ts'
export {projectQuad,type Point,type Quad} from './showcase-photo.ts'
/** Same exact two card-export canvases before PNG stacking. The modest perimeter
 * crop removes only the live-view outer bevel to avoid a photograph of a card
 * showing a second, simulated edge; name, information, illustration, QR and
 * its quiet zone all remain in the central 97.2% x 95.8%. */
export const PRINT_INSET=Object.freeze({x:21,y:19})
export function renderPhotoPixels(front:Pixels,back:Pixels,photo:Pixels,preset:ShowcasePreset){
 if(front.width!==1500||front.height!==900||back.width!==1500||back.height!==900)throw Error('Showcase requires exact card faces')
 if(photo.width!==PHOTO_WIDTH||photo.height!==PHOTO_HEIGHT)throw Error('Incorrect photo template dimensions')
 const out={width:photo.width,height:photo.height,data:new Uint8ClampedArray(photo.data)}
 for(const entry of layouts[preset])compositePlacement(out,photo,entry.side===0?front:back,entry,PRINT_INSET)
 return out
}
export function renderShowcase(front:HTMLCanvasElement,back:HTMLCanvasElement,preset:ShowcasePreset,createCanvas=()=>document.createElement('canvas'),photo?:CanvasImageSource){
 if(!photo)throw Error('Original scene template unavailable')
 const native=createCanvas();native.width=PHOTO_WIDTH;native.height=PHOTO_HEIGHT
 const ctx=native.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Canvas unavailable')
 ctx.drawImage(photo,0,0,PHOTO_WIDTH,PHOTO_HEIGHT)
 const photoPixels=ctx.getImageData(0,0,PHOTO_WIDTH,PHOTO_HEIGHT)
 const frontCtx=front.getContext('2d'),backCtx=back.getContext('2d')
 if(!frontCtx||!backCtx)throw Error('Card pixels unavailable')
 const out=renderPhotoPixels(frontCtx.getImageData(0,0,front.width,front.height),backCtx.getImageData(0,0,back.width,back.height),photoPixels,preset)
 const result=ctx.createImageData(PHOTO_WIDTH,PHOTO_HEIGHT);result.data.set(out.data);ctx.putImageData(result,0,0)
 const canvas=createCanvas();canvas.width=SHOWCASE_WIDTH;canvas.height=SHOWCASE_HEIGHT
 const final=canvas.getContext('2d');if(!final)throw Error('Canvas unavailable')
 final.imageSmoothingEnabled=true;final.imageSmoothingQuality='high'
 final.drawImage(native,0,0,SHOWCASE_WIDTH,SHOWCASE_HEIGHT)
 return canvas
}
