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
/** Print modules in the card's own pigment. The four-module quiet area keeps
 * its inner modules solid and dissolves over the outer part, with rounded
 * corners, so the scan-safe region melts into the stock instead of reading as
 * a pasted tile. No standalone white tile, border or shadow.
 * Dark stock uses reverse-polarity print; no URL data changes. */
export function drawCardQr(canvas:HTMLCanvasElement,value:string,size=420,palette:QrPalette=PAPER_QR_PALETTE){
 const qr=QRCode.create(value,{errorCorrectionLevel:'M'})
 const n=qr.modules.size,scale=Math.max(1,Math.floor(size/(n+8))),width=(n+8)*scale
 canvas.width=canvas.height=width
 const ctx=canvas.getContext('2d')
 if(!ctx)throw Error('Canvas unavailable')
 const {stock,ink}=qrPigments(palette)
 // Every pixel is painted once: a solid core, straight feathered sides, then
 // the four rounded corners.
 const [r,g,b]=rgb(stock),feather=Math.max(2,Math.round(scale*1.5)),corner=Math.max(feather,Math.round(scale*3))
 const ramp=(d:number)=>{const t=Math.min(1,Math.max(0,d/feather));return t*t*(3-2*t)}
 const tone=(a:number)=>{ctx.fillStyle=a>.996?stock:`rgba(${r},${g},${b},${a.toFixed(3)})`}
 ctx.fillStyle=stock
 ctx.fillRect(corner,feather,width-2*corner,width-2*feather)
 ctx.fillRect(feather,corner,corner-feather,width-2*corner);ctx.fillRect(width-corner,corner,corner-feather,width-2*corner)
 for(let i=0;i<feather;i++){
  tone(ramp(i+.5));const run=width-2*corner
  ctx.fillRect(corner,i,run,1);ctx.fillRect(corner,width-i-1,run,1)
  ctx.fillRect(i,corner,1,run);ctx.fillRect(width-i-1,corner,1,run)
 }
 for(let y=0;y<corner;y++)for(let x=0;x<corner;x++){
  const a=ramp(corner-Math.hypot(corner-x-.5,corner-y-.5));if(a<=.004)continue
  tone(a);for(const px of [x,width-x-1])for(const py of [y,width-y-1])ctx.fillRect(px,py,1,1)
 }
 ctx.fillStyle=ink
 for(let row=0;row<n;row++)for(let col=0;col<n;col++)if(qr.modules.get(row,col))ctx.fillRect((col+4)*scale,(row+4)*scale,scale,scale)
}
