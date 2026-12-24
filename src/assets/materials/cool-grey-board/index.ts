import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { fbm, noise, random, rgb, smooth, TAU } from '../../kit/noise.ts'

const FS=115.2,FW=1152,FH=720
/** Short cotton linters, drawn once into a grid: some took a little more of the dye, some a little less. */
function linters(){
 const lay=new Float32Array(FW*FH),next=random(5203)
 for(let n=0;n<5200;n++){
  let x=next()*FW,y=next()*FH,a=next()*TAU;const len=5+next()*next()*17,curl=(next()-.5)*.10,tone=(next()-.42)*(.5+.5*next())
  for(let s=0;s<len;s++){
   a+=curl;x+=Math.cos(a);y+=Math.sin(a);const fade=tone*Math.min(1,s/4,(len-s)/4),ix=Math.floor(x),iy=Math.floor(y)
   for(let j=0;j<2;j++)for(let i=0;i<2;i++){const px=ix+i,py=iy+j;if(px<0||py<0||px>=FW||py>=FH)continue
    const v=fade*Math.max(0,1-Math.hypot(px+.5-x,py+.5-y)*.85),k=py*FW+px;if(Math.abs(v)>Math.abs(lay[k]!))lay[k]=v}
  }
 }
 return lay
}
const dye=rgb('#b1bac3')
/** Where the grid was pressed. It never comes near the copy: on the front it rises beside and below it, on the back under the picture. */
const press=(mode:string)=>mode==='front'
 ?'float press(vec2 p){float left=1.45-3.4*smoothstep(-1.35,-2.6,p.y);return smoothstep(left,left+2.3,p.x);}'
 :'float press(vec2 p){return smoothstep(-.35,-2.1,p.y);}'
/** Board dyed in the pulp, cool grey right through, with a square grid pressed blind into its free half. */
export default {
 kind:'material',id:'cool-grey-board',title:'Cool grey board',
 create:ctx=>{const lay=linters(),s=surface(ctx,{
  id:'cool-grey-board',ink:'#12161b',accent:'#7e2d10',background:'#bac0c7',relief:1,
  material:{metalness:0,sheen:.3,sheenRoughness:.7,sheenColor:0xdfe6ee,specularIntensity:.5},
  edge:{color:0x8f98a1,roughness:.9},
  paint(x,y,o){
   const cloud=fbm(x*1.7,y*1.9,3,6),felt=noise(x*9,y*9,3)+.7*noise(x*21,y*21,14),tooth=noise(x*50,y*50,8)
   const hair=lay[Math.min(FH-1,Math.floor(y*FS))*FW+Math.min(FW-1,Math.floor(x*FS))]!
   const t=1+.014*cloud+.006*felt+.010*tooth+.10*hair
   o.r=dye[0]*t;o.g=dye[1]*t;o.b=dye[2]*t
   o.h=.0005*felt+.00075*tooth+.0014*Math.abs(hair)+.0008*cloud;o.rough=.88+.04*smooth(-.4,.6,tooth);o.metal=0
  },
  glsl:{head:/* glsl */`
   const float PITCH=6.21/30.;
   ${press(ctx.mode)}
   // Depth of the brass rule, 0..1. A groove is never narrower than the pixel that has to show it.
   float rule(vec2 p,float w){vec2 q=PITCH*(.5-abs(fract(p/PITCH)-.5));return smoothstep(w,w*.35,min(q.x,q.y));}`,body:/* glsl */`
   vec2 p=vCard;float px=fwidth(p.x),m=press(p),w=max(.0115,px*.95);
   vec2 e2=vec2(4.98,3.105)-abs(p);float e=min(e2.x,e2.y);vec2 out2=e2.x<e2.y?vec2(sign(p.x),0.):vec2(0.,sign(p.y));
   // One lamp, high on the left; the dyed fibre drinks most of it.
   float s=dot(p,vec2(.80,-.60))+uLook.x*1.2-uLook.y*.6;
   diffuseColor.rgb*=mix(vec3(1.12,1.125,1.125),vec3(.78,.805,.825),smoothstep(-5.2,6.0,s))+.08*exp(-pow((s-2.2)/1.3,2.));
   m*=smoothstep(.0,.12,e);
   float a=w*.8,h=rule(p,w)*m;
   vec2 g=vec2(rule(p+vec2(a,0.),w)-rule(p-vec2(a,0.),w),rule(p+vec2(0.,a),w)-rule(p-vec2(0.,a),w))*m;
   float lit=dot(g,vec2(-.6,.8));
   diffuseColor.rgb*=1.-.15*h-.24*max(lit,0.)+.20*max(-lit,0.);
   // A clean guillotine cut: the blade leaves a burnished shoulder, bright toward the lamp.
   float roll=smoothstep(.046,.014,e),side=dot(out2,vec2(-.6,.8));
   diffuseColor.rgb*=1.+roll*(side>0.?.15*side:.26*side);
   normal=normalize(normal+vec3(out2*roll*.16,0.));`}
 });s.surface.customProgramCacheKey=()=>'surface:cool-grey-board:'+ctx.mode;return s}
} satisfies MaterialAsset
