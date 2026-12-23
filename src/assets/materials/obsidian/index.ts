import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, fbm, mix, noise, random, smooth } from '../../kit/noise.ts'

/** Overlapping percussion scars around the rim, exactly how a glass core is knapped. */
type Scar={x:number;y:number;r:number;s:number;p:number}
const scars:Scar[]=[]
{
 const r=random(4127),W=10,H=6.25,loop=2*(W+H)
 const put=(d:number,off:number,rad:number,slope:number)=>{
  const t=(d%loop+loop)%loop
  const [x,y]=t<W?[t,-off]:t<W+H?[W+off,t-W]:t<2*W+H?[2*W+H-t,H+off]:[-off,loop-t]
  scars.push({x,y,r:rad,s:slope,p:r()*6.28})
 }
 for(let d=0;d<loop;d+=.75+1.5*r()){const off=.35+1.1*r();put(d,off,off+.18+.52*r()*r(),.16+.16*r())}
 for(let d=.3;d<loop;d+=.3+.9*r()){const off=.08+.4*r();put(d,off,off+.05+.14*r(),.20+.22*r())}
}
/** Polished volcanic glass with a hand-knapped rim: conchoidal scoops, Wallner ripples, smoky flow bands. */
export default {
 kind:'material',id:'obsidian',title:'Obsidian',
 create:ctx=>surface(ctx,{
  id:'obsidian',ink:'#f3efe8',accent:'#c9a673',background:'#18181e',
  material:{ior:1.62,envMapIntensity:1.1,specularColor:0xeef2ff},
  edge:{color:0x0d0c0e,roughness:.14,ior:1.6},
  paint(x,y,o){
   const rim=Math.min(x,10-x,y,6.25-y)
   let h=0,edge=0,scoop=0
   if(rim<.85){const jx=.075*noise(x*1.9,y*1.9,21)+.022*noise(x*6,y*6,22),jy=.075*noise(x*1.9,y*1.9,23)+.022*noise(x*6,y*6,24);for(const c of scars){
    const dx=x+jx-c.x,dy=y+jy-c.y,q=dx*dx+dy*dy;if(q>c.r*c.r)continue
    const d=c.r-Math.sqrt(q),a=Math.atan2(dy,dx)
    // Ripples crowd and fade as the shock front dies; hackles radiate from the blow.
    const wave=.0011*Math.sin(Math.pow(d,.8)*(34+9*Math.sin(c.p))+c.p+.4*Math.sin(a*3+c.p))*smooth(.03,.16,d)*smooth(.6,.12,d)
    const v=-c.s*d*(1-.30*d/c.r)+wave
    if(v<h){h=v;edge=d;scoop=1}
   }}
   // Lava flow: stretched, folded bands of microscopic bubbles, never crossing into stripes.
   const w=fbm(x*.22,y*.45,2,4),flow=fbm(x*.13+w*.6,(y-.30*x+1.7*w)*1.0,3,9),fine=fbm(x*.22+w,(y-.30*x+1.7*w)*5.5,3,15)
   const band=smooth(-.12,.62,flow+.34*fine)*(1-.85*scoop)
   const thin=scoop*smooth(.42,.0,rim)
   o.r=.036+.064*band+.110*thin;o.g=.036+.066*band+.060*thin;o.b=.043+.074*band+.030*thin
   o.h=h;o.rough=clamp(mix(.085,.16,scoop)+.03*band+.02*noise(x*3,y*3,2));o.ao=1-.25*scoop*smooth(.06,0,edge)
  },
  glsl:{body:`
   // Gold-sheen obsidian: the bubble layers only light up around one viewing angle.
   float band=smoothstep(.0030,.0110,diffuseColor.g);
   float angle=.5+.5*sin(vCard.x*.42-vCard.y*.75+1.1+uLook.x*2.2+uLook.y*1.4);
   totalEmissiveRadiance+=mix(vec3(.018,.023,.034),vec3(.075,.058,.036),angle*angle)*band*(.35+.65*angle);
   // A tall soft box mirrored in the polish; the knapped scars shatter it.
   float s=vCard.x*.80+vCard.y*.42+.045*vCard.y*vCard.y+2.3+uLook.x*1.6+normal.x*7.+normal.y*4.;
   float pane=smoothstep(-1.5,-.2,s)*smoothstep(.62,.50,s);
   totalEmissiveRadiance+=vec3(.0125,.0135,.0155)*pane*smoothstep(-3.4,2.6,vCard.y);`}
 })
} satisfies MaterialAsset
