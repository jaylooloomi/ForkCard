import rooms from '../assets/site/rooms.json'
import stocks from '../assets/site/stocks.json'
const files=import.meta.glob<string>('../assets/site/{rooms,prints}/*.webp',{eager:true,query:'?url',import:'default'})
const image=(folder:string,name:string)=>files[`../assets/site/${folder}/${name}.webp`]??''
export type Light={lamp:string;ink:string;shade:string}
export const roomLight=(theme:string):Light=>(rooms as Record<string,Light>)[theme]??rooms['ai-robots']
export const stock=(material:string)=>(stocks as Record<string,{light:number;edge:string}>)[material]??{light:.5,edge:'#8c8478'}
/** The front picture without its card, on a clear ground. */
export const printImages=(theme:string)=>({sharp:image('prints',theme),soft:image('prints',theme+'-soft')})
/** The page stands inside the world of the card, far out of focus. The theme
 * decides place and colour, the stock decides how much light there is: a dark
 * card gets a lamp behind it, a pale one lets the room go down. */
export function installWorld(host:HTMLElement){
 const el=document.createElement('div');el.className='world';el.setAttribute('aria-hidden','true')
 el.innerHTML='<div class="room"><img alt="" decoding="async"><img alt="" decoding="async"></div><div class="fall"></div>'
 host.prepend(el)
 const [first,second]=el.querySelectorAll('img'),room=el.querySelector<HTMLElement>('.room')!,style=document.documentElement.style
 let front=first!,back=second!,shown=''
 function light({lamp,ink,shade}:Light){
  style.setProperty('--lamp',lamp);style.setProperty('--ink',ink);style.setProperty('--shade',shade)
  document.querySelector('meta[name=theme-color]')?.setAttribute('content',shade)
 }
 function hang(url:string){
  if(!url||url===shown)return Promise.resolve()
  shown=url
  // Whichever picture was asked for last wins, however late it arrives.
  const next=new Image();next.src=url
  return next.decode().catch(()=>{}).then(()=>{
   if(shown!==url)return
   ;[front,back]=[back,front];front.src=url;front.classList.add('on');back.classList.remove('on')
  })
 }
 return {
  show(theme:string,material:string){
   const {light:y,edge}=stock(material)
   light(roomLight(theme))
   style.setProperty('--edge',edge)
   style.setProperty('--pool',String(y<.03?.5:y<.12?.36:y<.45?.24:.12))
   style.setProperty('--dim',String(y>.55?.2:y>.3?.1:0))
   return hang(image('rooms',theme))
  },
  /** The room moves a little against the hand, because it is far away. */
  drift(x:number,y:number){room.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`}
 }
}
