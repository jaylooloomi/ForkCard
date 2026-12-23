/** The side of the slab: four straight pieces and four bent round each corner.
 * Every piece is a small plane at the angle its outside faces, so the card is
 * solid from any direction without stacking full-size layers. */
export function cardSides(){
 const side=(angle:number,x:string,y:string,out:string,length:string)=>{
  const lit=Math.cos((angle-245)*Math.PI/180)
  return `<div class="card-side" aria-hidden="true" style="--a:${angle}deg;--x:${x};--y:${y};--out:${out};--len:${length};--lit:${lit>0?'#fff':'#000'} ${Math.round(Math.abs(lit)*(lit>0?30:46))}%"></div>`
 }
 const r='var(--corner)',width='calc(100cqw - 2*var(--corner))',height='calc(60cqw - 2*var(--corner))'
 const straight=[side(0,'50cqw','30cqw','50cqw',height),side(90,'50cqw','30cqw','30cqw',width),side(180,'50cqw','30cqw','50cqw',height),side(270,'50cqw','30cqw','30cqw',width)]
 const corners=([[0,'calc(100cqw - var(--corner))','calc(60cqw - var(--corner))'],[90,r,'calc(60cqw - var(--corner))'],[180,r,r],[270,'calc(100cqw - var(--corner))',r]] as const)
  .flatMap(([from,x,y])=>[11.25,33.75,56.25,78.75].map(turn=>side(from+turn,x,y,r,'calc(var(--corner)*.4 + .6px)')))
 return [...straight,...corners].join('')
}
