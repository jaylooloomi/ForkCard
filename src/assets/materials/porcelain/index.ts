import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { TAU, clamp, fbm, mix, noise, ramp, rgb, smooth } from '../../kit/noise.ts'

const cobalt=['#f1f3f2','#c3d2ee','#7c9bdc','#3b5fbd','#1a3488','#101f5c'].map(rgb)
type Flower={x:number;y:number;r:number;turn:number}
type Leaf={x:number;y:number;a:number;l:number;w:number}
/** Quadratic stem plus a leaf scale. */
type Stem=[number,number,number,number,number,number,number]
type Vine={p:number[];x0:number;x1:number;y0:number;y1:number}
type Motifs={vines:Vine[];leaves:Leaf[];flowers:Flower[]}
type Painting={flowers:Flower[];stems:Stem[]}
/** Each face is composed around its own copy: the front garland grows below the contact lines and in the
 * margins; the back has copy and QR almost everywhere, so there the painted band and one margin vine carry it. */
const front:Painting={
 flowers:[{x:5.74,y:.86,r:.90,turn:.2},{x:4.38,y:.62,r:.50,turn:1.1},{x:.46,y:.50,r:.58,turn:2.2},{x:.36,y:5.90,r:.40,turn:.3},{x:9.55,y:5.72,r:.92,turn:.7},{x:6.60,y:6.0,r:.42,turn:.9},{x:9.70,y:.30,r:.34,turn:.4}],
 stems:[[5.2,.95,4.3,1.60,2.85,1.24,1.02],[4.1,.66,3.0,.40,1.95,.66,.96],[.6,.6,1.2,.98,2.15,1.16,.90],[.36,5.6,.52,4.8,.50,4.1,.42],[.5,.9,.56,1.6,.50,2.3,.42],[.6,5.86,1.5,5.92,2.5,5.80,.42],[6.3,5.92,5.4,5.92,4.5,5.80,.42]]
}
const back:Painting={
 flowers:[{x:.36,y:5.90,r:.40,turn:.3},{x:9.86,y:6.10,r:.34,turn:.7},{x:.36,y:.36,r:.40,turn:2.2},{x:9.66,y:.34,r:.38,turn:.4}],
 stems:[[.36,5.6,.56,4.7,.50,3.9,.42],[.40,2.75,.60,3.2,.52,3.75,.42]]
}
/** Half-unit bins of the motifs that can reach them: most of the card is bare glaze. */
function compose({flowers,stems}:Painting){
 const vines=stems.map(s=>{const p:number[]=[];for(let i=0;i<=10;i++){const t=i/10,q=1-t;p.push(q*q*s[0]+2*q*t*s[2]+t*t*s[4],q*q*s[1]+2*q*t*s[3]+t*t*s[5])}const xs=p.filter((_,i)=>i%2===0),ys=p.filter((_,i)=>i%2===1);return{p,x0:Math.min(...xs)-.04,x1:Math.max(...xs)+.04,y0:Math.min(...ys)-.04,y1:Math.max(...ys)+.04}})
 const leaves:Leaf[]=[]
 for(const [ax,ay,bx,by,cx,cy,k] of stems)for(let i=1;i<=5;i++){
  const t=i/5,s=1-t,x=s*s*ax+2*s*t*bx+t*t*cx,y=s*s*ay+2*s*t*by+t*t*cy,h=Math.atan2(2*s*(by-ay)+2*t*(cy-by),2*s*(bx-ax)+2*t*(cx-bx))
  // A leaf sprouting under a bloom would leave a stray sliver.
  if(flowers.some(f=>Math.hypot(f.x-x,f.y-y)<f.r*1.02))continue
  leaves.push({x,y,a:h+(i===5?0:i%2?.85:-.85),l:(.50-.18*t)*k,w:(.150-.05*t)*k})
 }
 const bins:(Motifs|undefined)[]=[]
 for(let j=0;j<13;j++)for(let i=0;i<20;i++){
  const x0=i*.5-.03,x1=x0+.56,y0=j*.5-.03,y1=y0+.56,near=(x:number,y:number,r:number)=>x+r>x0&&x-r<x1&&y+r>y0&&y-r<y1
  const b={vines:vines.filter(v=>v.x1>x0&&v.x0<x1&&v.y1>y0&&v.y0<y1),leaves:leaves.filter(l=>near(l.x,l.y,l.l)),flowers:flowers.filter(f=>near(f.x,f.y,f.r*1.08))}
  bins.push(b.vines.length+b.leaves.length+b.flowers.length?b:undefined)
 }
 return bins
}
const made:{front?:(Motifs|undefined)[];back?:(Motifs|undefined)[]}={}
/** Export-ware rim: a budding scroll between two pencil lines, following the rounded card corner. */
function rimBand(x:number,y:number){
 const ex=Math.min(x,10-x),ey=Math.min(y,6.25-y);if(ex>.36&&ey>.36)return -1
 const R=.42,kx=R-ex,ky=R-ey,round=kx>0&&ky>0,m=round?R-Math.sqrt(kx*kx+ky*ky):Math.min(ex,ey);if(m>.34)return -1
 const lines=Math.max(.88*smooth(.030,.014,Math.abs(m-.075)),.66*smooth(.017,.007,Math.abs(m-.315)));if(round||m<.1||m>.3)return lines
 const s=ex<ey?y-3.125:x-5,P=.46,wave=.040*Math.cos(s/P*TAU),stem=.66*smooth(.017,.007,Math.abs(m-.195-wave)/1.12)
 const k=Math.round(s/(P/2)),u=(s-k*P/2)/.052,v=(m-.195+(k&1?-.040:.040))/.036,q=Math.sqrt(u*u+v*v)
 return Math.max(lines,stem,q<1.1?smooth(1.1,.85,q)*(.42+.36*smooth(.45,.9,q)):0)
}
/** Signed coverage of one brush-loaded leaf: pale wash, dark loaded edge, reserved midrib. */
function leaf(l:Leaf,x:number,y:number){
 const dx=x-l.x,dy=y-l.y;if(dx>l.l||dx<-l.l||dy>l.l||dy<-l.l)return 0
 const c=Math.cos(l.a),s=Math.sin(l.a),u=(dx*c+dy*s)/l.l,v=-dx*s+dy*c-.10*l.l*Math.sin(u*3.1);if(u<0||u>1)return 0
 const w=l.w*Math.pow(Math.sin(Math.PI*Math.pow(u,.72)),.85)*1.05,q=Math.abs(v)/Math.max(w,.001),cover=smooth(1.05,.88,q);if(!cover)return 0
 const rib=smooth(.012,.004,Math.abs(v)),veins=.5+.5*Math.cos((u*9-Math.abs(v)*16)*TAU*.5)
 return cover*clamp((v>0?.50:.70)+.24*smooth(.6,1,q)+.08*veins-.42*rib)
}
/** Layered peony, outer petals pale and inner petals loaded with pigment. */
function flower(f:Flower,x:number,y:number){
 const dx=x-f.x,dy=y-f.y,r=Math.sqrt(dx*dx+dy*dy)/f.r;if(r>1.08)return -1
 const a=Math.atan2(dy,dx)+f.turn;let out=-1
 for(let k=0;k<4;k++){
  const n=8-k,R=[1,.76,.52,.29][k]!,p=a*n/TAU+k*.37+k*k*.21,cell=Math.floor(p),u=p-cell-.5,wob=.05*noise(cell*2.3,k*3.1,f.r*40|0)
  const edge=R*(.80+wob+.20*Math.pow(Math.cos(u*Math.PI),.55)-.045*Math.pow(Math.cos(u*TAU*1.5),8));if(r>edge+.02)continue
  const line=Math.max(smooth(.035,.012,Math.abs(r-edge)),smooth(.045,.018,Math.abs(Math.abs(u)-.5)*r*TAU/n)*smooth(0,.2,r/R))
  const inner=k<3?[.76,.52,.29][k]!:0,t=clamp((r-inner*.75)/(edge-inner*.75)),vein=smooth(.55,1,Math.cos(u*TAU*4))*(1-t)*.16
  out=Math.max(.10+.07*k+.46*Math.pow(1-t,1.6)+vein,line*.82)
 }
 const seed=smooth(.13,.10,r);return Math.max(out,seed*(.55+.4*Math.max(0,Math.cos(a*7)*Math.cos(r*70))))
}
/** Blue-and-white porcelain: cobalt peonies painted under a thick, wet, faintly blue glaze. */
export default {
 kind:'material',id:'porcelain',title:'Porcelain',
 create:ctx=>{const bins=made[ctx.mode]??=compose(ctx.mode==='front'?front:back);return surface(ctx,{
  id:'porcelain-'+ctx.mode,ink:'#14265f',accent:'#9b3a24',background:'#f1efed',relief:.6,
  material:{ior:1.5,clearcoat:1,clearcoatRoughness:.045,specularIntensity:.6},
  edge:{color:0xe9edf0,roughness:.2,clearcoat:1},
  paint(x,y,o){
   const bx=x+.018*noise(x*5,y*5,3),by=y+.018*noise(x*5,y*5,8);const band=rimBand(x,y);let d=Math.max(0,band)
   const near=bins[Math.min(12,Math.floor(y*2))*20+Math.min(19,Math.floor(x*2))]
   if(near){
   if(band<0){for(const s of near.vines){if(bx<s.x0||bx>s.x1||by<s.y0||by>s.y1)continue
    const p=s.p;for(let i=2;i<p.length;i+=2){const ax=p[i-2]!,ay=p[i-1]!,ex=p[i]!-ax,ey=p[i+1]!-ay,k=clamp(((bx-ax)*ex+(by-ay)*ey)/(ex*ex+ey*ey)),ox=bx-ax-ex*k,oy=by-ay-ey*k,m=Math.sqrt(ox*ox+oy*oy);if(m<.034)d=Math.max(d,.72*smooth(.034,.014,m))}}
   for(const l of near.leaves)d=Math.max(d,leaf(l,bx,by))}
   for(const f of near.flowers){const v=flower(f,bx,by);if(v>=0)d=v}
   }
   const m=Math.min(x,10-x,y,6.25-y);if(m<.045)d=0
   const pool=fbm(x*2.2,y*2.2,2,12),heap=d?smooth(.25,.7,noise(x*13,y*13,16)):0;if(d>0)d=clamp(d*(1+.22*pool)+.16*heap*smooth(.4,.7,d))
   const c=ramp(cobalt,d),body=1-.008*pool-.05*smooth(.10,0,m)
   o.r=c[0]*body;o.g=c[1]*body;o.b=c[2]*body
   o.h=.0016*pool-.0008*d;o.rough=mix(.32,.38,d)
  },
  glsl:{body:/* glsl */`
   // Glaze is never perfectly level: slow orange-peel bends the window reflection.
   clearcoatNormal=normalize(clearcoatNormal+vec3(.012*sin(vCard.x*2.3+sin(vCard.y*1.9)),.012*sin(vCard.y*2.7+sin(vCard.x*1.4)),0.));
   // Studio window mirrored in the pillowed glaze: curved panes hugging the upper-left shoulder.
   vec2 q=vCard-vec2(-3.1+uLook.x*.9,2.05+uLook.y*.5);q.y+=.055*q.x*q.x;q.x+=.25*q.y;
   vec2 b=smoothstep(vec2(1.45,.46),vec2(1.30,.36),abs(q));float bar=smoothstep(.03,.07,abs(q.x-.1))*b.x*b.y*(.55+.45*smoothstep(-.5,.5,q.y));
   vec2 e=vec2(4.98,3.1)-abs(vCard);float lip=exp(-pow((min(e.x,e.y)-.075)/.03,2.))*(.4+.6*smoothstep(-2.,3.,vCard.y-vCard.x*.5));
   diffuseColor.rgb*=vec3(.93,.95,.985);
   totalEmissiveRadiance+=vec3(.95,.98,1.)*(bar*.16+lip*.18);`}
 })}
} satisfies MaterialAsset
