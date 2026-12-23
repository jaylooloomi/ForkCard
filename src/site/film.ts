import { strip, reel, rowStep, stripX, wall, wallFrames, type Frame, type Wall } from './film-layout.ts'
export type FilmEntry={id:string;number:number;title:string;plain:string}
type Tile={el:HTMLElement;entry:FilmEntry;now:Frame&{o:number};goal:Frame&{o:number};z:number;fresh:boolean}
/** A strip of fifty frames. All of them are always in sight; the one under the
 * hand opens. Browsing (`look`) and choosing (`wear`) are separate: nothing
 * about the card changes until a frame is chosen. */
export function createFilm(host:HTMLElement,options:{
 paint:(tile:HTMLElement,entry:FilmEntry)=>void
 look:(entry:FilmEntry|null)=>void
 wear:(entry:FilmEntry)=>void
 compact:()=>boolean
 calm:()=>boolean
}){
 host.setAttribute('role','listbox');host.tabIndex=0
 const tag=document.createElement('p');tag.className='film-tag';tag.setAttribute('aria-hidden','true')
 const pin=document.createElement('i');pin.className='film-pin'
 host.append(tag,pin)
 let tiles:Tile[]=[],seen:Tile[]=[],at=0,worn='',spread=false,grid:Wall|null=null,tileWidth=1,loop=0,last=0
 let held:{x:number;y:number;at:number;far:number}|null=null
 const wornAt=()=>seen.findIndex(tile=>tile.entry.id===worn)
 function measure(){const el=tiles[0]?.el;if(el)tileWidth=parseFloat(getComputedStyle(el).width)||1}
 function aim(){
  const W=host.clientWidth,H=host.clientHeight,n=seen.length,compact=options.compact(),named=host.dataset.kind==='finish'
  grid=null
  let frames:Frame[]=[]
  if(n){
   // Print finishes are few and carry their names: on a phone they are always laid out.
   if(spread||named&&compact){
    const room=H-12;grid=wall(n,tileWidth,W,room,compact,named?28:0);frames=wallFrames(n,grid,tileWidth,compact?0:room)
    host.style.setProperty('--wall',grid.rows*grid.row+12+'px')
    if(host.classList.contains('hot')&&frames[at])frames[at]={...frames[at],s:frames[at].s*(compact?1.06:1.16)}
   }else frames=compact&&n>3?reel(n,at,tileWidth,W):strip(n,at,tileWidth,W)
  }
  host.classList.toggle('spread',!!grid)
  // Names inside a scaled frame are written larger by as much.
  if(named)host.style.setProperty('--shrink',String(Number((grid?.s??frames[0]?.s??1).toFixed(3))))
  for(const tile of tiles)tile.goal.o=0
  seen.forEach((tile,k)=>{
   tile.goal={...frames[k]!,o:1}
   const z=100-Math.min(90,Math.abs(k-at));if(tile.z!==z){tile.z=z;tile.el.style.zIndex=String(z)}
   tile.el.classList.toggle('at',k===at)
  })
  const open=seen[at],mine=wornAt()
  pin.hidden=mine<0;tag.hidden=!open||!!grid
  if(mine>=0){
   const half=(k:number)=>tileWidth*seen[k]!.goal.s/2;let left=seen[mine]!.goal.x-half(mine),right=seen[mine]!.goal.x+half(mine)
   if(!grid&&!rowStep(n,tileWidth,W)&&mine<at)right=Math.min(right,seen[mine+1]!.goal.x-half(mine+1)-1)
   if(!grid&&!rowStep(n,tileWidth,W)&&mine>at)left=Math.max(left,seen[mine-1]!.goal.x+half(mine-1)+1)
   pin.style.transform=`translate3d(${left.toFixed(1)}px,${grid?(seen[mine]!.goal.y+4).toFixed(1):0}px,0) scaleX(${(Math.max(3,right-left)/100).toFixed(3)})`
  }
  if(open){
   host.setAttribute('aria-activedescendant',open.el.id)
   tag.replaceChildren();const number=document.createElement('b');number.textContent=String(open.entry.number);tag.append(number,' ',open.entry.plain)
   if(!grid)tag.style.transform=`translate3d(${Math.max(0,Math.min(W-tag.offsetWidth,open.goal.x-tileWidth*open.goal.s/2)).toFixed(1)}px,0,0)`
  }else host.removeAttribute('aria-activedescendant')
 }
 function place(tile:Tile){
  const {x,y,s,o}=tile.now
  tile.el.style.transform=`translate3d(${(x-tileWidth/2).toFixed(2)}px,${y.toFixed(2)}px,0) scale(${s.toFixed(4)})`
  tile.el.style.opacity=o.toFixed(2);tile.el.style.visibility=o<.02?'hidden':''
 }
 function step(time:number){
  const dt=Math.min(.05,Math.max(.001,(time-last)/1000));last=time
  const r=options.calm()?1:1-Math.exp(-dt*17);let busy=false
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
 }
 function move(now=false){
  if(now){cancelAnimationFrame(loop);loop=0;for(const tile of tiles){tile.now={...tile.goal};place(tile)}}
  else if(!loop){last=performance.now();loop=requestAnimationFrame(step)}
 }
 function look(k:number,tell=true){
  if(!seen.length)return
  k=Math.max(0,Math.min(seen.length-1,k));host.classList.add('hot')
  if(k!==at){at=k;if(tell)options.look(seen[at]!.entry)}
  aim();move()
 }
 function rest(){
  host.classList.remove('hot');const mine=wornAt();if(mine>=0)at=mine
  options.look(null);aim();move()
 }
 function wear(){const open=seen[at];if(open)options.wear(open.entry)}
 /** The frame that would open right under the pointer. */
 function under(event:PointerEvent){
  const box=host.getBoundingClientRect(),x=event.clientX-box.left,y=event.clientY-box.top+host.scrollTop,n=seen.length
  if(grid){
   const column=Math.floor((x-grid.first)/grid.cell+.5),line=Math.floor(y/grid.row)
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
  const mouse=event.pointerType==='mouse',d=held?event.clientX-held.x:0
  if(held)held.far=Math.max(held.far,Math.abs(d),Math.abs(event.clientY-held.y))
  if(grid){if(mouse)look(under(event))}
  else if(!options.compact()){if(mouse||held&&held.far>=8)look(under(event))}
  else if(held&&held.far>=8)look(Math.round(held.at-d/(host.clientWidth/14)))
 })
 host.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse'&&!host.matches(':focus-visible'))rest()})
 host.addEventListener('pointerdown',event=>{
  if(event.button!==0)return
  held={x:event.clientX,y:event.clientY,at,far:0};if(event.pointerType!=='mouse'&&!grid)host.setPointerCapture(event.pointerId)
 })
 host.addEventListener('pointerup',event=>{
  const press=held;held=null
  if(!press)return
  if(press.far<8){
   if(grid)look(under(event))
   else if(event.pointerType!=='mouse'||options.compact()){const k=touched(event);if(k>=0)look(k)}
  }else if(grid)return // that was a scroll
  wear()
 })
 host.addEventListener('pointercancel',()=>{held=null})
 // Screen readers press a frame without a pointer.
 host.addEventListener('click',event=>{
  if(event.detail)return
  const k=seen.findIndex(tile=>tile.el.contains(event.target as Node));if(k>=0){look(k);wear()}
 })
 host.addEventListener('dragstart',event=>event.preventDefault())
 host.addEventListener('wheel',event=>{
  if(grid)return
  const d=Math.abs(event.deltaX)>Math.abs(event.deltaY)?event.deltaX:event.deltaY
  if(d){event.preventDefault();look(at+Math.sign(d))}
 },{passive:false})
 host.addEventListener('keydown',event=>{
  const line=grid?.columns??10,by=({ArrowRight:1,ArrowLeft:-1,ArrowDown:line,ArrowUp:-line,PageDown:10,PageUp:-10,Home:-seen.length,End:seen.length} as Record<string,number>)[event.key]
  if(by!==undefined){event.preventDefault();look(at+by);reveal()}
  else if(event.key==='Enter'||event.key===' '){event.preventDefault();wear()}
 })
 function reveal(){if(grid&&options.compact()&&seen[at])host.scrollTo({top:Math.max(0,grid.row*(Math.floor(at/grid.columns)-1.5)),behavior:options.calm()?'instant':'smooth'})}
 new ResizeObserver(()=>{measure();aim();move(true)}).observe(host)
 return {
  /** A new roll of film: other entries, or the same ones in another language. */
  load(entries:FilmEntry[],chosen:string,kind:string){
   for(const tile of tiles)tile.el.remove()
   worn=chosen;host.dataset.kind=kind;host.classList.remove('hot')
   tiles=entries.map(entry=>{
    const el=document.createElement('div');el.className='tile';el.id=`frame-${kind}-${entry.id}`;el.setAttribute('role','option')
    el.setAttribute('aria-label',entry.title===entry.plain?`${entry.number} ${entry.plain}`:`${entry.number} ${entry.title}, ${entry.plain}`);el.setAttribute('aria-selected',String(entry.id===chosen))
    options.paint(el,entry);host.append(el)
    return {el,entry,now:{x:0,y:0,s:1,o:0},goal:{x:0,y:0,s:1,o:1},z:-1,fresh:true}
   })
   measure();seen=tiles;at=Math.max(0,wornAt());aim();move(true)
  },
  sift(keep:(entry:FilmEntry)=>boolean){
   seen=tiles.filter(tile=>keep(tile.entry));for(const tile of tiles)tile.el.toggleAttribute('hidden',!seen.includes(tile))
   at=Math.max(0,wornAt());host.scrollTop=0;aim();move();return seen.length
  },
  setWorn(id:string){
   worn=id;for(const tile of tiles)tile.el.setAttribute('aria-selected',String(tile.entry.id===id))
   if(!host.classList.contains('hot'))at=Math.max(0,wornAt());aim();move()
  },
  setSpread(value:boolean){spread=value;host.classList.remove('hot');host.scrollTop=0;at=Math.max(0,wornAt());aim();move();reveal()},
  refresh(){measure();aim();move(true)},
  wornTile:()=>tiles.find(tile=>tile.entry.id===worn)?.el??null,
  get count(){return seen.length}
 }
}
