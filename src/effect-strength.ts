/** How strongly an effect lies over the card, in percent: 100 as its author
 * made it, 0 not at all. It fades the finished effect as a whole, so its
 * colours, its movement and its mask behind the text stay as they are. */
export const FULL_STRENGTH=100,STRENGTH_STEP=1
export function normalizeStrength(value:unknown,otherwise:number=FULL_STRENGTH):number{
 const text=typeof value==='number'?String(value):typeof value==='string'?value.trim():''
 return /^\d{1,3}$/.test(text)&&Number(text)<=100?Number(text):otherwise
}
type StorageLike=Pick<Storage,'getItem'|'setItem'|'removeItem'>
export function initialStrength(profile:unknown,query:URLSearchParams,storage?:StorageLike,key='forkcard:strength:v1'):number{
 const baseline=normalizeStrength(profile)
 if(query.get('preview')==='1')return normalizeStrength(query.get('strength'),baseline)
 try{return normalizeStrength(storage?.getItem(key),baseline)}catch{return baseline}
}
export function persistStrength(value:number,reset:boolean,storage?:StorageLike,key='forkcard:strength:v1'){
 try{if(reset)storage?.removeItem(key);else storage?.setItem(key,String(normalizeStrength(value)))}catch{}
}
