/** Quiet, neutral cotton cardstock. Optical albedo and surface height are
 * separate fields: large dark marks in albedo must never become deep ridges. */
export function cottonStockField(size=768,seed=813){
 const diffuse=new Uint8Array(size*size*4),height=new Uint8Array(size*size*4)
 let state=seed>>>0
 const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 const grid=(n:number)=>Float32Array.from({length:n*n},()=>rand()*2-1)
 const cloud=grid(16),meso=grid(64)
 const smooth=(v:number)=>v*v*(3-2*v)
 function sample(g:Float32Array,n:number,x:number,y:number){
  const a=x/size*n,b=y/size*n,i=Math.floor(a),j=Math.floor(b),u=smooth(a-i),v=smooth(b-j)
  const at=(ix:number,iy:number)=>g[(iy%n)*n+(ix%n)]
  return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const c=sample(cloud,16,x,y),m=sample(meso,64,x,y),noise=rand()*2-1,i=(y*size+x)*4
  const shade=Math.round(247+c*2.25+m*1.25+noise*1.45)
  const h=Math.round(128+c*1.8+m*4+noise*2)
  diffuse.set([shade,shade,shade,255],i);height.set([h,h,h,255],i)
 }
 // Fine, low-contrast fiber flecks, only a few pixels long; never visible
 // as a high-contrast carpet of line strokes or brown scratches.
 const count=Math.floor(size*size*.003)
 for(let k=0;k<count;k++){
  const x=Math.floor(rand()*size),y=Math.floor(rand()*size),a=rand()*Math.PI*2,l=1+Math.floor(rand()*4),sign=rand()>.5?1:-1
  for(let j=0;j<l;j++){
   const ix=(Math.round(x+Math.cos(a)*j)+size)%size,iy=(Math.round(y+Math.sin(a)*j)+size)%size,i=(iy*size+ix)*4
   for(let c=0;c<3;c++){diffuse[i+c]+=sign;height[i+c]+=sign*2}
  }
 }
 return {size,diffuse,height}
}
