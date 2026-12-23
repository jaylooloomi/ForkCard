/** Both original faces remain pixel-exact 1500×900 landscape images.
 * The album/share artifact is one 1500×1800 PNG, front above back. */
export function stackCardFaces(
 front:HTMLCanvasElement,back:HTMLCanvasElement,
 createCanvas:()=>HTMLCanvasElement=()=>document.createElement('canvas')
){
 if(front.width!==1500||front.height!==900||back.width!==1500||back.height!==900)
   throw Error('Card export faces must be 1500 × 900')
 const c=createCanvas();c.width=1500;c.height=1800
 const ctx=c.getContext('2d');if(!ctx)throw Error('Canvas unavailable')
 // No resampling, extra separator pixels or rounded card cropping.
 ctx.imageSmoothingEnabled=false
 ctx.drawImage(front,0,0);ctx.drawImage(back,0,900)
 return c
}
