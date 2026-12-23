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

/** Draw only the outer paper tile around an unchanged QR bitmap. This mirrors
 * the HTML tile's thin charcoal outline and embossed white/stock edge. */
export function drawQrTileFrame(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,border=1){
 const b=Math.min(Math.max(.5,border),Math.min(w,h)/12)
 ctx.save()
 ctx.shadowColor='rgba(48,39,32,.22)';ctx.shadowBlur=b*2;ctx.shadowOffsetY=b*1.4
 ctx.fillStyle='#fff9f0';ctx.fillRect(x,y,w,h)
 ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0
 ctx.strokeStyle='#282420';ctx.lineWidth=b;ctx.strokeRect(x+b/2,y+b/2,w-b,h-b)
 ctx.fillStyle='#fffdf8';ctx.fillRect(x+b,y+b,w-2*b,b)
 ctx.fillStyle='#e7d8c5';ctx.fillRect(x+b,y+h-2*b,w-2*b,b)
 ctx.restore()
}
