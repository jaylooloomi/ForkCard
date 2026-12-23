import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { fbm, hash, mix, mixRGB, noise, rgb, smooth } from '../../kit/noise.ts'

const PX=.62,PY=.54,R=.43
const brass=rgb('#c6a866'),tarnish=rgb('#97824d'),bright=rgb('#e6d093')
/** Clockmaker's movement plate: overlapping rows of engine-turned perlage under a trace of tarnish. */
export default {
 kind:'material',id:'brass',title:'Brass',
 create:ctx=>surface(ctx,{
  id:'brass',ink:'#1b1505',accent:'#5a3b06',background:'#c59f51',relief:.6,
  edge:{color:0x9c8340,metalness:1,roughness:.32},
  paint(x,y,o){
   // The last abrasive peg to touch the plate owns the texel, exactly like real spotting.
   let rr=1,id=0
   for(let j=Math.floor(y/PY)+2;j>=Math.floor(y/PY)-1&&rr===1;j--)for(let i=Math.floor(x/PX)+2;i>=Math.floor(x/PX)-1;i--){
    const dx=x-(i+.5*(j&1))*PX,dy=y-j*PY;if(dx*dx+dy*dy<R*R){id=hash(i,j,3);const wx=dx-.02*(id-.5),wy=dy-.02*(hash(i,j,2)-.5);rr=Math.min(.999,Math.sqrt(wx*wx+wy*wy)/R);break}
   }
   const calm=smooth(.35,.95,x)*(1-smooth(6.55,7.3,x))*smooth(1.25,1.85,y),rings=(noise(rr*26,id*9,3)+.6*noise(rr*43,id*17,5))*(1-.35*calm),lip=smooth(.86,.99,rr)*(1-.45*calm),cloud=fbm(x*.6,y*.6,3,12),fine=noise(x*40,y*40,19)
   const edge=Math.min(x,10-x,y,6.25-y),age=smooth(.0,.6,.42*cloud+.55*(1-smooth(0,.75,edge)))
   let c=mixRGB(brass,tarnish,.75*age+.1*(id-.5));c=mixRGB(c,bright,.35*lip*(1-age)*.7)
   const l=1+.085*rings+.02*fine;o.r=c[0]*l;o.g=c[1]*l;o.b=c[2]*l
   o.metal=1;o.rough=mix(.30,.42,age)+.06*rings;o.h=.0011*rings+.0022*lip
  },
  glsl:{head:`
   vec3 peg(vec2 p){
    vec2 g=floor(p/vec2(${PX},${PY}));
    for(int j=2;j>=-1;j--){float y=(g.y+float(j)),odd=mod(y,2.);for(int i=2;i>=-1;i--){vec2 c=vec2((g.x+float(i)+.5*odd)*${PX},y*${PY}),d=p-c;float l=length(d);if(l<${R})return vec3(d,l/${R});}}
    return vec3(0,0,1);}`,
   body:`
   vec3 k=peg(vCard+vec2(5.,3.125));
   // Concentric grooves reflect a bow-tie that turns as the plate is tilted.
   vec2 a=normalize(k.xy+1e-4),l=normalize(vec2(-.62,.78)+vec2(uLook.x*1.3,uLook.y*.9));
   float bow=pow(abs(dot(a,l)),5.)*smoothstep(.02,.35,k.z);
   float sweep=exp(-pow((vCard.x*.8+vCard.y*.6+1.6-uLook.x*2.)/2.6,2.));
   // Same pegs behind the text, struck with a lighter hand.
   float calm=smoothstep(-4.65,-4.05,vCard.x)*(1.-smoothstep(1.55,2.3,vCard.x))*smoothstep(-1.87,-1.27,vCard.y);
   // On the back a pool of light sits under the QR code and its caption; the front window covers the same spot.
   float pool=smoothstep(1.2,2.0,vCard.x)*smoothstep(5.1,4.35,vCard.x)*smoothstep(-1.1,-.3,vCard.y)*smoothstep(3.2,2.6,vCard.y);
   calm=max(calm,smoothstep(1.35,.75,abs(vCard.x-3.2))*smoothstep(.52,.24,abs(vCard.y+.18)));
   diffuseColor.rgb*=(mix(.84+.50*bow,.93+.31*bow,calm)+.24*sweep)*(1.+.36*pool);`}
 })
} satisfies MaterialAsset
