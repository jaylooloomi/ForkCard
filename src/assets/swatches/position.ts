import { catalog } from '../catalog.ts'
export const COLUMNS=10,ROWS=Math.ceil(catalog.materials.length/COLUMNS)
/** An atlas of ten columns in the order of the catalogue. Percentages use CSS
 * background-position semantics relative to overflow. */
export function thumbnailPosition(number:number,rows=ROWS) {
  const last=COLUMNS*rows
  if(!Number.isInteger(number)||number<1||number>last)throw new RangeError('Swatch number must be 1–'+last)
  return {x:((number-1)%COLUMNS)*100/(COLUMNS-1),y:Math.floor((number-1)/COLUMNS)*100/(rows-1)}
}
