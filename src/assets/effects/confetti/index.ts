import * as THREE from 'three'
import type { EffectAsset } from '../../contract'
import { createFx, FX_BOX } from '../../kit/fx.ts'
import { TAU, clamp, fract, smooth } from '../../kit/noise.ts'

/** Party cannon aftermath: real curled paper, foil and paper-spring streamers, lit by the card's own studio and casting shadows on it. */
export default {
 kind:'effect',id:'confetti',title:'Confetti',
 create:ctx=>createFx(ctx,'confetti',fx=>{
  const seeds=(n:number,k:number)=>Array.from({length:n},()=>Array.from({length:k},()=>fx.rand()))
  /** Strip curled around its short axis, like cut tissue that has been in a pocket. */
  const strip=(w:number,h:number,curl:number,round=false)=>{
   const g=round?new THREE.CircleGeometry(w,18):new THREE.PlaneGeometry(w,h,2,8),p=g.getAttribute('position')
   for(let i=0;i<p.count;i++){const y=p.getY(i),x=p.getX(i),a=y*curl;p.setXYZ(i,x+y*y*.12,Math.abs(curl)>.01?Math.sin(a)/curl:y,(1-Math.cos(a))/curl+x*y*.35)}
   g.computeVertexNormals();return g
  }
  /** Paper spring: the coil loosens towards its tail. */
  const spring=()=>{
   const n=fx.mobile?44:72,p:number[]=[],ix:number[]=[]
   for(let i=0;i<=n;i++){const u=i/n,a=u*TAU*4.4,r=.075+.085*u,y=(u-.5)*1.05,s=.042*(1-.35*u);for(const e of [-1,1])p.push(Math.cos(a)*r,y+e*s,Math.sin(a)*r);if(i<n){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g
  }
  const paper=(o:THREE.MeshPhysicalMaterialParameters={})=>new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.62,side:THREE.DoubleSide,transparent:true,depthWrite:false,depthTest:false,...o})
  const shade=new THREE.MeshBasicMaterial({color:0x2b1830,side:THREE.DoubleSide,transparent:true,depthWrite:false,depthTest:false,opacity:fx.dark>.5?.42:.20})
  const palette=['#f2453d','#ffab1f','#0f9d94','#f2453d','#ff8fa3','#ffab1f','#6a2c91','#0f9d94']
  type Pose=(o:THREE.Object3D,i:number,t:number)=>void
  /** Terminal-velocity fall with a flutter that slides the sheet sideways as it tilts. */
  const fall=(n:number,near:(k:number)=>number,speed:number,spin:number):Pose=>{
   const s=seeds(n,7),kept=fx.mobile?Math.ceil(n*.65):n // near pieces survive the phone budget
   return(o,i,t)=>{
    const [a,b,c,d,e,f,g]=s[i] as [number,number,number,number,number,number,number],k=i/kept,size=near(k),v=speed*(.55+.45*size)*(.8+.4*a),u=fract(b+t*v/6.6),w=.9+c*1.3,ph=d*TAU
    // Loose drifts rather than an even curtain: columns bunch together and part again.
    const lane=fract(i*.61803+e*.12),x=(lane-.5)*9.6+.55*Math.sin(lane*TAU*2+t*.13)
    const tilt=Math.sin(t*w+ph)
    o.position.set(x+tilt*.30*size,3.35-u*6.7+.10*Math.cos(t*w*2+ph*2)*size,0)
    o.rotation.set(t*spin*(.6+f)+ph,tilt*1.1,g*TAU+t*(f-.5)*1.4+tilt*.5)
    o.scale.setScalar(size*smooth(0,.05,u)*smooth(1,.95,u))
   }
  }
  const layer=(count:number,geo:THREE.BufferGeometry,mat:THREE.Material,pose:Pose,lift:number,z:number,tint?:(i:number)=>string)=>{
   geo.computeBoundingBox();const reach=geo.boundingBox!.getSize(new THREE.Vector3()).length()*.5+geo.boundingBox!.getCenter(new THREE.Vector3()).length()
   const hold=(o:THREE.Object3D)=>{const e=reach*o.scale.x,x=FX_BOX.x-e,y=FX_BOX.y-e;o.position.x=clamp(o.position.x,-x,x);o.position.y=clamp(o.position.y,-y,y)}
   const m=fx.pieces(count,geo.clone(),shade,(o,i,t)=>{pose(o,i,t);const h=lift*o.scale.x;o.position.x+=h;o.position.y-=h*1.5;hold(o)});m.position.z=1.12
   const top=fx.pieces(count,geo,mat,(o,i,t)=>{pose(o,i,t);hold(o)},tint);top.position.z=z
  }
  layer(104,strip(.18,.28,4.6),paper(),fall(104,k=>.62+1.05*k*k,.62,1.7),.10,1.22,i=>palette[i%palette.length]!)
  layer(34,strip(.12,.12,2.4,true),paper({metalness:1,roughness:.24,color:0xffffff,envMapIntensity:1.7}),fall(34,k=>.6+.75*k,.52,2.3),.09,1.24,i=>i%3?'#f2b63c':'#f3f0ee')
  layer(9,spring(),paper({roughness:.48}),fall(9,k=>.85+.85*k,.40,.35),.14,1.26,i=>['#0f9d94','#f2453d','#ffab1f','#ff8fa3'][i%4]!)
  /* one breath of tissue specks far behind, and soft out-of-focus pieces brushing the lens */
  fx.sprites(60,/* glsl */`varying float vB;void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade){
   float t=fract(s.x+uTime*mix(.05,.085,s.y)),b=step(.94,i);vB=b;
   pos=vec3(mix(-4.7,4.7,s.z)+.2*sin(uTime*(.6+s.w)+s.x*30.),mix(3.,-3.,t),0.);float c=cos(uTime*(1.5+2.*s.w)+s.y*40.);size=mix(vec2(.035,.035*(.25+.75*abs(c))),vec2(.24,.16*(.35+.65*abs(c))),b);angle=s.w*6.28+uTime*(s.z-.5);fade=smoothstep(0.,.06,t)*smoothstep(1.,.94,t);}`,
  /* glsl */`varying float vB;vec4 fx(vec2 q,vec4 s,float fade){vec3 c=s.z<.34?vec3(.95,.27,.24):s.z<.67?vec3(1.,.67,.12):vec3(.06,.62,.58);vec2 a=abs(q);float e=mix(.12,.85,vB),m=smoothstep(1.,1.-e,a.x)*smoothstep(1.,1.-e,a.y);return body(c*(.8+.2*q.y),m*fade*mix(.75,.34,vB));}`).position.z=1.3
 },3)
} satisfies EffectAsset
