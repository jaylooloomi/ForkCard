// A sheet bends as a cylindrical fold, rather than rotating the whole card.
// x,y are paper-local coordinates. The anchored side remains spatially fixed.
export function curlPoint(x:number,y:number,width:number,height:number,progress:number,direction:1|-1) {
  const p=Math.max(0,Math.min(1,progress))
  const q=x*direction
  const radius=width*(.075+.07*Math.sin(Math.PI*p))
  const fold=width/2-width*1.42*p
  // Slight diagonal fold: a corner lifts before the opposite corner.
  const line=fold+y*.09*Math.sin(Math.PI*p)
  const d=q-line
  if(d<=0)return {x,y,z:0}
  const theta=Math.min(Math.PI,d/radius)
  const tail=Math.max(0,d-Math.PI*radius)
  return {x:(line+Math.sin(theta)*radius-tail)*direction,y,z:radius*(1-Math.cos(theta))+.015*height*Math.sin(theta)}
}
