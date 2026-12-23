import QRCode from 'qrcode'
/** Draw integer-sized modules with a 4-module quiet zone, not blurred QR scaling. */
export function drawCardQr(canvas:HTMLCanvasElement,value:string,size=320){
 const qr=QRCode.create(value,{errorCorrectionLevel:'M'})
 const n=qr.modules.size,scale=Math.max(1,Math.floor(size/(n+8))),width=(n+8)*scale
 canvas.width=canvas.height=width
 const ctx=canvas.getContext('2d')
 if(!ctx)throw Error('Canvas unavailable')
 ctx.fillStyle='#fff9f0';ctx.fillRect(0,0,width,width)
 ctx.fillStyle='#392b1f'
 for(let row=0;row<n;row++)for(let col=0;col<n;col++)if(qr.modules.get(row,col))ctx.fillRect((col+4)*scale,(row+4)*scale,scale,scale)
}
