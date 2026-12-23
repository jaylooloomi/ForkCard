/** A rigid slab rotates about its local vertical axis. No surface is bent,
 * resampled or mirrored: the rear face has a fixed 180 degree local turn. */
export function rigidPose(face:0|1,progress:number){
 const p=Math.max(0,Math.min(1,progress))
 const angle=180*(face===0?p:1-p)
 return {angle,visible:angle<90?0:angle>90?1:null,lift:Math.sin(angle*Math.PI/180)}
}
export function turnDuration(distance:number){
 return 160+300*Math.max(0,Math.min(1,Math.abs(distance)))
}
export function turnEase(t:number){
 const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x)
}
