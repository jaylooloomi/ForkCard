import * as THREE from 'three'
import type { EffectAsset } from '../../contract'
import { createFx } from '../../kit/fx.ts'

/** One 27-cell core plus free cubes. The view never leaves the octant where i+j+k is a valid painter's
 * order, so the core can open and close while turning without any depth buffer. */
const VERT=(shadow:boolean,front:boolean)=>/* glsl */`attribute vec4 aSeed,aCell;attribute float aIndex;varying vec3 vN,vO,vF,vC;varying vec4 vS;varying float vK;
mat3 yaw(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}mat3 pitch(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}mat3 roll(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
float snap(float x){float f=fract(x);return floor(x)+smoothstep(.12,.88,f)*smoothstep(0.,1.,f);}
void main(){vec3 v=position;vC=aCell.xyz;vec2 p;float size,lift,fade=1.;mat3 R;
 if(aCell.w>.5){vec3 c=aCell.xyz;float r=length(c),wave=smoothstep(.0,1.,.5-.5*cos(uTime*.62-r*.55)),open=.50+.85*wave*wave;size=${front?'.185':'.135'};
  R=pitch(.60+.10*sin(uTime*.31))*yaw(-.785+.34*sin(uTime*.23));p=vec2(${front?'-2.55,-1.95':'-3.45,-1.78'})+(R*(c*(2.06+open*(.7+.5*aSeed.x)))).xy*size+vec2(0.,.05*sin(uTime*.7));lift=.55+.5*open;vK=1.;}
 else{float near=smoothstep(.88,.92,aIndex),t=fract(aIndex*9.71+aSeed.y+uTime*mix(.012,.026,aSeed.x));size=mix(mix(.045,.20,pow(aIndex,1.6)),${front?'.34':'.23'},near)*mix(.8,1.15,aSeed.w);
  float x=mix(-4.6,4.6,fract(aIndex*4.236+aSeed.x*.15));p=vec2(x+.35*sin(t*6.28+aSeed.z*20.),mix(-3.5,3.5,t));if(near>.5)p=vec2(mix(-5.9,5.9,t),mix(-2.7,-1.9,aSeed.z)+.25*sin(uTime*.4+aSeed.x*20.));float a=uTime*mix(.16,.30,aSeed.w)+aSeed.z*20.;
  R=pitch(.60+.35*sin(a*.7))*yaw(-.785+1.5708*snap(a))*roll(.22*sin(a*.9+aSeed.x*9.)+1.5708*snap(a*.37+aSeed.y*7.));lift=.7+near;vK=0.;fade=1.-.35*(1.-smoothstep(1.,2.,p.x))*smoothstep(-.8,.7,p.y);}
 vec3 w=R*v;vN=R*normal;vO=v;vS=aSeed;vF=vec3(fade,size,lift);p+=w.xy*size${shadow?'*1.14+vec2(.62,-.86)*lift*size':''};gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}`
