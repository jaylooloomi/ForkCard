import * as THREE from 'three'
import type { ArtworkContext, ArtworkInstance, AssetFrame } from '../contract'
import { random } from './noise.ts'

/** Whole-card effect compositor. Colours are authored in display sRGB and written premultiplied:
 * rgb adds light, alpha removes what is behind. That lets one draw glow, tint and occlude. */
export const FX_GLSL=/* glsl */`
uniform float uTime,uDark;uniform vec2 uLook;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vnoise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,v=0.;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<FX_OCTAVES;i++){v+=a*vnoise(p);p=m*p+3.1;a*=.5;}return v;}
vec2 curl(vec2 p){float e=.08;return vec2(vnoise(p+vec2(0,e))-vnoise(p-vec2(0,e)),vnoise(p-vec2(e,0))-vnoise(p+vec2(e,0)))/(2.*e);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}
/* Emissive light that reads on ANY stock. halo 0..1 = coloured glow, core 0..1 = white-hot centre.
   Dark cards: true additive light. Light cards: saturated pigment with a bright core, so it never washes out. */
vec4 glow(vec3 c,float halo,float core){
 halo=clamp(halo,0.,1.);core=clamp(core,0.,1.);
 vec4 dark=vec4(c*halo+vec3(1.)*core,max(core*.9,halo*.18));
 vec3 deep=c*c*.55+c*.38;float a=pow(halo,.68)*.94;vec4 light=vec4(mix(deep,c,halo)*a,a);light=vec4(mix(light.rgb,mix(vec3(1.),c,.08),core),max(light.a,core));
 return mix(light,dark,uDark);}
/* Opaque-ish body (leaf, petal, smoke…) */
vec4 body(vec3 c,float a){return vec4(c*a,a);}
/* Composite b over a, both premultiplied */
vec4 over(vec4 a,vec4 b){return vec4(b.rgb+a.rgb*(1.-b.a),b.a+a.a*(1.-b.a));}
`
export const FX_BOX={x:4.98,y:3.1}
const luminance=(hex:string)=>{const n=parseInt(hex.slice(1),16),f=(v:number)=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(n>>16&255)+.7152*f(n>>8&255)+.0722*f(n&255)}
type Uniforms=Record<string,{value:unknown}>
export type FxUpdate=(time:number,frame:AssetFrame)=>void
export class Fx{
 readonly group=new THREE.Group();readonly mobile:boolean;readonly rand:()=>number;readonly face:'front'|'back'
 /** 0 on pale stock … 1 on dark stock. */
 readonly dark:number
 readonly uniforms
 constructor(ctx:ArtworkContext){this.mobile=ctx.mobile;this.face=ctx.mode;this.rand=random(ctx.seed);const l=luminance(ctx.backdrop??'#f4e5d0');this.dark=l<.12?1:l>.3?0:1-(l-.12)/.18;this.uniforms={uTime:{value:0},uDark:{value:this.dark},uLook:{value:new THREE.Vector2()}}}
 material(vertexShader:string,fragmentShader:string,uniforms:Uniforms={}){
  const m=new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,premultipliedAlpha:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneMinusSrcAlphaFactor,uniforms:{...this.uniforms,...uniforms},vertexShader:'#define FX_OCTAVES '+(this.mobile?3:5)+'\n'+FX_GLSL+vertexShader,fragmentShader:'#define FX_OCTAVES '+(this.mobile?3:5)+'\n'+FX_GLSL+fragmentShader})
  m.userData.premultiplied=true;return m
 }
 /** Full-card shader. Write `vec4 fx(vec2 p)`; p is card units (x ±4.98, y ±3.1, edge to edge). Return premultiplied colour. */
 field(fragment:string,uniforms:Uniforms={}){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(FX_BOX.x*2,FX_BOX.y*2),this.material('varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}','varying vec2 vP;\n'+fragment+'\nvoid main(){vec4 c=fx(vP);if(c.a+c.r+c.g+c.b<.004)discard;gl_FragColor=c;}',uniforms));m.position.z=1;m.frustumCulled=false;this.group.add(m);return m
 }
 /** GPU-animated billboards. Each has `vec4 aSeed` (0..1 randoms) and float aIndex (0..1).
  * vertex: write `void place(vec4 s,float i,out vec3 pos,out vec2 size,out float angle,out float fade)`
  *   — pure function of uTime. pos.xy card units; size half-extent; fade 0..1 is available as vFade.
  * fragment: write `vec4 fx(vec2 q,vec4 s,float fade)`; q −1..1 in the sprite, return premultiplied colour.
  * Sprites are clamped so their whole quad stays inside the card. */
 sprites(count:number,vertex:string,fragment:string,uniforms:Uniforms={}){
  const n=this.mobile?Math.ceil(count*.6):count,g=new THREE.InstancedBufferGeometry(),quad=new THREE.PlaneGeometry(2,2);g.index=quad.index;g.setAttribute('position',quad.getAttribute('position'));g.setAttribute('uv',quad.getAttribute('uv'))
  const s=new Float32Array(n*4),ix=new Float32Array(n);for(let i=0;i<n;i++){for(let k=0;k<4;k++)s[i*4+k]=this.rand();ix[i]=(i+.5)/n}
  g.setAttribute('aSeed',new THREE.InstancedBufferAttribute(s,4));g.setAttribute('aIndex',new THREE.InstancedBufferAttribute(ix,1));g.instanceCount=n
  const mat=this.material(`attribute vec4 aSeed;attribute float aIndex;varying vec2 vQ;varying vec4 vSeed;varying float vFade;\n${vertex}\nvoid main(){vec3 p;vec2 z;float a,f;place(aSeed,aIndex,p,z,a,f);vQ=position.xy;vSeed=aSeed;vFade=clamp(f,0.,1.);vec2 q=rot(a)*(position.xy*z);vec2 lim=vec2(${FX_BOX.x},${FX_BOX.y})-length(z);p.xy=clamp(p.xy,-lim,lim);gl_Position=projectionMatrix*modelViewMatrix*vec4(p.xy+q,p.z,1.);}`,`varying vec2 vQ;varying vec4 vSeed;varying float vFade;\n${fragment}\nvoid main(){if(vFade<.004)discard;vec4 c=fx(vQ,vSeed,vFade);if(c.a+c.r+c.g+c.b<.004)discard;gl_FragColor=c;}`,uniforms)
  const m=new THREE.Mesh(g,mat);m.position.z=1.1;m.frustumCulled=false;m.name='fx-sprites';this.group.add(m);return m
 }
 /** Real 3D pieces (petals, leaves, lanterns, cubes). `pose` is a pure function of time.
  * The host clears depth testing for effects, so order pieces back-to-front by index. */
 pieces(count:number,geo:THREE.BufferGeometry,mat:THREE.Material,pose:(o:THREE.Object3D,i:number,t:number)=>void,tint?:(i:number)=>THREE.ColorRepresentation){
  const n=this.mobile?Math.ceil(count*.65):count,m=new THREE.InstancedMesh(geo,mat,n),o=new THREE.Object3D(),c=new THREE.Color();m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);if(tint)for(let i=0;i<n;i++)m.setColorAt(i,c.set(tint(i)))
  m.frustumCulled=false;m.position.z=1.2;this.group.add(m);geo.computeBoundingSphere();const r=(geo.boundingSphere?.radius??.1)+(geo.boundingSphere?.center.length()??0)
  this.movers.push(t=>{for(let i=0;i<n;i++){o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.set(1,1,1);pose(o,i,t);const e=r*Math.max(Math.abs(o.scale.x),Math.abs(o.scale.y),Math.abs(o.scale.z));o.position.x=Math.max(-FX_BOX.x+e,Math.min(FX_BOX.x-e,o.position.x));o.position.y=Math.max(-FX_BOX.y+e,Math.min(FX_BOX.y-e,o.position.y));o.updateMatrix();m.setMatrixAt(i,o.matrix)}m.instanceMatrix.needsUpdate=true});return m
 }
 readonly movers:((t:number,f:AssetFrame)=>void)[]=[]
}
/** `rest` is the flattering frozen moment used for reduced motion and still exports. */
export function createFx(ctx:ArtworkContext,id:string,build:(fx:Fx)=>FxUpdate|void,rest=3):ArtworkInstance{
 const fx=new Fx(ctx);fx.group.name='effect:'+id;const animate=build(fx);if(animate)fx.movers.push(animate)
 const update=(f:AssetFrame)=>{const live=f.motion&&Number.isFinite(f.time),t=live?Math.max(0,f.time):rest;fx.uniforms.uTime.value=t;fx.uniforms.uLook.value.set(live?f.look?.x??0:0,live?f.look?.y??0:0);for(const m of fx.movers)m(t,f)}
 update({time:rest,delta:0,motion:false});return{group:fx.group,update}
}
