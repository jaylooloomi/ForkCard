import type { MaterialAsset } from '../../contract'
import { surface } from '../../kit/surface.ts'
import { cells, clamp, fbm, fract, hash, noise, ramp, rgb, smooth } from '../../kit/noise.ts'

const water=['#062a3d','#0b4159','#135c76','#2a7f97'].map(rgb)
const none={id:0,d1:9}
/** x, y, heading, length, weight of each primary fracture. */
const faults=[[7.0,-.2,1.95,7.4,1],[10.3,3.9,2.80,8.6,.95],[3.0,-.3,.42,7.6,.9],[-.2,5.0,.16,4.6,.6],[-.3,1.75,-.42,4.2,.8],[5.6,6.5,-.62,5.2,.9],[8.9,6.4,-1.9,6.9,.7],[1.5,6.5,-2.2,2.4,.7]].map((s,i)=>({x:s[0]!,y:s[1]!,c:Math.cos(s[2]!),n:Math.sin(s[2]!),l:s[3]!,k:s[4]!,i}))
/** Feather splinters leaving each fault every 1.15 units: offset, side, reach, slope. */
const splinters=faults.map(s=>Array.from({length:9},(_,k)=>({at:(k+.5*hash(k,s.i))*1.15,side:hash(k,s.i,4)>.5?1:-1,h:(.25+.75*hash(k,s.i,6))*1.5,lean:.3+.9*hash(k,s.i,8)})))
/** Each fault wanders only along its own length, so its meander is a table rather than live noise. */
const STEP=48,wander=faults.map(s=>Float32Array.from({length:Math.ceil(s.l*STEP)+3},(_,k)=>.30*noise(k/STEP*.22,s.i*3.1,9)+.035*noise(k/STEP*1.7,s.i*1.7,11)))
/** Frozen lake: black-teal clear ice, fracture curtains and stacked gas bubbles. ORM red = fractures,
 * blue = bubbles; the shader re-reads both at increasing depth to build true parallax sheets. */
export default {
 kind:'material',id:'ice-crystal',title:'Ice crystal',
 create:ctx=>surface(ctx,{
  id:'ice-crystal',ink:'#f6fdff',accent:'#a8ecff',background:'#29677b',relief:.6,
  material:{metalness:0,ior:1.31,clearcoat:1,clearcoatRoughness:.05,specularIntensity:.6,aoMapIntensity:0},edge:{color:0x5fa9bd,roughness:.15,clearcoat:1},
  paint(x,y,o){
   const cloud=fbm(x*.33,y*.4,3,3),wx=x+.035*noise(x*1.6,y*1.1,5),wy=y+.035*noise(x*1.6+5,y*1.1,7);let f=0
   for(const s of faults){
    const i=s.i,u=(wx-s.x)*s.c+(wy-s.y)*s.n;if(u<0||u>s.l)continue
    const v0=-(wx-s.x)*s.n+(wy-s.y)*s.c;if(v0>1.95||v0<-1.95)continue
    const uk=u*STEP,ui=Math.floor(uk),tb=wander[i]!,v=v0-tb[ui]!-(tb[ui+1]!-tb[ui]!)*(uk-ui),taper=smooth(s.l,s.l*.55,u)
    f=Math.max(f,smooth(.022,.003,Math.abs(v))*s.k*(.35+.65*taper))
    // Splinters leave the main fault like feathers.
    const k=Math.floor(u/1.15),p=splinters[i]![k]!,l=u-p.at,w=v*p.side
    if(w>0&&w<p.h&&Math.abs(l)<w*1.2+.06)f=Math.max(f,smooth(.020,.003,Math.abs(l-w*p.lean-.03*noise(w*3,k,13)))*(1-w/p.h)*.55*s.k)
   }
   const zone=smooth(-.05,.35,fbm(x*.45+2,y*.5,2,17)+.32*smooth(4.8,7.5,x)-.10),p=zone?cells(x*2.5,y*2.5,15):none,r=.06+.24*fract(p.id*83),bub=p.id>.45?smooth(r,r*.82,p.d1)*(.45+.55*smooth(r*.4,r,p.d1))*zone:0
   const q=zone?cells(x*8,y*8,19):none,rq=.10+.20*fract(q.id*59),tiny=q.id>.72?smooth(rq,rq*.6,q.d1)*zone:0
   const rim=Math.min(x,10-x,y,6.25-y),frost=rim<.6?smooth(.42,.05,rim+.16*fbm(x*3,y*3,4,21)):0,needle=frost?noise(x*7+y*3,y*30-x*9,23):0,c=ramp(water,clamp(.40+.42*cloud+.10*smooth(2,6,y)))
   const k=frost*(.42+.16*needle);o.r=c[0]+(.80-c[0])*k;o.g=c[1]+(.92-c[1])*k;o.b=c[2]+(.96-c[2])*k
   o.h=-.010*f+.006*cloud+.004*frost*needle;o.rough=.30+.4*frost;o.ao=f;o.metal=clamp(Math.max(bub,tiny*.8))
  },
  glsl:{body:/* glsl */`
   vec2 uv=vMapUv;vec2 tilt=vec2(.62,-.95)+uLook*vec2(-1.1,-1.1);
   // The copy side is quieter; faults stay but their curtains thin out.
   float calm=mix(.34,1.,max(smoothstep(.2,1.9,vCard.x),smoothstep(-1.5,-2.5,vCard.y)));
   vec3 ice=vec3(0.);
   for(int i=0;i<14;i++){
    float z=float(i)/13.;vec2 bend=vec2(sin(vCard.y*.7+1.),cos(vCard.x*.55))*.55;
    float f=texture2D(aoMap,uv-(tilt+bend)*z*vec2(.050,.080),.6+2.6*z).r;
    ice+=mix(vec3(.80,.97,1.),vec3(.06,.44,.54),sqrt(z))*f*(i==0?.42:.21*(1.-z*.80));
   }
   // Gas pancakes: three frozen generations, each lower, bluer and larger.
   vec2 s=vec2(.012,.0195);
   float b0=texture2D(metalnessMap,uv-tilt*s*.25).b,b1=texture2D(metalnessMap,uv*.93+.031-tilt*s*1.2).b,b2=texture2D(metalnessMap,uv*.80+.11-tilt*s*2.4).b;
   ice+=vec3(.62,.86,.92)*b0*.34+vec3(.20,.60,.70)*b1*(1.-b0)*.16+vec3(.06,.36,.46)*b2*(1.-b0)*(1.-b1)*.13;
   totalEmissiveRadiance+=ice*calm;
   // Low sun entering one edge makes the slab glow from inside.
   vec2 g=vCard-vec2(4.2+uLook.x*1.5,-2.2+uLook.y);totalEmissiveRadiance+=vec3(.03,.24,.28)*exp(-dot(g,g)*.085)*.55;
   vec2 q=vCard-vec2(-2.9+uLook.x*.9,2.5+uLook.y*.4);q.y+=.03*q.x*q.x+.05*sin(q.x*3.);vec2 e=smoothstep(vec2(1.9,.20),vec2(1.3,.05),abs(q));totalEmissiveRadiance+=vec3(.8,.95,1.)*e.x*e.y*.05;`}
 })
} satisfies MaterialAsset
