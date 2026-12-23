import * as THREE from 'three'
import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'
import { clamp, fbm, fract, hash, mix } from '../../kit/noise.ts'

/** Right half of a sugar-maple blade, tip to stem, and its primary veins. */
const RIM=[0,1,.05,.85,.16,.77,.125,.67,.20,.58,.13,.34,.29,.42,.33,.55,.44,.50,.57,.61,.79,.64,.71,.48,.78,.37,.62,.29,.61,.19,.38,.05,.55,.03,.66,.08,.92,-.07,.75,-.15,.71,-.26,.48,-.23,.53,-.34,.55,-.48,.39,-.42,.25,-.47,.03,-.38]
const VEINS=[[0,.95],[.72,.59],[.84,-.075],[.49,-.43]] as const
const ROOT=-.385
const seg=(x:number,y:number,ax:number,ay:number,bx:number,by:number)=>{const dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy));return[Math.hypot(x-ax-dx*t,y-ay-dy*t),t] as const}
/** R signed distance, G vein relief, B stem mask, A mottling. */
const baked=new Map<number,Uint8Array<ArrayBuffer>>()
function paint(size:number){
 const ready=baked.get(size);if(ready)return ready
 const d=new Uint8Array(size*size*4);baked.set(size,d)
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const u=(i+.5)/size*2-1,v=(j+.5)/size*2-1,x=u+.035*Math.sin(v*5+1),y=v+.03*Math.sin(u*4),X=Math.abs(x);let m=9,inside=false
  for(let k=0;k<RIM.length;k+=2){const n=(k+2)%RIM.length,ax=RIM[k]!,ay=RIM[k+1]!,bx=k+2<RIM.length?RIM[n]!:0,by=k+2<RIM.length?RIM[n+1]!:ROOT;m=Math.min(m,seg(X,y,ax,ay,bx,by)[0]);if((ay>y)!==(by>y)&&X<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside}
  let vein=0;if(inside)for(const [tx,ty] of VEINS){const [q,t]=seg(X,y,0,ROOT,tx,ty);vein=Math.max(vein,Math.exp(-((q/(.021*(1.15-t)))**2)))
   const len=Math.hypot(tx,ty-ROOT),nx=tx/len,ny=(ty-ROOT)/len
   for(let b=1;b<5;b++)for(const side of tx?[1,-1]:[1]){const s=(b*.19+(side>0?0:.07))*len,l=.30*(1-s/len)+.05,ox=nx*s,oy=ROOT+ny*s,dx=nx*.72+ny*.69*side,dy=ny*.72-nx*.69*side,[z,p]=seg(X,y,ox,oy,ox+dx*l,oy+dy*l);vein=Math.max(vein,.62*Math.exp(-((z/(.012*(1.2-p)))**2)))}}
  const stem=seg(x,y,0,ROOT,.10,-.97),st=clamp((.026-.008*stem[1]-stem[0])*60+.5),o=(j*size+i)*4
  d[o]=clamp(.5+(inside?-m:m)*1.2)*255;d[o+1]=vein*255;d[o+2]=st*255;d[o+3]=clamp(.5+.8*fbm(u*3.2,v*3.2,4,12))*255
 }
 return d
}
// Both faces share one painted leaf; each card still owns and frees its own texture.
function bake(size:number){
 const t=new THREE.DataTexture(paint(size),size,size);t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t
}
const VERT=(shadow:boolean)=>/* glsl */`varying vec2 vU;varying vec3 vN;varying float vF,vId;
void main(){vec3 c=instanceMatrix[3].xyz;float k=length(instanceMatrix[0].xyz);vU=uv;vId=float(gl_InstanceID);vN=normalize(mat3(instanceMatrix)*normal);
 vec2 room=vec2(4.98,3.1)-1.62*k-abs(c.xy);vF=smoothstep(.0,.3,min(room.x,room.y));
 vec4 w=instanceMatrix*vec4(position,1.);${shadow?'w.xy+=vec2(.20,-.32)*k+vec2(.02,-.03);':''}gl_Position=projectionMatrix*modelViewMatrix*w;}`
const HEAD=/* glsl */`varying vec2 vU;varying vec3 vN;varying float vF,vId;uniform sampler2D uLeaf;uniform float uNear;\n`

