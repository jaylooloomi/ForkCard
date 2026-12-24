/** Physical print finishes, for the live card and for the exported picture.
 * Only the name and the headline are finished; small text always stays ink. */
export type FinishPalette={ink:string;accent:string;background:string}
type RGB=[number,number,number]
const clamp=(n:number)=>Math.max(0,Math.min(255,Math.round(n)))
function parse(value:string):RGB{
 const h=value.trim().match(/^#([0-9a-f]{6}|[0-9a-f]{3})$/i)
 if(h){const code=h[1]!.length===3?h[1]!.split('').map(x=>x+x).join(''):h[1]!;return [0,2,4].map(i=>parseInt(code.slice(i,i+2),16)) as RGB}
 const rgb=value.match(/^rgba?\(\s*([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)/)
 return rgb?[Number(rgb[1]),Number(rgb[2]),Number(rgb[3])]:[244,229,208]
}
export function mix(a:string,b:string,fraction:number){
 const x=parse(a),y=parse(b)
 return '#'+x.map((v,i)=>clamp(v*(1-fraction)+y[i]!*fraction).toString(16).padStart(2,'0')).join('')
}
const luminance=(color:string)=>parse(color).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i]!,0)
export function contrast(a:string,b:string){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
/** Foil takes the light of the room, but it has to be read on the stock it
 * lies on: on a pale card it shows its shadow side, on a dark one its bright
 * side, and only as much as this stock needs. */
function readable(color:string,palette:FinishPalette,least:number,side=palette.ink){
 for(const goal of [side,palette.ink])for(let f=0;f<=1.001;f+=.04){const c=mix(color,goal,f);if(contrast(c,palette.background)>=least)return c}
 return palette.ink
}
const foils:Record<string,{stops:readonly string[];dark:string;bright:string}>={
 'gold-foil':{stops:['#765221','#bb8737','#fff0a8','#c19345','#7e5524'],dark:'#3d2707',bright:'#fff3bd'},
 'silver-foil':{stops:['#565b63','#aeb4ba','#fdfefe','#a0a9b2','#535d67'],dark:'#22262c',bright:'#ffffff'},
 'copper-foil':{stops:['#713c2a','#bc7951','#ffe1b1','#b77b57','#743c2a'],dark:'#3f190d',bright:'#ffe6c8'},
 'rose-gold':{stops:['#713f43','#b9797c','#ffe3dd','#c8867c','#764047'],dark:'#451e25',bright:'#ffe9e4'}
}
export const FINISH_AT=[0,.29,.43,.57,1] as const
/** What a finish needs on this stock: the metal from edge to edge, or the one
 * colour of a relief, and the fine line that holds either to the card. */
export function finishStops(finish:string,palette:FinishPalette){
 const foil=foils[finish],pale=luminance(palette.ink)<luminance(palette.background)
 if(foil)return foil.stops.map((stop,i)=>readable(stop,palette,i===2?1.7:3.1,pale?foil.dark:foil.bright))
 if(finish==='spot-uv')return [.62,.44,.2,.56,.64].map((share,i)=>readable(mix(palette.background,palette.ink,share),palette,i===2?1.7:3.1))
 return null
}
export const reliefFill=(palette:FinishPalette)=>readable(mix(palette.background,palette.ink,.54),palette,3.4)
export const finishOutline=(palette:FinishPalette)=>mix(palette.background,palette.ink,.74)
/** The same colours for the stylesheet of the live card. */
export function finishVariables(finish:string,palette:FinishPalette):Record<string,string>{
 const stops=finishStops(finish,palette)
 return {
  '--finish-gradient':stops?`linear-gradient(120deg,${stops.map((stop,i)=>`${stop} ${FINISH_AT[i]!*100}%`).join(',')})`:'none',
  '--finish-relief-fill':reliefFill(palette),
  '--finish-outline':finishOutline(palette)
 }
}
function gradient(ctx:CanvasRenderingContext2D,finish:string,p:FinishPalette,x:number,y:number,w:number,h:number){
 const colors=finishStops(finish,p)
 if(!colors)return null
 const g=ctx.createLinearGradient(x,y,x+Math.max(1,w)*.82,y+Math.max(1,h))
 colors.forEach((c,i)=>g.addColorStop(FINISH_AT[i]!,c))
 return g
}
export function paintFinishedText(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,maxWidth:number,size:number,finish:string,palette:FinishPalette){
 ctx.save()
 const width=Math.max(1,Math.min(maxWidth,ctx.measureText(text).width))
 try{
  if(finish==='emboss'||finish==='deboss'){
   const raised=finish==='emboss',n=Math.max(.5,size*.018)
   const hi=mix(palette.background,'#ffffff',.52),lo=mix(palette.background,'#20180f',.55)
   ctx.fillStyle=raised?hi:lo;ctx.fillText(text,x-n,y-n,maxWidth)
   ctx.fillStyle=raised?lo:hi;ctx.fillText(text,x+n,y+n,maxWidth)
   ctx.fillStyle=reliefFill(palette);ctx.fillText(text,x,y,maxWidth)
  }else{
   // The light runs down over the letters, which stand on y.
   const g=gradient(ctx,finish,palette,x,y-size*.8,width,size)
   if(g){
    ctx.fillStyle=g;ctx.strokeStyle=finishOutline(palette);ctx.lineWidth=Math.max(.45,size*.022)
    ctx.strokeText(text,x,y,maxWidth);ctx.fillText(text,x,y,maxWidth)
   }else{ctx.fillStyle=palette.ink;ctx.fillText(text,x,y,maxWidth)}
  }
 }finally{ctx.restore()}
}
export function paintFinishedRule(ctx:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,finish:string,palette:FinishPalette){
 ctx.save()
 try{
  if(finish==='emboss'||finish==='deboss'){
   const raised=finish==='emboss',d=Math.max(.3,h*.34)
   ctx.fillStyle=mix(palette.background,raised?'#ffffff':'#20180f',.52);ctx.fillRect(x-d,y-d,w,h)
   ctx.fillStyle=mix(palette.background,raised?'#20180f':'#ffffff',.52);ctx.fillRect(x+d,y+d,w,h)
   ctx.fillStyle=reliefFill(palette)
  }else ctx.fillStyle=gradient(ctx,finish,palette,x,y,w,h)??palette.accent
  ctx.fillRect(x,y,w,h)
 }finally{ctx.restore()}
}
