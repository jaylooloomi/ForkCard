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
/** How far one frame of the reel is from the next, as a part of its width. */
export const PITCH=.62
/** On an upright page the open frame stays in the middle and the strip runs
 * under the thumb, evenly, so that it can follow a finger exactly. `pos` may
 * stand between two frames. */
export function reel(count:number,pos:number,tile:number,width:number):Frame[]{
 return Array.from({length:count},(_,k)=>{const d=k-pos;return {x:width/2+tile*PITCH*d,y:0,s:1+.18*Math.exp(-d*d*1.1)}})
}
/** Where a reel let go at `speed` (frames per ms) comes to rest, always on a
 * frame, and how softly: it leaves the hand with the speed the hand had. */
export function coast(pos:number,speed:number,count:number){
 const to=Math.max(0,Math.min(count-1,Math.round(pos+speed*340)))
 return {to,tau:Math.abs(speed)>.0004?Math.max(80,Math.min(420,(to-pos)/speed)):90}
}
/** Turns a wheel or a trackpad into single frames: one per 50 px of travel and
 * at most one per event, so a notch is one frame and a light stroke is a few. */
export function createNotches(){
 let sum=0,last=-Infinity
 return (delta:number,time:number)=>{
  if(time-last>150||sum*delta<0)sum=0
  last=time;sum+=delta
  if(Math.abs(sum)<50)return 0
  const by=Math.sign(sum);sum=Math.abs(delta)>=50?0:sum-by*50;return by
 }
}
/** Space above and below a wall that scrolls: its edges are faded. */
export const LIP=16
/** All of them laid out, none hidden, as large as they go. On a phone the wall
 * is taller than the page and scrolls. `head` is room for a name with each,
 * `side` the margin of the page inside the film. */
export function wall(count:number,tile:number,width:number,height:number,rolls:boolean,head=0,side=rolls?20:0):Wall{
 const gap=rolls?10:12,room=width-side*2,high=tile*7/9
 const fit=(n:number)=>Math.min(1,((room+gap)/n-gap)/tile)
 let columns=1,s=0
 if(rolls&&head){
  // As few in a row as still show all of them at once; else as many as can be read.
  const most=Math.min(count,Math.max(count<=8?4:room<300?2:3,Math.floor(room/110)));columns=Math.min(2,most)
  while(columns<most&&Math.ceil(count/columns)*(high*fit(columns)+gap+head)>height)columns++
  s=fit(columns)
 }else if(rolls){columns=Math.min(count,Math.max(4,Math.floor(room/104)));s=fit(columns)}
 else for(let n=1;n<=count;n++){
  const size=Math.min(1,((room+gap)/n-gap)/tile,((height+gap)/Math.ceil(count/n)-gap-head)/high)
  if(size>=s){s=size;columns=n}
 }
 const rows=Math.ceil(count/columns),cell=rows>1?(room-tile*s)/(columns-1||1):tile*s+gap
 return {columns,rows,cell,row:high*s+gap+head,first:side+tile*s/2,head,s}
}
/** `base` is where the bottom edge of an unmoved frame stands; the names are
 * written above the frames, or below them. */
export function wallFrames(count:number,grid:Wall,tile:number,base:number,above=true):Frame[]{
 return Array.from({length:count},(_,k)=>({x:grid.first+grid.cell*(k%grid.columns),y:grid.row*Math.floor(k/grid.columns)+(above?grid.head:0)+tile*7/9*grid.s-base,s:grid.s}))
}
