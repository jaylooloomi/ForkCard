import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { cells, clamp, fbm, noise, random, smooth } from '../../kit/noise.ts'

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
 const r=random(911),a=new Float32Array(FW*FH),b=new Float32Array(FW*FH)
 for(let i=0;i<2600;i++)stroke(b,r()*10.6-.3,r()*6.8-.3,r()*6.28,.35+.9*r(),.003+.003*r(),3.2,.25+.5*r(),r)
 // Kozo bast: strands as long as a finger joint, swirled by the papermaker's rocking screen, some still in bundles.
 for(let i=0;i<150;i++){const x=r()*11-.5,y=r()*7.2-.5,g=r()*6.28,l=1.1+2.6*r(),n=r()<.35?4:1;for(let k=0;k<n;k++)stroke(a,x+.05*r(),y+.05*r(),g+.10*(r()-.5),l*(.7+.3*r()),.006+.009*r()*r(),1.5,.5+.5*r(),r)}
 return sheet={a,b}
}
/** Handmade kozo washi: translucent cloud formation, very long bast fibres, chiri bark specks and floated gold leaf. */
export default {
 kind:'material',id:'washi-paper',title:'Washi paper',
 create:ctx=>surface(ctx,{
  id:'washi-paper',ink:'#33291f',accent:'#8f6420',background:'#efe7d6',relief:.9,
  material:{sheen:.4,sheenColor:0xffffff,sheenRoughness:.45,specularIntensity:.5},
  edge:{color:0xe3d8c2,roughness:.95},
  paint(x,y,o){
   const f=fibres(),a=sample(f.a,x,y),b=sample(f.b,x,y),cloud=fbm(x*.9+.4*noise(x*.5,y*.5,2),y*.9,4,3),tooth=noise(x*34,y*34,5)
   const thin=smooth(-.05,.65,cloud)*(1-.75*a)
   let r=.950-.060*thin+.030*a+.022*b+.006*tooth,g=.928-.070*thin+.036*a+.026*b+.006*tooth,bb=.875-.090*thin+.056*a+.034*b+.006*tooth
   // A strand is a tiny translucent tube: its lower flank holds a hint of shade.
   const flank=clamp(sample(f.a,x-.014,y+.018)-a);r-=.15*flank;g-=.165*flank;bb-=.19*flank
   let h=.0072*a+.0018*b+.0014*tooth-.003*thin,rough=.80-.18*a,metal=0
   const wx=x+.03*noise(x*11,y*11,8),wy=y+.03*noise(x*11,y*11,9),bark=cells(wx*2.1,wy*2.1,10)
   if(bark.id>.76){const m=.62*smooth(.075,.045,bark.d1*(1+.8*noise(x*7,y*7,11)));r+=(.46-r)*m;g+=(.33-g)*m;bb+=(.20-bb)*m}
   // Gold drifts in from the lower left and upper right, thinning toward the writing space.
   const drift=smooth(3.4,.2,Math.hypot((x-.1)*.72,y-.1))+smooth(3.6,.4,Math.hypot((x-10)*.72,y-6.2)),leaf=cells(wx*3.4,wy*3.4,14)
   if(leaf.id<.10+.62*drift*drift){
    const ang=leaf.cx*11,u=(wx*3.4-leaf.cx)*Math.cos(ang)+(wy*3.4-leaf.cy)*Math.sin(ang),v=(wy*3.4-leaf.cy)*Math.cos(ang)-(wx*3.4-leaf.cx)*Math.sin(ang),sz=.035+.24*(leaf.id*53.7%1)**2*Math.min(1,.3+drift)
    const m=smooth(.035,.0,Math.max(Math.abs(u)*(1.1+.3*Math.sin(ang*3)),Math.abs(v+.25*u)*1.4)+.05*noise(x*26,y*26,15)-sz)*(1-.8*a)
    if(m>0){const w=.5+.5*noise(x*13,y*13,16);r+=(.92+.05*w-r)*m;g+=(.70+.08*w-g)*m;bb+=(.36+.10*w-bb)*m;h+=.004*m+.003*w*m;rough+=(.30-rough)*m;metal=m*.92}
   }
   o.r=r;o.g=g;o.b=bb;o.h=h;o.rough=clamp(rough);o.metal=metal
  }
 })
} satisfies MaterialAsset
