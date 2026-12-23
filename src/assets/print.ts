import type {AssetContext,Bounds} from './contract'
/** The trimmed card face, and the part of it a theme is printed on, in card units: up to the trimmed edges on three
 * sides, and no further than the text and the QR code allow on the others. */
export const CARD={w:10.38,h:6.21}
export const PRINT:Record<AssetContext['mode'],Bounds>={front:{minX:.55,maxX:5.19,minY:-3.105,maxY:3.105},back:{minX:-5.19,maxX:5.19,minY:-3.105,maxY:-.12}}
