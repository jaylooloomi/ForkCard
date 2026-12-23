/** Where the fifty frames of the filmstrip stand. Pure numbers: x is the
 * centre of a frame, y its bottom edge above (-) the baseline, s its scale. */
export type Frame={x:number;y:number;s:number}
/** `first` is the centre of the first column. */
export type Wall={columns:number;rows:number;cell:number;row:number;first:number;head:number;s:number}
export const FOCAL=1.26
/** Every frame keeps a visible slice; the frames around the open one make room. */
export function stripX(k:number,at:number,count:number,tile:number,width:number){
 const spread=(j:number)=>j+7.2*Math.tanh((j-at)/1.7),from=spread(0),to=spread(count-1),pad=tile*.5
 const left=Math.exp(-(at*at)*.8),right=Math.exp(-((count-1-at)**2)*.8)
 return pad*(1+(FOCAL-1)*left)+(width-pad*2-pad*(FOCAL-1)*(left+right))*(spread(k)-from)/(to-from||1)
}
/** Few enough to lie side by side without overlap: the distance between them. */
export function rowStep(count:number,tile:number,width:number){
 return count*(tile+14)-14<=width?tile+14:count<=10?width/count:0
}
export function strip(count:number,at:number,tile:number,width:number):Frame[]{
 const step=rowStep(count,tile,width)
 return Array.from({length:count},(_,k)=>{
  if(step){const s=Math.min(1,(step-14)/tile);return {x:tile*s/2+(step+(count>1&&step<tile+14?14/(count-1):0))*k,y:0,s}}
  return {x:stripX(k,at,count,tile,width),y:0,s:1+(FOCAL-1)*Math.exp(-((k-at)**2)*.8)}
 })
}
/** On a phone the open frame stays in the middle and the strip runs under the thumb. */
export function reel(count:number,at:number,tile:number,width:number):Frame[]{
 const spread=count<4?tile*.5:tile*.52
 return Array.from({length:count},(_,k)=>{const d=k-at;return {x:width/2+tile*.16*d+spread*Math.tanh(d/1.15),y:0,s:1+.18*Math.exp(-d*d*1.1)}})
}
/** All of them laid out, none hidden, as large as they go. On a phone the wall
 * is taller than the page and scrolls. `head` is room for a name above each. */
export function wall(count:number,tile:number,width:number,height:number,compact:boolean,head=0):Wall{
 const gap=compact?8:12,side=compact?20:0,room=width-side*2,high=tile*7/9
 let columns=1,s=0
 if(compact){columns=Math.min(count,Math.max(head?3:4,Math.floor(room/(head?150:112))));s=Math.min(1,((room+gap)/columns-gap)/tile)}
 else for(let n=1;n<=count;n++){
  const size=Math.min(1,((room+gap)/n-gap)/tile,((height+gap)/Math.ceil(count/n)-gap-head)/high)
  if(size>=s){s=size;columns=n}
 }
 const rows=Math.ceil(count/columns),cell=rows>1?(room-tile*s)/(columns-1||1):tile*s+gap
 return {columns,rows,cell,row:high*s+gap+head,first:side+tile*s/2,head,s}
}
/** `base` is where the bottom edge of an unmoved frame stands. */
export function wallFrames(count:number,grid:Wall,tile:number,base:number):Frame[]{
 return Array.from({length:count},(_,k)=>({x:grid.first+grid.cell*(k%grid.columns),y:grid.row*Math.floor(k/grid.columns)+grid.head+tile*7/9*grid.s-base,s:grid.s}))
}
