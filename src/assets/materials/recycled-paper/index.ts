import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { cells, clamp, fbm, noise, random, rgb, smooth, type RGB } from '../../kit/noise.ts'

const pulp=rgb('#cfcdc5'),inks=['#3b4a63','#a8503f','#c0923f','#56745a','#3c3b3a','#7f8a96','#6f5a4a','#4a4a4c'].map(rgb)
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
 const r=random(733),a=new Float32Array(FW*FH),b=new Float32Array(FW*FH)
 for(let i=0;i<3600;i++)stroke(a,r()*10,r()*6.25,r()*6.28,.08+.30*r()*r(),.003+.004*r(),9,.3+.7*r(),r)
 for(let i=0;i<210;i++)stroke(b,r()*10,r()*6.25,r()*6.28,.10+.42*r()*r(),.0045+.005*r(),12,.45+.5*r(),r)
 return sheet={a,b}
}
/** Post-consumer stock: grey de-inked pulp with torn scraps of old print, confetti flecks and stray coloured fibres. */
export default {
 kind:'material',id:'recycled-paper',title:'Recycled paper',
 create:ctx=>surface(ctx,{
  id:'recycled-paper',ink:'#24262a',accent:'#7c4a2c',background:'#ded5c7',relief:.9,
  material:{specularIntensity:.35},
  edge:{color:0xb5b2a9,roughness:1},
  paint(x,y,o){
   const f=fibres(),a=sample(f.a,x,y),b=sample(f.b,x,y),cloud=fbm(x*1.6,y*1.6,4,3),tooth=noise(x*30,y*30,4)+.6*noise(x*61,y*61,5)
   const wx=x+.05*noise(x*9,y*9,6)+.02*noise(x*26,y*26,7),wy=y+.05*noise(x*9,y*9,8)+.02*noise(x*26,y*26,9)
   let r=pulp[0]+.075*cloud+.020*tooth+.045*a,g=pulp[1]+.075*cloud+.020*tooth+.045*a,bb=pulp[2]+.070*cloud+.020*tooth+.042*a,h=.0050*cloud+.0030*tooth+.0020*a
   const lay=(c:RGB,m:number)=>{r+=(c[0]-r)*m;g+=(c[1]-g)*m;bb+=(c[2]-bb)*m}
   // Scraps: newsprint, card and envelope pieces that never fully pulped, half sunk under fibre.
   const s=cells(wx*1.25,wy*1.55,11)
   if(s.id>.72){const an=s.cx*8.1,du=(wx*1.25-s.cx)*Math.cos(an)+(wy*1.55-s.cy)*Math.sin(an),dv=(wy*1.55-s.cy)*Math.cos(an)-(wx*1.25-s.cx)*Math.sin(an),tear=Math.max(Math.abs(du+.35*dv)*.85,Math.abs(dv)*1.35,Math.abs(du-dv)*.75)+.035*noise(x*8,y*8,12),m=smooth(.25,.225,tear)*(.32+.35*smooth(-.2,.4,noise(x*6,y*6,13)))
    if(m>0){const ang=s.cx*8.1,u=x*Math.cos(ang)+y*Math.sin(ang),v=y*Math.cos(ang)-x*Math.sin(ang),kind=s.id*3%1
     const line=kind<.55?smooth(.1,.4,Math.sin(v*62))*smooth(-.05,.25,noise(u*17,Math.floor(v*62/6.283)*7.7,14)):0,dot=kind>=.55&&kind<.75?smooth(.0,.5,Math.sin(u*85)*Math.sin(v*85)):0
     lay(kind<.55?[.86,.855,.83]:kind<.75?[.80,.74,.70]:inks[Math.floor(s.id*97%1*4)]!,m*(kind<.75?1:.36));lay(inks[4]!,m*.50*Math.max(line,dot*.6));h+=.0022*m}}
   const t=cells(wx*5.2,wy*5.2,17),n=cells(wx*13,wy*13,18)
   if(t.id>.70)lay(inks[Math.floor(t.id*631%1*8)]!,smooth(.20,.13,t.d1*(1+1.2*Math.abs(noise(x*4,y*4,19))))*(.45+.4*(t.id*77%1)))
   if(n.id>.84)lay(inks[Math.floor(n.id*379%1*8)]!,.62*smooth(.24,.12,n.d1))
   if(b>.02)lay(inks[Math.floor(clamp(noise(x*.6,y*.6,21)*.5+.5)*7.9)]!,.72*b)
   o.r=r;o.g=g;o.b=bb;o.h=h+.0012*b;o.rough=.95
  }
 })
} satisfies MaterialAsset