/** October in Kyoto: veined maple leaves turning over in a cool cross-wind, lit through by a low sun. */
export default {
 kind:'effect',id:'maple-leaves',title:'Maple leaves',
 create:ctx=>createFx(ctx,'maple-leaves',fx=>{
  const g=new THREE.PlaneGeometry(2,2,12,12),p=g.getAttribute('position');for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),r=x*x+y*y;p.setZ(i,.30*x*x*(.4+y)+.16*y*y+.10*Math.sin(x*4+y*2)*r-.1)}g.computeVertexNormals()
  const total=fx.mobile?Math.ceil(54*.65):54,u={uLeaf:{value:bake(fx.mobile?144:192)},uNear:{value:total-3}}
  fx.field(/* glsl */`vec4 fx(vec2 p){float n=fbm(rot(.5)*vec2(p.x*.3-uTime*.04,p.y*.5+uTime*.03));float a=smoothstep(3.,-3.1,p.y)*(.3+n);
   return body(mix(vec3(.98,.70,.36),vec3(.42,.17,.05),uDark),a*mix(.40,.42,uDark));}`)
  const pose=(o:THREE.Object3D,i:number,t:number)=>{
   const h=(k:number)=>hash(i,k,31),q=i/total,big=i>=total-3,size=big?mix(.60,.72,h(0)):mix(.15,.43,q)*mix(.85,1.15,h(0)),life=t*mix(.05,.082,q)*mix(.8,1.2,h(1))*(big?1.3:1)+h(2),n=fract(life),c=Math.floor(life),s=n*mix(6,10,h(4))+h(3)*40+c
   o.position.set(mix(-5.4,4.8,hash(i,c,77))+n*1.3+.7*Math.sin(t*.27)*(.5+q)+.62*Math.sin(s),3.4-6.8*n+.17*Math.cos(s*2),0)
   // The blade banks into each swing, then flips over once or twice on the way down.
   o.rotation.set(.62*Math.cos(s)+(h(5)>.72?n*6.283*Math.round(mix(1,2,h(6))):.35*Math.sin(t*.6+i)),.70*Math.sin(s+.6)+(h(7)>.5?.35:-.35),h(8)*6.283+t*mix(-.42,.42,h(9))+.45*Math.sin(s),'ZYX');o.scale.setScalar(size)}
  const leaves=fx.pieces(54,g,fx.material(VERT(false),HEAD+/* glsl */`void main(){
   vec4 k=texture2D(uLeaf,vU);float soft=step(uNear,vId),d=k.r-.5,e=fwidth(k.r)*.7+.006+soft*.09,blade=smoothstep(e,-e,d),a=max(blade,k.b*(1.-soft*.6))*vF*mix(1.,.78,soft);if(a<.004)discard;
   float h=h11(vId*3.7+1.),h2=h11(vId*9.1+4.),r=length(vU-vec2(.5,.38))*2.;
   vec3 a0=h<.38?vec3(.74,.07,.04):h<.66?vec3(.92,.25,.04):h<.86?vec3(.96,.50,.06):vec3(.93,.70,.13);
   vec3 b0=h<.38?vec3(.93,.26,.06):h<.66?vec3(.98,.55,.10):h<.86?vec3(.86,.22,.04):vec3(.90,.42,.05);
   vec3 c=mix(b0,a0,smoothstep(.15,.85,r+(k.a-.5)*1.6));c=mix(c,vec3(.50,.55,.12),smoothstep(.62,.95,h2)*smoothstep(.75,.1,r)*.6);
   c*=1.-.38*smoothstep(.60,.80,k.a+smoothstep(-.10,.0,d)*.22);c*=1.-.25*smoothstep(-.05,.0,d);
   float f=gl_FrontFacing?1.:-1.;vec3 n=normalize(vN)*f;vec2 dv=vec2(dFdx(k.g),dFdy(k.g));n=normalize(n+vec3(-dv*1.3*f,0.)*(1.-soft));vec3 L=normalize(vec3(-.42,.60,.68));float l=dot(n,L);
   c=mix(c,mix(c*1.25+vec3(.12,.07,.0),c*.55,step(0.,-f)),k.g*.72*(1.-soft));
   c=f<0.?mix(c,vec3(dot(c,vec3(.33)))*1.15,.22):c;
   vec3 lit=c*(.50+.72*max(0.,l))+c*c*vec3(1.1,.72,.35)*(max(0.,-l)*.9+.24*(1.-abs(n.z)));lit+=vec3(1.,.9,.75)*pow(max(0.,dot(n,normalize(L+vec3(0,0,1)))),26.)*.20*step(0.,f);
   lit=mix(vec3(.36,.10,.05),lit,max(blade,.0));gl_FragColor=vec4(lit*mix(1.,.92,soft),1.)*a;}`,u),pose)
  const s=new THREE.InstancedMesh(g,fx.material(VERT(true),HEAD+/* glsl */`void main(){float d=texture2D(uLeaf,vU,3.).r-.5,a=smoothstep(.10,-.12,d)*vF*mix(.30,.45,uDark)*(1.-step(uNear,vId));if(a<.004)discard;gl_FragColor=vec4(mix(vec3(.30,.13,.05),vec3(0.),uDark)*a,a);}`,u),leaves.count)
  s.instanceMatrix=leaves.instanceMatrix;s.frustumCulled=false;s.position.z=1.15;s.renderOrder=-1;fx.group.add(s)
 },5)
} satisfies EffectAsset
