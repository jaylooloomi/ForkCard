/** Shared physical print finish painter for export and live page-curl capture.
 * The CSS counterpart uses the same stops. Small body text always remains ink. */
export type FinishPalette={ink:string;accent:string;background:string}
type RGB=[number,number,number]
const clamp=(n:number)=>Math.max(0,Math.min(255,Math.round(n)))
function parse(value:string):RGB{
 const h=value.trim().match(/^#([0-9a-f]{6}|[0-9a-f]{3})$/i)
 if(h){const code=h[1].length===3?h[1].split('').map(x=>x+x).join(''):h[1];return [0,2,4].map(i=>parseInt(code.slice(i,i+2),16)) as RGB}
 const rgb=value.match(/^rgba?\(\s*([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)/)
 return rgb?[Number(rgb[1]),Number(rgb[2]),Number(rgb[3])]:[244,229,208]
}
function mix(a:string,b:string,fraction:number){
 const x=parse(a),y=parse(b)
 return '#'+x.map((v,i)=>clamp(v*(1-fraction)+y[i]*fraction).toString(16).padStart(2,'0')).join('')
}
const foilStops:Record<string,readonly string[]>={
 'gold-foil':['#765221','#bb8737','#fff0a8','#c19345','#7e5524'],
 'silver-foil':['#565b63','#aeb4ba','#fdfefe','#a0a9b2','#535d67'],
 'copper-foil':['#713c2a','#bc7951','#ffe1b1','#b77b57','#743c2a'],
 'rose-gold':['#713f43','#b9797c','#ffe3dd','#c8867c','#764047']
}
export function finishStops(finish:string,palette:FinishPalette){
 if(foilStops[finish])return foilStops[finish]
 if(finish==='spot-uv')return [mix(palette.background,palette.ink,.50),mix(palette.background,palette.ink,.20),mix(palette.background,'#ffffff',.72),mix(palette.background,palette.ink,.44),mix(palette.background,palette.ink,.52)]
 return null
}
function gradient(ctx:CanvasRenderingContext2D,finish:string,p:FinishPalette,x:number,y:number,w:number,h:number){
 const colors=finishStops(finish,p)
 if(!colors)return null
 const g=ctx.createLinearGradient(x,y,x+Math.max(1,w)*.82,y+Math.max(1,h))
 const a=[0,.29,.43,.57,1]
 colors.forEach((c,i)=>g.addColorStop(a[i],c))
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
   ctx.fillStyle=mix(palette.background,palette.ink,.54);ctx.fillText(text,x,y,maxWidth)
  }else{
   const g=gradient(ctx,finish,palette,x,y,width,size)
   if(g){
    ctx.fillStyle=g;ctx.strokeStyle=mix(palette.background,palette.ink,.67);ctx.lineWidth=Math.max(.45,size*.022)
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
   ctx.fillStyle=mix(palette.background,palette.ink,.30)
  }else ctx.fillStyle=gradient(ctx,finish,palette,x,y,w,h)??palette.accent
  ctx.fillRect(x,y,w,h)
 }finally{ctx.restore()}
}
