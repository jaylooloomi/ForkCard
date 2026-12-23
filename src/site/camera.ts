export type Box={left:number;top:number;width:number;height:number}
export type Fit={x:number;y:number;width:number;rotated:boolean}
/** The largest whole 5:3 card that fits a box. A rotated card stands on its
 * short side; `width` is always its long side. `at` says where it stands when
 * the box is wider than the card: .5 in the middle, 1 at the right edge. */
export function fitCard(box:Box,rotated:boolean,at=.5):Fit{
 const width=Math.max(1,rotated?Math.min(box.height,box.width*5/3):Math.min(box.width,box.height*5/3)),wide=rotated?width*.6:width
 return {x:box.left+(box.width-wide)*at+wide/2,y:box.top+box.height/2,width,rotated}
}
/** The card is laid out once, at the largest size any view needs, and then
 * only moved: changing its layout size would redraw both WebGL faces. */
export function cardTransform(fit:Fit,base:number){
 const n=(v:number)=>Number(v.toFixed(2))
 return `translate3d(${n(fit.x-base/2)}px,${n(fit.y-base*.3)}px,0) scale(${Number((fit.width/base).toFixed(4))}) rotate(${fit.rotated?90:0}deg)`
}
/** How the slab leans in the hand, in degrees. One spring per direction; it
 * asks for frames only while something still moves. */
export function createLean(apply:(x:number,y:number)=>void,request:(frame:(time:number)=>void)=>void){
 const axis=()=>({now:0,speed:0,goal:0})
 const x=axis(),y=axis()
 let running=false,last=0
 const settled=(a:typeof x)=>Math.abs(a.goal-a.now)<.02&&Math.abs(a.speed)<.05
 function step(time:number){
  const dt=Math.min(.032,Math.max(.001,(time-last)/1000));last=time
  for(const a of [x,y]){a.speed+=((a.goal-a.now)*62-a.speed*13.2)*dt;a.now+=a.speed*dt;if(settled(a)){a.now=a.goal;a.speed=0}}
  apply(x.now,y.now)
  running=!(settled(x)&&settled(y));if(running)request(step)
 }
 return {
  to(goalX:number,goalY:number,at=performance.now()){x.goal=goalX;y.goal=goalY;if(!running){running=true;last=at;request(step)}},
  set(goalX:number,goalY:number){x.goal=x.now=goalX;y.goal=y.now=goalY;x.speed=y.speed=0;apply(goalX,goalY)},
  /** A small push, for a new look being fitted. */
  nudge(speedX:number,speedY:number,at=performance.now()){x.speed+=speedX;y.speed+=speedY;if(!running){running=true;last=at;request(step)}},
  get moving(){return running}
 }
}
