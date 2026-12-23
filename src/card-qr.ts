import QRCode from 'qrcode'
export const PAPER_QR_PALETTE={ink:'#392b1f',background:'#f7f0e5'}
type QrPalette={ink:string,background:string}
const hex=(v:string,fallback:string)=>/^#[0-9a-f]{6}$/i.test(v)?v:fallback
const rgb=(v:string)=>[1,3,5].map(i=>parseInt(v.slice(i,i+2),16))
const luminance=(v:string)=>rgb(v).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((s,n,i)=>s+n*[.2126,.7152,.0722][i],0)
const contrast=(a:string,b:string)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05)
export function qrPigments(palette:QrPalette=PAPER_QR_PALETTE){
 const stock=hex(palette.background,PAPER_QR_PALETTE.background)
 const ink=hex(palette.ink,PAPER_QR_PALETTE.ink)
 const deepest=luminance(stock)>.179?'#0b0a09':'#fffdf9'
 return {stock,ink:contrast(stock,ink)>=7?ink:deepest}
}
/** Print modules in the card's own pigment. Four quiet modules
 * with a one-pixel feather along the outside edge merge the local scan-safe
 * region into the stock. No standalone white tile, border or shadow.
 * Dark stock uses reverse-polarity print; no URL data changes. */
export function drawCardQr(canvas:HTMLCanvasElement,value:string,size=420,palette:QrPalette=PAPER_QR_PALETTE){
 const qr=QRCode.create(value,{errorCorrectionLevel:'M'})
 const n=qr.modules.size,scale=Math.max(1,Math.floor(size/(n+8))),width=(n+8)*scale
 canvas.width=canvas.height=width
 const ctx=canvas.getContext('2d')
 if(!ctx)throw Error('Canvas unavailable')
 const {stock,ink}=qrPigments(palette)
 // Set the stock tone only in the mandatory quiet area and the gaps between
 // printed dots; a feathered outer pixel avoids the tile silhouette.
 ctx.fillStyle=stock
 ctx.fillRect(1,1,width-2,width-2)
 const [r,g,b]=rgb(stock)
 for(let i=0;i<1;i++){
  const a=.85
  ctx.fillStyle=`rgba(${r},${g},${b},${a})`
  ctx.fillRect(i,i,width-2*i,1);ctx.fillRect(i,width-i-1,width-2*i,1)
  ctx.fillRect(i,i+1,1,width-2*i-2);ctx.fillRect(width-i-1,i+1,1,width-2*i-2)
 }
 ctx.fillStyle=ink
 for(let row=0;row<n;row++)for(let col=0;col<n;col++)if(qr.modules.get(row,col))ctx.fillRect((col+4)*scale,(row+4)*scale,scale,scale)
}
