import type { MaterialAsset } from '../../contract'
import { surface, type Texel } from '../../kit/surface.ts'
import { clamp, hash, mix, noise, ramp, rgb, smooth } from '../../kit/noise.ts'

const tones=['#ab8350','#c49e6b','#d6b585','#e6cca1'].map(rgb),cloth=rgb('#e9d9b9')
const P=.96,G=.088,WV=.062,WD=.062,Q=Math.SQRT1_2
const near=(v:number,p:number)=>v-Math.round(v/p)*p
// Diagonals run half a pitch off the crossings: that is what cuts every square hole into an octagon.
const diag=(v:number)=>{const p=P*Q;return v-(Math.floor(v/p)+.5)*p}
/** Signed clearance to the nearest strand: negative inside cane. Used for the cast shadow. */
function gap(x:number,y:number){
 const a=near(x,P),b=near(y,P),d=diag((x+y)*Q),e=diag((x-y)*Q)
 return Math.min(Math.abs(Math.abs(a)-G)-WV,Math.abs(Math.abs(b)-G)-WV,Math.abs(d)-WD,Math.abs(e)-WD)
}
// One bentwood binder: down the left side, round the corner, along the bottom. Above and right of it the
// seat is close-woven, so every line of type and the QR caption lie on flat splints.
const BX=.65,BY=1.58,BR=.50,BW=.066
function binder(x:number,y:number){
 const u=BX+BR-x,v=BY+BR-y
 if(u>0&&v>0)return{d:Math.hypot(u,v)-BR,l:-Math.atan2(v,u)*BR}
 return v>u?{d:v-BR,l:-Math.PI/2*BR+u}:{d:u-BR,l:-v}
}
/** Round reed: q across −1..1, l along. */
function reed(q:number,l:number,pitch:number,o:Texel){
 const z=Math.sqrt(Math.max(0,1-q*q)),f=noise(l*1.3,q*5.5,5),t=Math.abs(near(l+.05*q,pitch)),tie=smooth(.040,.032,t),lip=smooth(.062,.040,t)*(1-tie)
 const c=ramp(tones,.52+.12*f+.2*tie),k=(.62+.38*z)*(1-.22*lip);o.r=c[0]*k;o.g=c[1]*k;o.b=c[2]*k;o.h=.055*z+.018*tie*z+.0012*f;o.rough=.38;o.ao=.7+.3*z
}
const S=.112
/** Herringbone 2/2: does the upright splint lie on top at this crossing? */
const upright=(i:number,j:number)=>{const c=(i%28+28)%28;return((c<14?c:27-c)+j&3)<2}
/** Six-way hand caning over natural cloth, bound by a lashed reed to a close-woven herringbone panel of the same cane. */
export default {
 kind:'material',id:'rattan',title:'Rattan',
 create:ctx=>surface(ctx,{
  id:'rattan',ink:'#2a1606',accent:'#7a4615',background:'#e3bb87',relief:.62,
  material:{clearcoat:.4,clearcoatRoughness:.28},
  edge:{color:0xb98645,roughness:.5},
  paint(x0,y0,o){
   const rim=Math.min(x0,10-x0,y0,6.25-y0)
   if(rim<.17){reed((rim-.075)/.095,Math.min(y0,6.25-y0)<Math.min(x0,10-x0)?x0-.40:y0-.40,P,o);return}
   const wob=.012*noise(x0*1.1,y0*1.1,1),wob2=.012*noise(x0*1.1,y0*1.1,2),{d:out,l}=binder(x0,y0)
   if(Math.abs(out)<BW){reed(out/BW,l,.24,o);return}
   const under=1-.26*smooth(.075,0,Math.abs(out)-BW)-.16*smooth(.05,0,rim-.17)
   if(out<0){
    // Close weave: the same cane shaved into flat splints, packed edge to edge.
    const X=(x0+wob)/S,Y=(y0+wob2)/S,i=Math.floor(X),j=Math.floor(Y),u=X-i-.5,v=Y-j-.5,up=upright(i,j)
    const q=(up?u:v)*2,e=up?v:u,a=(up?Y:X)*S,id=up?i+400:j+700,s=e<0?-1:1,dives=(up?upright(i,j+s):!upright(i+s,j))?0:1
    const dive=dives*smooth(.20,.5,Math.abs(e)),seam=smooth(.80,1,Math.abs(q)),f=noise(a*1.1+id*5,q*2.4+id*3,11),fine=noise(a*2.6+id*3,q*8,12)
    const c=ramp(tones,clamp(.665+(hash(id,1,1)-.5)*.13+.05*f+.045*fine-(up?.045:0))),k=(1-.075*seam-.085*dive)*under
    o.r=c[0]*k;o.g=c[1]*k;o.b=c[2]*k;o.h=.0055*(1-Math.pow(Math.abs(q),4))-.0045*dive+.0006*fine;o.rough=mix(.44,.54,.5+.5*fine);o.ao=1-.1*Math.max(seam,dive);return
   }
   // Phase the open pattern so a full column of octagons fits the side strip and two full rows the lower band.
   const x=x0-.395-P/2+wob,y=y0-.405-P/2+wob2
   const a=near(x,P),b=near(y,P),ix=Math.round(x/P),iy=Math.round(y/P)
   const d=diag((x+y)*Q),e=diag((x-y)*Q)
   let h=-.05,best=0,along=0,id=0,w=0
   const lay=(off:number,half:number,z:number,l:number,n:number)=>{const q=off/half;if(q<=-1||q>=1)return;const v=z+.024*Math.pow(1-q*q,.55);if(v>h){h=v;best=q;along=l;id=n;w=half}}
   const sx=a<0?-1:1,sy=b<0?-1:1,over=((ix+iy&1)?1:-1)*sx*sy
   // Pairs weave over and under each other; diagonals then lock the crossing.
   const near1=smooth(.17,.05,Math.abs(Math.abs(b)-G)),near2=smooth(.17,.05,Math.abs(Math.abs(a)-G))
   lay(Math.abs(a)-G,WV,.011*over*near1,y,ix*2+(sx>0?1:0));lay(Math.abs(b)-G,WV,-.011*over*near2,x,iy*2+(sy>0?1:0)+90)
   const side=smooth(-.08,.08,Math.abs(a)-Math.abs(b))*2-1
   lay(d,WD,.020+.012*side,(x-y)*Q,Math.floor((x+y)/P)+200);lay(e,WD,.020-.012*side,(x+y)*Q,Math.floor((x-y)/P)+300)
   if(!w){
    const g=gap(x,y),sh=smooth(.10,-.02,gap(x-.055,y+.07)),t=.5*Math.sin(x*62)*Math.sin(y*62)+.35*noise(x*6,y*60,40)+.35*noise(x*60,y*6,41)
    const k=(1-.24*sh-.12*smooth(.05,0,g)+.035*t)*under;o.r=cloth[0]*k;o.g=cloth[1]*k*(1-.02*sh);o.b=cloth[2]*k*(1-.06*sh);o.h=-.05+.0016*t;o.rough=.92;o.ao=1-.2*smooth(.07,0,g);return
   }
   const f=noise(along*1.1+id*5,best*5+id*3,11),fine=noise(along*2.4+id*3,best*14,12),node=Math.exp(-(((near(along+hash(id,3,2)*4,4))/.02)**2))
   const c=ramp(tones,clamp(.60+(hash(id,1,1)-.5)*.34+.13*f+.08*fine-.35*node)),k=(1-.30*Math.pow(Math.abs(best),6))*under
   o.r=c[0]*k;o.g=c[1]*k;o.b=c[2]*k;o.h=h+.0007*fine+.004*node;o.rough=mix(.36,.5,.5+.5*fine);o.ao=1-.25*Math.pow(Math.abs(best),4)
  }
 })
} satisfies MaterialAsset
