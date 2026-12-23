/** Keeps slow GPUs fluid. Level 0 is full quality; a machine that keeps up never leaves it.
 * One governor serves every scene on the page, so a new look starts from what is already known. */
export const QUALITY=[
 {/** draw the miniature world every n-th frame */world:1,/** share of the full resolution */scale:1},
 {world:2,scale:1},
 {world:2,scale:.84},
 {world:3,scale:.7}
] as const
const LOWEST=QUALITY.length-1,SETTLE=20,WINDOW=45,SLOW=21,GAIN=.88,PATIENCE=8
export class FrameGovernor{
 level=0
 /** Scenes drawing right now. Both faces draw during a turn, which says nothing about one card. */
 active=0
 private last=0;private span=0;private skip=SETTLE;private times:number[]=[]
 private slow=SLOW;private full=0;private low=0;private good=0;private patience=PATIENCE;private raised=false;private probing=false;private helps=false
 get quality(){return QUALITY[this.level]!}
 /** The next frames belong to another look: keep the level, forget what the old one cost. */
 renew(){this.full=0;this.good=0;this.patience=PATIENCE;this.raised=this.probing=this.helps=false;this.restart(SETTLE)}
 /** Nothing is being animated; the coming gap is not a slow frame. */
 rest(){this.last=0}
 /** Report a displayed frame by its timestamp. */
 frame(now:number){
  const ms=this.last&&this.active===1?now-this.last:0;this.last=now
  if(ms<=0)return
  // A tab that was in the background.
  if(ms>2000)return this.restart(SETTLE)
  this.span+=ms
  if(this.skip>0){if(--this.skip===0||this.span>1500)this.restart(0);return}
  this.times.push(ms)
  if(this.times.length<WINDOW&&!(this.span>3000&&this.times.length>=8))return
  // Isolated stalls (a decode, a garbage collection) are not rendering cost.
  const kept=this.times.sort((a,b)=>a-b).slice(0,Math.ceil(this.times.length*.9)),mean=kept.reduce((s,v)=>s+v,0)/kept.length,before=this.level
  this.judge(mean);this.restart(this.level===before?0:SETTLE)
 }
 private restart(skip:number){this.skip=skip;this.span=0;this.times=[]}
 private judge(mean:number){
  if(mean<=SLOW)this.slow=SLOW
  if(this.probing){this.probing=false;this.compare(mean);return}
  if(this.level===0)this.full=mean
  if(mean<=this.slow){
   this.raised=false
   // Smooth for a while: whatever slowed it down may be over. Failed attempts make the next one rarer.
   if(this.level>0&&mean<=SLOW*.85&&++this.good>=this.patience){this.good=0;this.raised=true;this.level--}
   return
  }
  this.good=0
  if(this.raised){this.raised=false;this.patience*=2}
  if(this.level<LOWEST){this.level++;return}
  if(this.helps)return
  this.low=mean
  if(this.full)this.compare(this.full);else{this.probing=true;this.level=0}
 }
 /** Even the lowest level is slow. If it gains nothing, the limit is the display or a battery saver, not the GPU. */
 private compare(full:number){
  if(this.low>full*GAIN){this.slow=full*1.3;this.level=0}else{this.helps=true;this.level=LOWEST}
 }
}
