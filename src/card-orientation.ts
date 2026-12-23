/** A clockwise-rotated card retains its own 5:3 local axes. Screen up/down is
 * the natural card left/right swipe; either screen horizontal direction is
 * also supported so existing swipe gestures remain familiar. */
export type SwipeAxis='x'|'y'
export function swipeAxis(dx:number,dy:number,rotated:boolean):SwipeAxis|null{
 if(Math.abs(dx)>14&&Math.abs(dy)<Math.abs(dx)*.75)return 'x'
 if(rotated&&Math.abs(dy)>14&&Math.abs(dx)<Math.abs(dy)*.75)return 'y'
 return null
}
export function swipeDistance(dx:number,dy:number,axis:SwipeAxis):number{
 return axis==='y'?dy:dx
}
export type RectLike={left:number;top:number;width:number;height:number}
/** Undo the CSS rotate(90deg) of a face and its children for a landscape
 * texture snapshot. Coordinates retain the face box's top/left anchor;
 * the capture code can continue subtracting that anchor in both modes. */
export function cardLocalRect(r:RectLike,screenBox:RectLike,rotated:boolean):RectLike{
 if(!rotated)return r
 return {left:screenBox.left+(r.top-screenBox.top),
   top:screenBox.top+screenBox.width-(r.left-screenBox.left+r.width),
   width:r.height,height:r.width}
}
