import type { Face, MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { clamp, hash, noise, smooth } from '../../kit/noise.ts'

/** Layers of the board. Each is baked as a distance field, so its outline stays sharp at every size of the card. */
const COPPER=0,GOLD=1,SILK=2,OPEN=3,HOLE=4,REACH=.08
/** Capsule from (x0,y0) to (x1,y1), or a box with rounded corners when `box` is set. r = half width or corner radius. */
type Shape={layer:number;x0:number;y0:number;x1:number;y1:number;r:number;box?:boolean}
type Board={bins:Shape[][];plane:(x:number,y:number)=>number;flip:boolean}
type Path=[number,number][]
const LANES=10,PITCH=.095,TAN=Math.SQRT2-1,Y0=.80
const boards:{front?:Board;back?:Board}={}
/** Distance to an open path. */
function away(p:Path,x:number,y:number){let m=9;for(let i=1;i<p.length;i++){const [ax,ay]=p[i-1]!,ex=p[i]![0]-ax,ey=p[i]![1]-ay,k=clamp(((x-ax)*ex+(y-ay)*ey)/(ex*ex+ey*ey)),ox=x-ax-ex*k,oy=y-ay-ey*k,d=ox*ox+oy*oy;if(d<m)m=d}return Math.sqrt(m)}
/** An edge connector feeds a ten-lane bus. Front: it climbs at 45° and up the right margin. Back (mirrored): it stays low, below copy and QR code. */
function route(face:Face):Board{
 const shapes:Shape[]=[],put=(layer:number,x0:number,y0:number,x1:number,y1:number,r:number,box=false)=>{shapes.push({layer,x0,y0,x1,y1,r,box})}
 const front=face==='front',XB=6.86,XV=9.70
 /** One lane, `d` above the lowest one, leaving its finger at x. All bends keep the exact spacing. */
 const lane=(x:number,from:number,d:number,end:number):Path=>{const y=Y0+d,c=.17;return front
  ?[[x,from],[x,y-c],[x+c,y],[XB-TAN*d,y],[XV-d,XV-XB+Y0+(Math.SQRT2-1)*d],[XV-d,end]]
  :[[x,from],[x,y-c],[x+c,y],[end,y]]}
 const via=(x:number,y:number)=>{put(OPEN,x,y,x,y,.074);put(GOLD,x,y,x,y,.060);put(HOLE,x,y,x,y,.026)}
 for(let i=0;i<20;i++){
  if(i===13)continue
  const x=.92+i*.24;put(GOLD,x-.072,.0,x+.072,.50,.05,true)
  const k=i>>1
  if(i%2){put(COPPER,x,.5,x,.645,.022);put(COPPER,x,.665,x,.665,.040);continue}
  const d=(LANES-1-k)*PITCH,end=front?(k%2?5.66:5.86):(k%2?9.28:9.48),p=lane(x,.5,d,end)
  for(let j=1;j<p.length;j++)put(COPPER,p[j-1]![0],p[j-1]![1],p[j]![0],p[j]![1],.0235)
  const e=p[p.length-1]!;via(e[0],e[1])
 }
 put(OPEN,.76,-.2,5.64,.555,.05,true)
 const top=(LANES-1)*PITCH+.135,upper=lane(.785,-1,top,9),lower=lane(5.70,-1,-.135,9),XT=XV-top,XL=XV+.135
 // Ground copper on both sides of the bus. The copy stands on one unbroken plane.
 const plane=(x:number,y:number)=>{
  const a=x<.785||(x<.955?y>x-.785+Y0+top-.17:front?(x<XB-TAN*top?y>Y0+top:x<XT&&y>x-XB+Y0+Math.SQRT2*top):y>Y0+top)
  const b=x>5.70&&(x<5.87?y<x-5.70+Y0-.305:front?(x<XB+TAN*.135?y<Y0-.135:x>XL||y<x-XB+Y0-Math.SQRT2*.135):y<Y0-.135)
  const m=Math.min(away(upper,x,y),away(lower,x,y));return a||b?-m:m}
 for(let i=0;i<=30;i++){const x=6.12+i/9,long=i%10===0?.135:i%5===0?.085:.05;put(SILK,x,.13,x,.13+long,.0052)}
 const mark=(x:number,y:number)=>{put(OPEN,x,y,x,y,.125);put(GOLD,x,y,x,y,.055)}
 if(front)mark(9.60,.98)
 const bins:Shape[][]=[]
 for(let j=0;j<13;j++)for(let i=0;i<20;i++){const x0=i*.5-REACH,x1=i*.5+.5+REACH,y0=j*.5-REACH,y1=j*.5+.5+REACH;bins.push(shapes.filter(s=>Math.min(s.x0,s.x1)-s.r<x1&&Math.max(s.x0,s.x1)+s.r>x0&&Math.min(s.y0,s.y1)-s.r<y1&&Math.max(s.y0,s.y1)+s.r>y0))}
 return{bins,plane,flip:!front}
}
const f=new Float64Array(5)
function layers(b:Board,x:number,y:number){
 f.fill(REACH);f[COPPER]=Math.min(REACH,b.plane(x,y))
 for(const s of b.bins[Math.min(12,Math.floor(y*2))*20+Math.min(19,Math.floor(x*2))]!){
  let d:number
  if(s.box){const qx=Math.abs(x-(s.x0+s.x1)/2)-(s.x1-s.x0)/2+s.r,qy=Math.abs(y-(s.y0+s.y1)/2)-(s.y1-s.y0)/2+s.r;d=Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-s.r}
  else{const ex=s.x1-s.x0,ey=s.y1-s.y0,l=ex*ex+ey*ey,k=l?clamp(((x-s.x0)*ex+(y-s.y0)*ey)/l):0;d=Math.hypot(x-s.x0-ex*k,y-s.y0-ey*k)-s.r}
  if(d<f[s.layer]!)f[s.layer]=d
 }
}
const pack=(d:number)=>clamp(.5-d/(2*REACH))
/** The colour map is read back as light, so a field stored there is written in sRGB. */
const light=(v:number)=>v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055
/** Matt black solder mask: copper shows only as relief and sheen, gold only where it is needed. */
export default {
 kind:'material',id:'circuit-board',title:'Circuit board',
 create:ctx=>{const board=boards[ctx.mode]??=route(ctx.mode),s=surface(ctx,{
  id:'circuit-board-'+ctx.mode,ink:'#f3f4f2',accent:'#d9b26a',background:'#2c2d2f',relief:1,
  material:{aoMapIntensity:0,ior:1.45,specularIntensity:.45,dithering:true},
  edge:{color:0x6b5230,roughness:.6},
  paint(px,y,o){
   const x=board.flip?10-px:px;layers(board,x,y)
   const grain=noise(px*47,y*47,3)+.6*noise(px*31,y*31,8)
   o.r=light(pack(f[OPEN]!));o.g=light(pack(f[HOLE]!));o.b=.5+.13*grain+.04*(hash(Math.floor(px*115.2),Math.floor(y*115.2),6)-.5)
   o.ao=pack(f[COPPER]!);o.rough=pack(f[GOLD]!);o.metal=pack(f[SILK]!)
   // Only the grain is baked as relief: the shader lights the copper itself, so a theme printed over it stays clean.
   o.h=.00011*grain*(1-smooth(.008,-.008,f[OPEN]!))
  },
  glsl:{body:`
   vec2 p=vCard,L=uLook;float px=fwidth(p.x),w=px*.62;
   vec3 field=texture2D(aoMap,vAoMapUv).rgb;
   #define LAYER(v) (1.-smoothstep(-w,w,(.5-(v))*${(REACH*2).toFixed(3)}))
   float copper=LAYER(field.r),gold=LAYER(field.g),silk=LAYER(field.b)*mix(.35,.8,smoothstep(.030,.012,px)),open=LAYER(diffuseColor.r),hole=LAYER(diffuseColor.g);
   float grain=diffuseColor.b;
   // 35 um of copper under the mask: its step catches the light on one flank and loses it on the other.
   vec2 to=vec2(-.58,.81)*max(.0085,px*.5)/vec2(9.96,6.21);
   vec2 hi=smoothstep(vec2(.36),vec2(.60),texture2D(aoMap,vAoMapUv+to).rg),lo=smoothstep(vec2(.36),vec2(.60),texture2D(aoMap,vAoMapUv-to).rg);
   float rise=dot(lo-hi,vec2(.52,.40));
   // One long strip light, rolling over the routed side of the board; the copy lies in its even falloff.
   float s=p.x*.80-p.y*.60-L.x*1.7+L.y*.6;
   float strip=exp(-pow((s-3.1)/1.25,2.))+.42*exp(-pow((s-.2)/2.6,2.))+.16;
   vec3 mask=mix(vec3(.0330,.0345,.0375),vec3(.0400,.0412,.0436),copper)*(.94+.12*grain);
   mask*=.86+.30*strip;
   mask+=vec3(.95,.98,1.04)*(max(rise,0.)*.34-max(-rise,0.)*.13)*(.10+strip*.62);mask=max(mask,vec3(.012));
   mask+=vec3(.90,.95,1.05)*strip*mix(.004,.012,copper);
   // Bare laminate: resin and glass cloth, only seen inside openings and on the edge.
   float cloth=(sin(p.x*96.)*sin(p.y*96.))*smoothstep(.016,.007,px);
   vec3 fr4=vec3(.088,.070,.046)*(1.+.16*cloth);
   vec3 col=mix(mask,fr4*(.8+.4*strip),open);
   // Immersion gold: a satin metal with one horizon, brighter where the strip light stands.
   float level=p.y+2.86+.030*p.x-L.y*.16,sky=smoothstep(-.045,.060,level)*mix(1.,.72,smoothstep(.02,.26,level))+.30*smoothstep(-.10,-.30,level);
   sky=mix(sky,.55+.35*sin(p.x*1.1+p.y*2.3-L.x*2.),smoothstep(.5,.9,level));
   vec3 au=mix(vec3(.205,.118,.044),vec3(1.05,.775,.395),clamp(sky*(.50+.52*strip)+.04,0.,1.));
   au+=vec3(.95,.74,.42)*max(rise,0.)*.7;au*=1.-.5*clamp(-rise,0.,1.);
   col=mix(col,au,gold);col=mix(col,vec3(.010,.009,.009),hole);
   col=mix(col,vec3(.56,.57,.56),silk*(1.-open));
   // Routed edge: the mask stops short of the amber laminate; close up, two inner copper layers show as hairlines.
   vec2 c=vec2(4.98,3.105)-abs(p);float d=min(c.x,c.y),lip=1.-smoothstep(.030-w,.030+w,d),up=c.x<c.y?step(p.x,0.):step(0.,p.y);
   float layer=exp(-pow((d-.021)/.003,2.))+exp(-pow((d-.010)/.003,2.));
   vec3 side=mix(vec3(.092,.066,.034),vec3(.190,.140,.078),up)+vec3(.40,.24,.12)*layer*.5*smoothstep(.014,.005,px);
   col=mix(col,side,lip);
   diffuseColor.rgb=col*mix(.35,.12,gold);totalEmissiveRadiance+=col*mix(.80,.78,gold);
   metalnessFactor=0.;roughnessFactor=mix(mix(.70,.34,gold),.6,lip);`}
 });s.surface.customProgramCacheKey=()=>'surface:circuit-board';return s}
} satisfies MaterialAsset
