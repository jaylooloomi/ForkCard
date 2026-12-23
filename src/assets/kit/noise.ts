/** Deterministic procedural primitives shared by surfaces, worlds and tests. No DOM, no network. */
export const TAU=Math.PI*2
export const clamp=(x:number,a=0,b=1)=>x<a?a:x>b?b:x
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export const smooth=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const fract=(x:number)=>x-Math.floor(x)
/** Integer lattice hash → 0..1 */
export function hash(x:number,y=0,s=0){
 let n=Math.imul(x|0,0x1f123bb5)^Math.imul(y|0,0x6c8e9cf5)^Math.imul(s|0,0x3c6ef372)
 n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296
}
/** Seeded stream; call for the next value 0..1 */
export function random(seed:number){let s=(seed|0)^0x9e3779b9;return()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const GX=new Float32Array(256),GY=new Float32Array(256),P=new Uint8Array(512)
for(let i=0;i<256;i++){GX[i]=Math.cos(i/256*TAU);GY[i]=Math.sin(i/256*TAU);P[i]=i}
for(let i=255;i>0;i--){const j=Math.floor(hash(i,77,5)*(i+1)),t=P[i]!;P[i]=P[j]!;P[j]=t}
for(let i=0;i<256;i++)P[i+256]=P[i]!
/** Gradient noise, about -1..1. Table driven: it runs tens of millions of times per baked card. */
export function noise(x:number,y:number,s=0){
 const fx0=Math.floor(x),fy0=Math.floor(y),fx=x-fx0,fy=y-fy0,ix=fx0+s*37&255,iy=fy0+s*101&255,u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10)
 const A=P[ix]!+iy&255,B=P[ix+1&255]!+iy&255,a=P[A]!,b=P[B]!,c=P[A+1]!,d=P[B+1]!
 const p=GX[a]!*fx+GY[a]!*fy,q=GX[b]!*(fx-1)+GY[b]!*fy,r=GX[c]!*fx+GY[c]!*(fy-1),t=GX[d]!*(fx-1)+GY[d]!*(fy-1),m=p+(q-p)*u
 return (m+(r+(t-r)*u-m)*v)*1.5
}
export function fbm(x:number,y:number,octaves=4,s=0,gain=.5,lacunarity=2.03){let a=.5,v=0,n=0;for(let i=0;i<octaves;i++){v+=a*noise(x,y,s+i*17);n+=a;a*=gain;x=x*lacunarity+7.31;y=y*lacunarity-3.17}return v/n}
/** Sharp creases (veins, cracks, folds) 0..1, 1 on the crease */
export function ridge(x:number,y:number,octaves=4,s=0){let a=.5,v=0,n=0;for(let i=0;i<octaves;i++){const r=1-Math.abs(noise(x,y,s+i*31));v+=a*r*r;n+=a;a*=.5;x=x*2.07+3.7;y=y*2.07+1.9}return v/n}
/** Cellular: d1/d2 nearest distances, id = random value of the cell, edge = d2-d1, cx/cy = cell point */
export function cells(x:number,y:number,s=0,jitter=1){
 const ix=Math.floor(x),iy=Math.floor(y);let d1=81,d2=81,id=0,cx=0,cy=0
 for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const h=P[P[ix+i+s*13&255]!+iy+j+s*57&255]!,h2=P[h+91&255]!,px=ix+i+.5+(h/255-.5)*jitter,py=iy+j+.5+(h2/255-.5)*jitter,ex=px-x,ey=py-y,d=ex*ex+ey*ey;if(d<d1){d2=d1;d1=d;id=P[h2+h&255]!/255;cx=px;cy=py}else if(d<d2)d2=d}
 d1=Math.sqrt(d1);d2=Math.sqrt(d2);return{d1,d2,id,edge:d2-d1,cx,cy}
}
export type RGB=[number,number,number]
export const rgb=(hex:number|string):RGB=>{const n=typeof hex==='string'?parseInt(hex.replace('#',''),16):hex;return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]}
export const mixRGB=(a:RGB,b:RGB,t:number):RGB=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
/** Colour ramp: evenly spaced stops, t 0..1 */
export function ramp(stops:RGB[],t:number):RGB{const x=clamp(t)*(stops.length-1),i=Math.min(stops.length-2,Math.floor(x));return mixRGB(stops[i]!,stops[i+1]!,x-i)}
