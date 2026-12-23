/** A 10-column by 5-row atlas, mirroring the numbered original design board.
 * Percentages use CSS background-position semantics relative to overflow.
 */
export function thumbnailPosition(number:number) {
  if(!Number.isInteger(number)||number<1||number>50)throw new RangeError('Swatch number must be 1–50')
  return {x:((number-1)%10)*100/9,y:Math.floor((number-1)/10)*25}
}