const FRAG=/* glsl */`varying vec3 vN,vO,vF,vC;varying vec4 vS;varying float vK;
void main(){vec3 a=abs(vO),q=a.x>.999?a.yzz:a.y>.999?a.xzz:a.xyy;float edge=1.-max(q.x,q.y),fw=fwidth(edge);
 vec3 n=normalize(vN);vec3 L=normalize(vec3(-.55,.75,.55));

 float dif=max(0.,dot(n,L)),top=max(0.,n.y);
 // One ink-to-porcelain ramp with a rare coral accent; the core is graded bottom to top.
 float g=mix(vS.w,clamp(vC.y*.36+.46+(vS.x-.5)*.34,0.,1.),vK);vec3 pal=mix(vec3(.13,.17,.42),vec3(.12,.46,.62),smoothstep(0.,.42,g));pal=mix(pal,vec3(.62,.84,.84),smoothstep(.40,.72,g));pal=mix(pal,vec3(.97,.95,.90),smoothstep(.72,.95,g));if(vS.z>mix(.85,.93,vK))pal=vec3(1.,.42,.27);
 vec3 c=pal*(mix(vec3(.30,.30,.46),vec3(1.06,1.02,.96),dif*.75+top*.25));
 // Satin face gradient, soft-box reflection and light bounced from neighbours.
 float box=smoothstep(.55,.0,abs(vO.x*.55+vO.y*.8+vO.z*.35-.35+.6*sin(uTime*.4+vS.x*6.)));c+=vec3(1.,.97,.92)*box*(.05+.16*dif);c*=.90+.16*smoothstep(-1.,1.,vO.y);
 float bevel=smoothstep(.075+fw,.02,edge),occ=smoothstep(.0,.8,edge);c*=mix(1.,.90+.12*occ,vK);c=mix(c,mix(pal,vec3(1.),.55)*(.50+.55*dif+.30*top),bevel*.62);
 // The core lamp only reaches faces that look at it, so light spills out as the cells part.
 vec3 toCore=-(vC*2.06+vO);vec3 on=step(vec3(.999),a)*sign(vO);float lamp=vK*max(0.,dot(on,normalize(toCore)))/(1.+.05*dot(toCore,toCore))*(.8+.2*sin(uTime*1.4));c=mix(c,vec3(1.,.70,.30)*1.05,clamp(lamp*1.15,0.,.92));c=mix(c,vec3(1.,.95,.80),smoothstep(.72,1.,lamp)*.8);
 gl_FragColor=vec4(min(c,1.),1.)*vF.x;}`
const SHADOW=/* glsl */`varying vec3 vN,vO,vF;varying vec4 vS;varying float vK;void main(){float k=mix(.075,.13,vK*0.);gl_FragColor=vec4(vec3(.10,.08,.16)*k,k)*(1.+uDark*.6);}`
export default {
 kind:'effect',id:'floating-cubes',title:'Floating cubes',
 create:ctx=>createFx(ctx,'floating-cubes',fx=>{
  const free=fx.mobile?22:36,n=free+27,seed=new Float32Array(n*4).map(()=>fx.rand()),cell=new Float32Array(n*4),index=new Float32Array(n)
  const cells:number[][]=[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++)cells.push([i,j,k]);cells.sort((a,b)=>a[0]!+a[1]!+a[2]!-b[0]!-b[1]!-b[2]!)
  const far=Math.round(free*.6)
  for(let i=0;i<n;i++){const core=i-far;if(core>=0&&core<27)cell.set([...cells[core]!,1],i*4);else index[i]=((core<0?i:i-27)+.5)/free}
  const glow=()=>fx.sprites(2,/* glsl */`void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){float o=.5-.5*cos(uTime*.62-.8);pos=vec3(vec2(${fx.face==='front'?'-2.55,-1.95':'-3.45,-1.78'})+vec2(0.,.05*sin(uTime*.7)),0.);size=vec2(${fx.face==='front'?'.86':'.62'}*(.8+.25*o));angle=0.;fade=i>.5?0.:.35+.65*o;}`,/* glsl */`vec4 fx(vec2 q,vec4 s,float fade){float d=length(q);return glow(vec3(1.,.60,.20),pow(max(0.,1.-d),1.9)*fade,smoothstep(.42,.0,d)*fade*.8);}`)
  for(const shadow of [true,false]){
   if(!shadow)glow()
   const box=new THREE.BoxGeometry(2,2,2),g=new THREE.InstancedBufferGeometry();g.index=box.index;g.setAttribute('position',box.getAttribute('position'));g.setAttribute('normal',box.getAttribute('normal'))
   g.setAttribute('aSeed',new THREE.InstancedBufferAttribute(seed,4));g.setAttribute('aCell',new THREE.InstancedBufferAttribute(cell,4));g.setAttribute('aIndex',new THREE.InstancedBufferAttribute(index,1));g.instanceCount=n
   const m=fx.material(VERT(shadow,fx.face==='front'),shadow?SHADOW:FRAG);m.side=THREE.FrontSide
   const mesh=new THREE.Mesh(g,m);mesh.position.z=1.1;mesh.frustumCulled=false;mesh.name=shadow?'cube-shadows':'cubes';fx.group.add(mesh)
  }
 })
} satisfies EffectAsset
