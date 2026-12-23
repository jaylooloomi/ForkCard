import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, noise, ramp, random, rgb, smooth } from '../../kit/noise.ts'

const tones=['#7f5d3c','#9b7650','#b08a63','#c39f79','#d6b793'].map(rgb)
// Fibres are rasterised once as curved strokes; the painter samples them, so a texel never loops over thousands.
const FW=1152,FH=720
type Fibres={a:Float32Array;b:Float32Array}
let sheet:Fibres|undefined
function stroke(f:Float32Array,x:number,y:number,ang:number,len:number,w:number,curl:number,power:number,r:()=>number){
 const S=FW/10,step=1.1/S,n=Math.ceil(len/step),R=Math.ceil(w*S+.35);let bend=(r()-.5)*curl
 for(let k=0;k<n;k++){
  if(k%16===0)bend=bend*.6+(r()-.5)*curl
  ang+=bend*step;x+=Math.cos(ang)*step;y+=Math.sin(ang)*step
  const px=x*S,py=y*S,ix=Math.floor(px),iy=Math.floor(py),t=k/n,rad=w*S*(.55+.9*Math.sqrt(t*(1-t)))
  for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const X=ix+i,Y=iy+j;if(X<0||Y<0||X>=FW||Y>=FH)continue;const v=power*Math.max(0,Math.min(1,rad+.6-Math.hypot(X+.5-px,Y+.5-py))),q=Y*FW+X;if(v>f[q]!)f[q]=v}
 }
}
const sample=(f:Float32Array,x:number,y:number)=>{const X=Math.max(0,Math.min(FW-1.001,x*FW/10-.5)),Y=Math.max(0,Math.min(FH-1.001,y*FW/10-.5)),i=X|0,j=Y|0,u=X-i,v=Y-j,q=j*FW+i;return(f[q]!*(1-u)+f[q+1]!*u)*(1-v)+(f[q+FW]!*(1-u)+f[q+FW+1]!*u)*v}
function fibres(){
 if(sheet)return sheet
 const r=random(501),a=new Float32Array(FW*FH),b=new Float32Array(FW*FH)
 // Machine direction: long softwood fibres comb left to right, with a few brown shives.
 for(let i=0;i<5200;i++)stroke(a,r()*10,r()*6.25,(r()-.5)*1.1+(r()<.12?1.2:0),.12+.42*r()*r(),.0035+.004*r(),5,.35+.65*r(),r)
 for(let i=0;i<520;i++)stroke(b,r()*10,r()*6.25,(r()-.5)*1.5,.05+.24*r()*r(),.005+.008*r()*r(),4,.35+.65*r(),r)
 return sheet={a,b}
}
/** Unbleached kraft liner over corrugated board: combed fibres, shives and the faint washboard of the flutes beneath. */
export default {
 kind:'material',id:'kraft-paper',title:'Kraft paper',
 create:ctx=>surface(ctx,{
  id:'kraft-paper',ink:'#24150a',accent:'#6a3c14',background:'#c09060',relief:.85,
  material:{specularIntensity:.45,sheen:.15,sheenColor:0xffdcaa,sheenRoughness:.7},
  edge:{color:0xa27748,roughness:.95},
  paint(x,y,o){
   const f=fibres(),a=sample(f.a,x,y),b=sample(f.b,x,y)
   const flute=Math.cos((x+.05*noise(y*.5,1,4)+.02*noise(x,y*2,5))/.56*Math.PI*2),streak=fbm(x*.35,y*13,3,6),cloud=fbm(x*1.5,y*1.7,4,7),tooth=noise(x*38,y*46,8)
   const t=clamp(.50+.17*a+.045*streak+.15*cloud+.05*tooth+.008*flute-.52*b),c=ramp(tones,t)
   o.r=c[0];o.g=c[1];o.b=c[2]
   o.h=.0038*flute*(.8+.4*noise(x*.4,y*.4,9))+.0022*a+.0012*tooth+.0018*cloud-.0006*b;o.rough=clamp(.78-.10*a+.06*streak)
  }
 })
} satisfies MaterialAsset
