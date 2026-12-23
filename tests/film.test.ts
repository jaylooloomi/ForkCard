import test from 'node:test'
import assert from 'node:assert/strict'
import {createFilm,DWELL,type FilmEntry} from '../src/site/film.ts'
import {coast,createNotches,PITCH,reel,wall,wallFrames} from '../src/site/film-layout.ts'
/** Just enough of a page to run the real film in: elements that keep what they
 * are given, listeners, timers and frames that move on when the test says so. */
class Node{
 children:Node[]=[];parent:Node|null=null;dataset:Record<string,string>={};className='';textContent='';id='';tabIndex=0;hidden=false;scrollTop=0;offsetWidth=60
 attributes=new Map<string,string>();heard=new Map<string,((event:unknown)=>void)[]>();names=new Set<string>();focusVisible=false
 style:Record<string,unknown>={setProperty(name:string,value:string){this[name]=value}}
 classList={add:(n:string)=>{this.names.add(n)},remove:(n:string)=>{this.names.delete(n)},contains:(n:string)=>this.names.has(n),toggle:(n:string,on:boolean)=>{if(on)this.names.add(n);else this.names.delete(n)}}
 clientWidth=0;clientHeight=0
 setAttribute(n:string,v:string){this.attributes.set(n,v)}removeAttribute(n:string){this.attributes.delete(n)}toggleAttribute(n:string,on:boolean){if(on)this.attributes.set(n,'');else this.attributes.delete(n)}
 append(...nodes:(Node|string)[]){for(const node of nodes)if(node instanceof Node){node.parent=this;this.children.push(node)}}
 replaceChildren(){this.children=[]}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(node=>node!==this)}
 contains(node:Node){return node===this||this.children.includes(node)}
 matches(){return this.focusVisible}
 addEventListener(type:string,listener:(event:unknown)=>void){this.heard.set(type,[...this.heard.get(type)??[],listener])}
 getBoundingClientRect(){return {left:0,top:0,width:this.clientWidth,height:this.clientHeight}}
 setPointerCapture(){}scrollTo({top}:{top:number}){this.scrollTop=top}
 fire(type:string,event:Record<string,unknown>={}){let kept=true;for(const listener of this.heard.get(type)??[])listener({button:0,pointerId:1,pointerType:'touch',detail:1,deltaX:0,deltaY:0,deltaMode:0,ctrlKey:false,target:this,relatedTarget:null,timeStamp:clock,clientX:0,clientY:100,preventDefault(){kept=false},...event});return kept}
}
let clock=0,timers:{at:number;run:()=>void;id:number}[]=[],frames:((time:number)=>void)[]=[],ids=0
const page=globalThis as unknown as Record<string,unknown>
page.window={setTimeout:(run:()=>void,wait:number)=>{timers.push({at:clock+wait,run,id:++ids});return ids},clearTimeout:(id:number)=>{timers=timers.filter(timer=>timer.id!==id)}}
page.document={createElement:()=>new Node()};page.getComputedStyle=(node:Node)=>({width:'200px',paddingLeft:'20px',node})
page.requestAnimationFrame=(run:(time:number)=>void)=>{frames.push(run);return frames.length};page.ResizeObserver=class{observe(){}}
Object.defineProperty(globalThis,'performance',{value:{now:()=>clock},configurable:true})
function pass(ms:number){for(const end=clock+ms;clock<end;){clock+=10;const due=frames;frames=[];for(const run of due)run(clock);for(const timer of timers.filter(timer=>timer.at<=clock)){timers=timers.filter(other=>other!==timer);timer.run()}}}
const works:FilmEntry[]=Array.from({length:50},(_,i)=>({id:'w'+i,number:i+1,title:'Title '+i,plain:'work '+i}))
function set({compact=true,worn='w10'}={}){
 clock=0;timers=[];frames=[]
 const host=new Node();host.clientWidth=compact?390:1300;host.clientHeight=260
 const looks:{id:string|null;passing:boolean}[]=[],wears:string[]=[]
 const film=createFilm(host as unknown as HTMLElement,{paint(){},look:(entry,passing)=>looks.push({id:entry?.id??null,passing}),wear:entry=>{wears.push(entry.id);film.setWorn(entry.id)},compact:()=>compact,rolls:()=>compact,calm:()=>false})
 film.load(works,worn,'themes')
 const tiles=host.children.filter(node=>node.id.startsWith('frame-')),centre=(k:number)=>Number(/translate3d\((-?[\d.]+)px/.exec(String(tiles[k]!.style.transform))![1])+100
 const open=()=>tiles.findIndex(tile=>tile.names.has('at'))
 const stroke=(from:number,to:number,ms:number)=>{host.fire('pointerdown',{clientX:from});for(let i=1;i<=10;i++){pass(ms/10);host.fire('pointermove',{clientX:from+(to-from)*i/10})}}
 return {host,film,looks,wears,tiles,centre,open,stroke}
}
test('on an upright page the film sticks to the finger, and nothing is put on while the finger moves',()=>{
 const {host,centre,open,stroke,wears}=set();assert.equal(centre(10),195)
 stroke(300,200,600);pass(20)
 // The first few pixels tell a stroke from a tap; from there on it is one to one.
 const before=centre(10);host.fire('pointermove',{clientX:160});pass(20);assert.ok(Math.abs(centre(10)-(before-40))<.5,'40 px of finger, 40 px of film')
 pass(3000);assert.deepEqual(wears,[]);assert.ok(open()>10)
})
test('a film that is let go runs on, settles on a frame and is put on after half a second, without asking for what it passes',()=>{
 const {host,centre,open,stroke,wears,looks}=set()
 stroke(330,130,110);host.fire('pointerup',{clientX:130});const left=open();pass(60);assert.deepEqual(wears,[])
 let rested=0;while(timers.length===0&&rested<3000){pass(10);rested+=10}
 const to=open();assert.ok(to-left>=2,`runs on, from ${left} to ${to}`);assert.ok(rested<2200,'does not crawl');assert.ok(Math.abs(centre(to)-195)<1,'on a frame')
 assert.ok(looks.filter(look=>!look.passing).every(look=>look.id==='w'+to),'only the frame it rests on is asked for');assert.ok(looks.some(look=>look.passing))
 pass(DWELL-50);assert.deepEqual(wears,[]);pass(100);assert.deepEqual(wears,['w'+to])
})
test('a finger that comes back in time, or a stroke taken away by the system, puts nothing on',()=>{
 const {host,centre,open,stroke,wears,looks}=set()
 stroke(330,130,110);host.fire('pointerup',{clientX:130});pass(200);host.fire('pointerdown',{clientX:200});const caught=centre(open());pass(1500);assert.equal(centre(open()),caught,'the finger holds it');assert.deepEqual(wears,[])
 host.fire('pointercancel');pass(3000);assert.deepEqual(wears,[]);assert.equal(open(),10);assert.ok(Math.abs(centre(10)-195)<.5);assert.deepEqual(looks.at(-1),{id:null,passing:false})
})
test('a tap puts a frame on at once; leaving the film shows what is worn again',()=>{
 const {host,open,wears,looks}=set()
 host.fire('pointerdown',{clientX:350});host.fire('pointerup',{clientX:350});assert.deepEqual(wears,['w11']);pass(1000)
 for(let i=0;i<5;i++)host.fire('keydown',{key:'ArrowRight'});assert.equal(open(),16);assert.equal(looks.at(-1)!.id,'w16')
 // Even with the mouse lying on the film, and with nothing after it to go to.
 host.fire('pointermove',{pointerType:'mouse'});host.fire('keydown',{key:'Tab'});host.fire('blur');pass(1000);assert.equal(open(),11);assert.equal(looks.at(-1)!.id,null);assert.deepEqual(wears,['w11'])
})
test('a wheel moves one frame a notch, a trackpad a few, and a zoom none',()=>{
 const one=createNotches();assert.equal(one(120,0),1);assert.equal(one(-100,20),-1)
 const fine=createNotches();let sum=0;for(let i=0;i<30;i++)sum+=fine(4,i*12);assert.equal(sum,2)
 const pause=createNotches();assert.equal(pause(40,0),0);assert.equal(pause(40,400),0,'an old stroke is forgotten')
 const {host,open}=set({compact:false});assert.equal(host.fire('wheel',{deltaY:120,ctrlKey:true}),true,'left to the browser');assert.equal(open(),10)
 assert.equal(host.fire('wheel',{deltaY:3,deltaMode:1}),false);assert.equal(open(),10);host.fire('wheel',{deltaY:3,deltaMode:1});assert.equal(open(),11)
})
test('a commit keeps frames, search and place; what was sifted out leaves the first match in the middle',()=>{
 const {film,tiles,open,host,looks,centre}=set()
 assert.equal(film.sift(entry=>['w3','w4'].includes(entry.id)),2);pass(1000)
 assert.equal(open(),3);assert.ok(Math.abs(centre(3)-195)<.5,'not at the edge of the page');assert.deepEqual(looks.at(-1),{id:'w3',passing:false},'the name above the film is its name')
 film.setWorn('w4');assert.deepEqual(host.children.filter(node=>node.id.startsWith('frame-')),tiles,'the same elements')
})
test('the reel is even, a run ends inside the film and the walls of small screens have frames for fingers',()=>{
 const frames=reel(50,20.5,240,390);frames.forEach((frame,k)=>{if(k)assert.ok(Math.abs(frame.x-frames[k-1]!.x-240*PITCH)<1e-9)})
 assert.equal(coast(48,.02,50).to,49);assert.equal(coast(1,-.02,50).to,0);assert.equal(coast(7.4,0,50).to,7);for(const speed of [-.01,-.001,0,.002,.03])assert.ok(coast(20.3,speed,50).tau>0)
 // width and margin of the film, tile: phones upright, on their side (the card stands beside the wall), a tablet
 for(const [width,side,tile] of [[320,20,179],[360,20,201],[430,20,240],[349,0,77],[416,0,90],[532,0,94],[820,44,330]] as const){
  const grid=wall(50,tile,width,300,true,0,side);assert.ok(tile*grid.s*7/9>=44&&(side||tile*grid.s>=72),`${width}: ${tile*grid.s}`)
  for(const count of [1,3,8,50]){const named=wall(count,tile,width,300,true,41,side);for(const frame of wallFrames(count,named,tile,-16,false))assert.ok(frame.x-tile*frame.s/2>=side-1&&frame.x+tile*frame.s/2<=width-side+1&&frame.y-tile*7/9*frame.s>=15,`${width}/${count}`)}
 }
})
