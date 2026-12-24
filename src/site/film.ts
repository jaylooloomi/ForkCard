import { coast, createNotches, LIP, PITCH, strip, reel, rowStep, stripX, wall, wallFrames, type Frame, type Wall } from './film-layout.ts'
export type FilmEntry={id:string;number:number;title:string;plain:string}
type Tile={el:HTMLElement;entry:FilmEntry;now:Frame&{o:number};goal:Frame&{o:number};z:number}
type Hold={x:number;y:number;pos:number;far:number;stopped:boolean;trail:{x:number;time:number}[]}
/** How long the hand has to rest on a frame before the card puts it on. */
export const DWELL=500
/** A strip of sixty frames. All of them are always in sight; the one under the
 * hand opens. Browsing (`look`) and choosing (`wear`) are separate: nothing
 * about the card changes until a frame is chosen. A frame that is only
 * `passing` must not make anybody fetch anything. */
export function createFilm(host:HTMLElement,options:{
 paint:(tile:HTMLElement,entry:FilmEntry)=>void
 look:(entry:FilmEntry|null,passing:boolean)=>void
 wear:(entry:FilmEntry)=>void
 /** An upright page: the strip is a reel under the thumb. */
 compact:()=>boolean
 /** A small screen: the wall is taller than its place and scrolls. */
 rolls:()=>boolean
 calm:()=>boolean
}){
 host.setAttribute('role','listbox');host.tabIndex=0
 const tag=document.createElement('p');tag.className='film-tag';tag.setAttribute('data-follows','');tag.setAttribute('aria-hidden','true')
 const pin=document.createElement('i');pin.className='film-pin'
 host.append(tag,pin)
 let tiles:Tile[]=[],seen:Tile[]=[],at=0,worn='',spread=false,seek=false,grid:Wall|null=null,reeling=false,loop=0,last=0
 let W=0,H=0,side=0,tileWidth=1
 /** Where the reel stands, and where it is running to; a `free` run was
  * started by a finger and opens the frames it passes. */
 let pos=0,run:{to:number;tau:number;free:boolean}|null=null,dwell=0,over=false,lies=''
 let held:Hold|null=null
 const notch=createNotches()
 const wornAt=()=>seen.findIndex(tile=>tile.entry.id===worn)
 const home=()=>{at=pos=Math.max(0,wornAt());run=null}
 const wait=()=>{window.clearTimeout(dwell);dwell=0}
 /** The only place that reads the page, so that a moving film never does. */
 function measure(){
  W=host.clientWidth;H=host.clientHeight;side=parseFloat(getComputedStyle(host).paddingLeft)||0
  const el=tiles[0]?.el;if(el)tileWidth=parseFloat(getComputedStyle(el).width)||1
 }
 function aim(){
  const n=seen.length,compact=options.compact(),rolls=options.rolls(),named=host.dataset.kind==='finish'||seek
  grid=null
  let frames:Frame[]=[]
  if(n){
   // Print finishes are few and carry their names: on a phone they are always laid out.
   if(spread||seek||named&&compact){
    const room=rolls?H-2*LIP:H-12;grid=wall(n,tileWidth,W,room,rolls,named?rolls?41:28:0,side);frames=wallFrames(n,grid,tileWidth,rolls?-LIP:room,!rolls)
    if(rolls)host.style.setProperty('--wall',Math.ceil(grid.rows*grid.row+2*LIP)+'px')
    if(host.classList.contains('hot')&&frames[at])frames[at]={...frames[at],s:frames[at].s*(rolls?1.04:1.16)}
   }else frames=compact?reel(n,pos,tileWidth,W):strip(n,at,tileWidth,W)
  }
  reeling=compact&&!grid;if(!reeling)pos=at
  host.classList.toggle('spread',!!grid);host.classList.toggle('rolls',!!grid&&rolls);host.classList.toggle('named',named)
  // Names and rings inside a scaled frame are drawn larger by as much.
  if(named||grid)host.style.setProperty('--shrink',String(Number((grid?.s??frames[0]?.s??1).toFixed(3))))
  for(const tile of tiles)tile.goal.o=0
  seen.forEach((tile,k)=>{
   tile.goal={...frames[k]!,o:1}
   const z=100-Math.min(90,Math.abs(k-at));if(tile.z!==z){tile.z=z;tile.el.style.zIndex=String(z)}
   tile.el.classList.toggle('at',k===at)
  })
  const open=seen[at],mine=wornAt()
  // In a wall the chosen frame wears a ring; a line would touch the row below.
  pin.hidden=mine<0||!!grid;tag.hidden=!open||!!grid||compact
  if(!pin.hidden){
   const half=(k:number)=>tileWidth*seen[k]!.goal.s/2;let left=seen[mine]!.goal.x-half(mine),right=seen[mine]!.goal.x+half(mine)
   if(reeling||!rowStep(n,tileWidth,W)){
    if(mine<at)right=Math.min(right,seen[mine+1]!.goal.x-half(mine+1)-1)
    if(mine>at)left=Math.max(left,seen[mine-1]!.goal.x+half(mine-1)+1)
   }
   pin.style.transform=`translate3d(${left.toFixed(1)}px,0,0) scaleX(${(Math.max(3,right-left)/100).toFixed(3)})`
  }
  if(open){
   host.setAttribute('aria-activedescendant',open.el.id)
   if(!tag.hidden){
    tag.replaceChildren();const number=document.createElement('b');number.textContent=String(open.entry.number);tag.append(number,' ',open.entry.plain)
    tag.style.transform=`translate3d(${Math.max(0,Math.min(W-tag.offsetWidth,open.goal.x-tileWidth*open.goal.s/2)).toFixed(1)}px,0,0)`
   }
  }else host.removeAttribute('aria-activedescendant')
 }
 function place(tile:Tile){
  const {x,y,s,o}=tile.now
  tile.el.style.transform=`translate3d(${(x-tileWidth/2).toFixed(2)}px,${y.toFixed(2)}px,0) scale(${s.toFixed(4)})`
  tile.el.style.opacity=o.toFixed(2);tile.el.style.visibility=o<.02||reeling&&(x<-tileWidth||x>W+tileWidth)?'hidden':''
 }
 function step(time:number){
  const dt=Math.min(.1,Math.max(.001,(time-last)/1000)),calm=options.calm();last=time
  // While the reel runs or is held, the frames stand exactly where it is.
  const follow=reeling&&(!!held||!!run)
  let done=false
  if(run&&reeling&&!held){
   const gap=run.to-pos,by=Math.abs(gap)*(calm?1:1-Math.exp(-dt*1000/run.tau))
   // It slows down with the distance, but does not crawl the last few pixels.
   pos+=Math.sign(gap)*Math.min(Math.abs(gap),Math.max(by,dt*.6))
   if(Math.abs(run.to-pos)<.004){pos=run.to;done=run.free;run=null}
   else if(run.free)pass()
   if(done)pass()
   aim()
  }else if(!reeling)run=null
  const r=calm||follow?1:1-Math.exp(-dt*17);let busy=!!run
  for(const tile of tiles){
   const {now,goal}=tile;let moved=false
   for(const key of ['x','y','s','o'] as const){
    const gap=goal[key]-now[key]
    if(!gap)continue
    moved=true
    if(Math.abs(gap)<(key==='s'||key==='o'?.004:.2)||r===1)now[key]=goal[key];else{now[key]+=gap*r;busy=true}
   }
   if(moved)place(tile)
  }
  loop=busy?requestAnimationFrame(step):0
  if(done)settle()
 }
 function move(now=false){
  if(now){for(const tile of tiles){tile.now={...tile.goal};place(tile)}if(run)move()}
  else if(!loop){last=performance.now();loop=requestAnimationFrame(step)}
 }
 /** Opens the frame the reel is passing. */
 function pass(){
  const k=Math.max(0,Math.min(seen.length-1,Math.round(pos)))
  if(k!==at&&seen[k]){at=k;options.look(seen[k]!.entry,true)}
 }
 function look(k:number,passing=false){
  if(!seen.length)return
  wait();k=Math.max(0,Math.min(seen.length-1,k));host.classList.add('hot')
  if(k!==at){at=k;options.look(seen[at]!.entry,passing)}
  if(reeling)run={to:at,tau:80,free:false}
  aim();move()
 }
 /** The hand came to rest on a frame. If it stays, the card puts it on. */
 function settle(){
  const open=seen[at];if(!open)return
  if(open.entry.id===worn){rest();return}
  options.look(open.entry,false);dwell=window.setTimeout(()=>{dwell=0;wear()},DWELL)
 }
 /** Shows what is worn again. Where that was sifted out, an upright page names
  * the frame in the middle, because the name stands above it. */
 function tell(){options.look(wornAt()<0&&options.compact()&&!seek&&seen[at]?seen[at]!.entry:null,false)}
 function rest(){
  wait();host.classList.remove('hot');const mine=wornAt()
  if(mine>=0){at=mine;if(reeling)run={to:mine,tau:90,free:false}}
  tell();aim();move()
 }
 function wear(){wait();const open=seen[at];if(open)options.wear(open.entry)}
 /** The frame that would open right under the pointer. */
 function under(event:PointerEvent){
  const box=host.getBoundingClientRect(),x=event.clientX-box.left,y=event.clientY-box.top+host.scrollTop,n=seen.length
  if(grid){
   const column=Math.floor((x-grid.first)/grid.cell+.5),line=Math.floor((options.rolls()?y-LIP:y)/grid.row)
   return column<0||column>=grid.columns?at:Math.max(0,Math.min(n-1,line*grid.columns+column))
  }
  const beside=rowStep(n,tileWidth,box.width);if(beside)return Math.max(0,Math.min(n-1,Math.floor(x/beside)))
  let best=0,near=Infinity;for(let k=0;k<n;k++){const d=Math.abs(stripX(k,k,n,tileWidth,box.width)-x);if(d<near){near=d;best=k}}
  return best
 }
 /** The topmost frame that is actually visible under a finger. */
 function touched(event:PointerEvent){
  const x=event.clientX-host.getBoundingClientRect().left;let best=-1
  seen.forEach((tile,k)=>{if(Math.abs(x-tile.now.x)<=tileWidth*tile.now.s/2&&(best<0||tile.z>seen[best]!.z))best=k});return best
 }
 host.addEventListener('pointermove',event=>{
  const mouse=event.pointerType==='mouse'
  // A mouse that lies still does not take back what the wheel has opened.
  if(mouse){const spot=event.clientX+' '+event.clientY;if(over&&spot===lies)return;over=true;lies=spot}
  if(held){
   const far=held.far;held.far=Math.max(far,Math.abs(event.clientX-held.x),Math.abs(event.clientY-held.y))
   held.trail.push({x:event.clientX,time:event.timeStamp});while(held.trail.length>2&&event.timeStamp-held.trail[0]!.time>90)held.trail.shift()
   // From here on the reel sticks to the finger.
   if(far<8&&held.far>=8)held.x=event.clientX
  }
  if(grid){if(mouse)look(under(event))}
  else if(!reeling){if(mouse||held&&held.far>=8)look(under(event),!mouse)}
  else if(held&&held.far>=8){
   const next=held.pos-(event.clientX-held.x)/(tileWidth*PITCH),end=seen.length-1
   pos=next<0?next*.35:next>end?end+(next-end)*.35:next
   host.classList.add('hot');pass();aim();move()
  }
 })
 host.addEventListener('pointerleave',event=>{if(event.pointerType!=='mouse')return;over=false;if(!host.matches(':focus-visible')&&!held&&!run?.free)rest()})
 host.addEventListener('pointerdown',event=>{
  if(event.button!==0)return
  wait();held={x:event.clientX,y:event.clientY,pos,far:0,stopped:!!run?.free,trail:[{x:event.clientX,time:event.timeStamp}]}
  if(reeling)run=null
  if(!grid&&(reeling||event.pointerType!=='mouse'))host.setPointerCapture(event.pointerId)
 })
 host.addEventListener('pointerup',event=>{
  const press=held;held=null
  if(!press)return
  if(press.far<8&&!press.stopped){
   if(grid)look(under(event))
   else if(event.pointerType!=='mouse'||reeling){const k=touched(event);if(k>=0)look(k)}
   wear();return
  }
  if(grid)return // that was a scroll
  if(!reeling){if(event.pointerType==='mouse')wear();else settle();return}
  const from=press.trail[0]!,to=press.trail.at(-1)!,speed=event.timeStamp-to.time>100||to.time<=from.time?0:(to.x-from.x)/(to.time-from.time)
  run={...coast(pos,-speed/(tileWidth*PITCH),seen.length),free:true};move()
 })
 host.addEventListener('pointercancel',()=>{held=null;rest()})
 // Whoever leaves has not chosen: the page shows what the card wears again.
 host.addEventListener('blur',event=>{if(!held&&(event.relatedTarget||!over))rest()})
 // Screen readers press a frame without a pointer.
 host.addEventListener('click',event=>{
  if(event.detail)return
  const k=seen.findIndex(tile=>tile.el.contains(event.target as Node));if(k>=0){look(k);wear()}
 })
 host.addEventListener('dragstart',event=>event.preventDefault())
 host.addEventListener('wheel',event=>{
  if(grid||event.ctrlKey)return // a scroll of the wall, or a zoom of the page
  const d=(Math.abs(event.deltaX)>Math.abs(event.deltaY)?event.deltaX:event.deltaY)*(event.deltaMode===1?16:event.deltaMode===2?400:1)
  if(!d)return
  event.preventDefault();const by=notch(d,event.timeStamp);if(by)look(at+by)
 },{passive:false})
 host.addEventListener('keydown',event=>{
  const line=grid?.columns??10,by=({ArrowRight:1,ArrowLeft:-1,ArrowDown:line,ArrowUp:-line,PageDown:10,PageUp:-10,Home:-seen.length,End:seen.length} as Record<string,number>)[event.key]
  if(by!==undefined){event.preventDefault();look(at+by);reveal()}
  else if(event.key==='Enter'||event.key===' '){event.preventDefault();wear()}
  else if(event.key==='Tab')over=false // leaves by the keyboard, wherever the mouse lies
 })
 /** Brings the open frame to the middle of a wall that scrolls. */
 function reveal(smooth=true){
  if(!grid||!options.rolls()||!seen[at])return
  const top=LIP+grid.row*(Math.floor(at/grid.columns)+.5)-H/2
  host.scrollTo({top:Math.max(0,top),behavior:smooth&&!options.calm()?'smooth':'instant'})
 }
 /** Another arrangement of the same frames. */
 function arrange(){
  const before=host.classList.contains('rolls')
  wait();host.classList.remove('hot');host.scrollTop=0;home();tell();measure();aim()
  move(before||host.classList.contains('rolls'));reveal(false)
 }
 new ResizeObserver(()=>{if(host.clientWidth!==W||host.clientHeight!==H){measure();aim();move(true)}}).observe(host)
 return {
  /** A new roll of film: other entries, or the same ones in another language. */
  load(entries:FilmEntry[],chosen:string,kind:string){
   for(const tile of tiles)tile.el.remove()
   wait();held=null;worn=chosen;host.dataset.kind=kind;host.classList.remove('hot');host.scrollTop=0
   tiles=entries.map(entry=>{
    const el=document.createElement('div');el.className='tile';el.id=`frame-${kind}-${entry.id}`;el.setAttribute('role','option')
    el.setAttribute('aria-label',entry.title===entry.plain?`${entry.number} ${entry.plain}`:`${entry.number} ${entry.title}, ${entry.plain}`);el.setAttribute('aria-selected',String(entry.id===chosen))
    options.paint(el,entry);host.append(el)
    return {el,entry,now:{x:0,y:0,s:1,o:0},goal:{x:0,y:0,s:1,o:1},z:-1}
   })
   seen=tiles;home();measure();aim();move(true);reveal(false)
  },
  sift(keep:(entry:FilmEntry)=>boolean){
   seen=tiles.filter(tile=>keep(tile.entry));for(const tile of tiles)tile.el.toggleAttribute('hidden',!seen.includes(tile))
   wait();host.classList.remove('hot');home();host.scrollTop=0;tell();aim();move();return seen.length
  },
  setWorn(id:string){
   wait();worn=id;for(const tile of tiles)tile.el.setAttribute('aria-selected',String(tile.entry.id===id))
   // Under a mouse the frame stays open; a finger has already left.
   if(!over)host.classList.remove('hot')
   const mine=wornAt();if(!over&&mine>=0&&mine!==at){at=mine;if(reeling)run={to:mine,tau:90,free:false}}
   aim();move()
  },
  /** The same frames, drawn again: another stock under the print. */
  repaint(){for(const tile of tiles)options.paint(tile.el,tile.entry)},
  setSpread(value:boolean){spread=value;arrange()},
  /** Looking for a name on an upright page: a wall with the names written on it. */
  setSeek(value:boolean){seek=value;arrange()},
  refresh(){measure();aim();move(true)},
  /** Puts on the frame the hand rests on, if it was about to be. */
  take(){if(dwell)wear()},
  wear,
  /** The frame that is open, and how many there are to look through. */
  get open(){return seen[at]?.entry},
  get count(){return tiles.length}
 }
}
