/** Bounded initial preview: retire late work and let cancellation unblock the queue. */
export class WebGLUnavailable extends Error { constructor(){super('WebGL context unavailable');this.name='WebGLUnavailable'} }
export function isWebGLUnavailable(error:unknown){
 return error instanceof WebGLUnavailable || error instanceof Error && /Error creating WebGL context|WebGL 2 is not available|WebGL context (?:is )?lost/i.test(error.message)
}
export function startColdWork<R>(work:(current:()=>boolean)=>Promise<R|null>,discard:(value:R)=>void,ms=25000){
 let active=true,timer:ReturnType<typeof setTimeout>,cancel!:()=>void
 const promise=new Promise<R|null>((resolve,reject)=>{
  const end=()=>{active=false;clearTimeout(timer)}
  cancel=()=>{if(active){end();resolve(null)}}
  timer=setTimeout(()=>{if(active){end();reject(Error('Initial preview timed out'))}},ms)
  Promise.resolve().then(()=>active?work(()=>active):null).then(value=>{
   if(!active){if(value!==null)discard(value);return}
   end();resolve(value)
  },error=>{if(active){end();reject(error)}})
 })
 return {promise,cancel}
}
export function assertRenderedContext(canvas:HTMLCanvasElement,verifyPixels=false){
 const gl=canvas.getContext('webgl2')
 if(!gl||gl.isContextLost())throw new WebGLUnavailable()
 if(gl.drawingBufferWidth<2||gl.drawingBufferHeight<2)throw Error('Initial drawing buffer has no usable dimensions')
 if(verifyPixels){
  // Synchronous readback immediately after render, before the compositor can
  // clear a non-preserved buffer. Every card has a visible substrate.
  const pixel=new Uint8Array(4)
  let visible=false
  for(const [x,y] of [[.5,.5],[.25,.3],[.75,.7]]){
   pixel.fill(0)
   gl.readPixels(Math.floor(gl.drawingBufferWidth*x),Math.floor(gl.drawingBufferHeight*y),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   if(pixel[3]>0){visible=true;break}
  }
  if(!visible)throw Error('Initial WebGL frame is empty')
 }
}
