import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ArtworkContext, ArtworkInstance, AssetFrame } from '../contract'
import { CARD, PRINT } from '../print.ts'
import { random, fbm, cells, noise, clamp, mix, TAU, type RGB } from './noise.ts'
import { dataTexture } from './surface.ts'

export type V3=readonly [number,number,number]
export type Look={
 sky:{top:number;horizon:number;ground?:number;/** HDR multiplier */power?:number}
 fog?:{color:number;near:number;far:number}
 sun:{dir:V3;color:number;power:number;/** half extent of the shadowed area */area?:number}
 /** Image-based fill from the sky. */
 ambient?:number
 camera:{pos:V3;target:V3;fov?:number;/** parallax/drift, world units */drift?:number}
 exposure?:number;bloom?:number;bloomThreshold?:number;saturation?:number;contrast?:number
 /** Miniature focus: 0 none … 1 strong blur away from focusY (0 bottom … 1 top). */
 tilt?:number;focusY?:number
 /** How the picture sits on the bare stock. `keep`: distances (× camera to target) where things begin and cease to belong to the subject;
  * `air`: strength of what lies behind it, 0 = bare stock … 1; `patch`: the inked patch as [centre x, centre y, radius x, radius y] of the printed area, 0..1. */
 print?:{keep?:readonly [number,number];air?:number;patch?:readonly [number,number,number,number]}
 /** Shadow / highlight split-toning */
 shadowTint?:number;lightTint?:number
}
export type MatOptions=THREE.MeshPhysicalMaterialParameters&{glow?:number;grain?:GrainKind;grainScale?:number;grainDepth?:number}
export type GrainKind='wood'|'stone'|'fabric'|'plaster'|'metal'|'leather'|'soil'|'foliage'
const TONE=/* glsl */`
// A mirror-sharp highlight can overflow a half float, and filtering turns that into "not a number": black dots inside the glow.
vec3 whole(vec3 c,float light){float s=c.r+c.g+c.b;return isnan(s)||isinf(s)?vec3(light):min(max(c,0.),4096.);}
vec3 aces(vec3 x){mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
vec3 cubic(sampler2D t,vec2 uv,float lod){vec2 s=vec2(textureSize(t,int(lod))),p=uv*s-.5,f=fract(p);p-=f;vec4 n=vec4(1,2,3,4)-f.xxxx,q=n*n*n;vec4 xc=vec4(q.x,q.y-4.*q.x,q.z-4.*q.y+6.*q.x,0);xc.w=6.-xc.x-xc.y-xc.z;n=vec4(1,2,3,4)-f.yyyy;q=n*n*n;vec4 yc=vec4(q.x,q.y-4.*q.x,q.z-4.*q.y+6.*q.x,0);yc.w=6.-yc.x-yc.y-yc.z;vec4 c=p.xxyy+vec2(-.5,1.5).xyxy,z=vec4(xc.xz+xc.yw,yc.xz+yc.yw),o=c+vec4(xc.yw,yc.yw)/z;o*=(1./s).xxyy;float sx=z.x/(z.x+z.y),sy=z.z/(z.z+z.w);return mix(mix(textureLod(t,o.yw,lod).rgb,textureLod(t,o.xw,lod).rgb,sx),mix(textureLod(t,o.yz,lod).rgb,textureLod(t,o.xz,lod).rgb,sx),sy);}`
const quadVertex='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'
/** Just proud of the card face, whose top lies at .145. */
const INK_Z=.147
let grainCache=new Map<string,{size:number;data:Uint8Array}>()
function grainPixels(kind:GrainKind){
 const hit=grainCache.get(kind);if(hit)return hit
 const size=128,data=new Uint8Array(size*size*4)
 // Blend two shifted copies so the tile has no seam.
 const f=(x:number,y:number)=>{switch(kind){
  case'wood':return .5+.5*Math.sin((x*9+fbm(x*2,y*.5,3,3)*3.4)*TAU*.5)*.6+.35*noise(x*60,y*3,9)
  case'stone':return .5+.5*fbm(x*7,y*7,5,5)-.5*clamp(1-cells(x*5,y*5,4).edge*9)
  case'fabric':{const a=Math.sin(x*TAU*24),b=Math.sin(y*TAU*24);return .5+.3*Math.max(a,b)+.12*noise(x*40,y*40,2)}
  case'plaster':return .5+.45*fbm(x*9,y*9,5,8)
  case'metal':return .5+.4*noise(x*4,y*90,6)+.15*noise(x*9,y*160,7)
  case'leather':return clamp(cells(x*14,y*14,11).edge*1.7)
  case'soil':return .5+.55*fbm(x*14,y*14,4,12)+.2*(cells(x*18,y*18,3).d1-.5)
  default:return .5+.5*fbm(x*10,y*10,4,14)}}
 const s=(t:number)=>t*t*(3-2*t)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const u=x/size,v=y/size,a=s(u),b=s(v),h=mix(mix(f(u+1,v+1),f(u,v+1),a),mix(f(u+1,v),f(u,v),a),b),k=(y*size+x)*4,c=clamp(h)*255;data[k]=data[k+1]=data[k+2]=c;data[k+3]=255}
 const made={size,data};grainCache.set(kind,made);return made
}
/** Everything a theme needs to stage a cinematic miniature set. World units are free: frame them with the camera. */
export class World{
 readonly scene=new THREE.Scene();readonly camera:THREE.PerspectiveCamera
 readonly rand:()=>number;readonly mobile:boolean;readonly face:'front'|'back'
 /** Current pointer parallax −1..1, for props that should react. */
 readonly look={x:0,y:0}
 private mats=new Map<string,THREE.MeshPhysicalMaterial>();private textures=new Map<string,THREE.Texture>()
 constructor(ctx:ArtworkContext,spec:Look,aspect:number){
  this.mobile=ctx.mobile;this.face=ctx.mode;this.rand=random(ctx.seed)
  this.camera=new THREE.PerspectiveCamera(spec.camera.fov??32,aspect,.1,400)
 }
 /** Segment count scaled for phones. */
 seg(n:number){return this.mobile?Math.max(5,Math.round(n*.6)):n}
 /** Cached physical material. `glow` = HDR emissive power (above 1 blooms). `grain` adds believable micro relief. */
 mat(color:number,o:MatOptions={}){
  // Resolve textures first: JSON.stringify would call Texture.toJSON and encode the whole image.
  const key=color+JSON.stringify(Object.entries(o).map(([k,v])=>[k,v instanceof THREE.Texture?v.uuid:v]));const hit=this.mats.get(key);if(hit)return hit
  const {glow,grain,grainScale=2,grainDepth=1,...p}=o,m=new THREE.MeshPhysicalMaterial({color,roughness:.6,metalness:0,...p})
  if(glow){m.emissive.set(p.emissive??color);m.emissiveIntensity=glow}
  if(grain){const t=this.grain(grain,grainScale);m.bumpMap=t;m.bumpScale=2.2*grainDepth;m.roughnessMap=t;m.roughness=Math.min(1,m.roughness*1.55)}
  this.mats.set(key,m);return m
 }
 grain(kind:GrainKind,scale:number){const k=kind+scale;let t=this.textures.get(k);if(!t){const g=grainPixels(kind);t=dataTexture(g.data,g.size,g.size,false,THREE.RepeatWrapping);t.repeat.set(scale,scale);this.textures.set(k,t)}return t}
 /** Paint a small colour texture (screens, labels, posters, maps). u,v 0..1 from bottom-left; return sRGB 0..1 */
 paint(w:number,h:number,f:(u:number,v:number)=>RGB){const d=new Uint8Array(w*h*4);for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){const c=f((x+.5)/w,(y+.5)/h);d[k]=clamp(c[0])*255;d[k+1]=clamp(c[1])*255;d[k+2]=clamp(c[2])*255;d[k+3]=255}return dataTexture(d,w,h,true)}
 group(parent:THREE.Object3D=this.scene,x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g}
 add(geo:THREE.BufferGeometry,mat:THREE.Material,pos:V3=[0,0,0],parent:THREE.Object3D=this.scene,rot?:V3){const m=new THREE.Mesh(geo,mat);m.position.set(...pos);if(rot)m.rotation.set(...rot);m.castShadow=m.receiveShadow=true;parent.add(m);return m}
 /** Softly bevelled block: edges must catch light, never use razor-sharp boxes for close objects. */
 box(w:number,h:number,d:number,mat:THREE.Material,pos:V3=[0,0,0],parent?:THREE.Object3D,bevel=.04){return this.add(new RoundedBoxGeometry(w,h,d,this.mobile?2:3,Math.min(bevel,w*.49,h*.49,d*.49)),mat,pos,parent)}
 cyl(rTop:number,rBottom:number,h:number,mat:THREE.Material,pos:V3=[0,0,0],parent?:THREE.Object3D,segments=32){return this.add(new THREE.CylinderGeometry(rTop,rBottom,h,this.seg(segments)),mat,pos,parent)}
 ball(r:number,mat:THREE.Material,pos:V3=[0,0,0],parent?:THREE.Object3D,segments=32){return this.add(new THREE.SphereGeometry(r,this.seg(segments),this.seg(Math.round(segments*.6))),mat,pos,parent)}
 torus(r:number,tube:number,mat:THREE.Material,pos:V3=[0,0,0],parent?:THREE.Object3D,arc=TAU){return this.add(new THREE.TorusGeometry(r,tube,this.seg(14),this.seg(48),arc),mat,pos,parent)}
 /** Turned profile: [radius,height] pairs bottom → top, smoothed through a spline. */
 lathe(profile:readonly (readonly [number,number])[],mat:THREE.Material,pos:V3=[0,0,0],parent?:THREE.Object3D,smoothing=true){const p=profile.map(([r,y])=>new THREE.Vector2(r,y)),pts=smoothing?new THREE.SplineCurve(p).getPoints(this.seg(profile.length*5)).map(v=>v.set(Math.max(0,v.x),v.y)):p;return this.add(new THREE.LatheGeometry(pts,this.seg(48)),mat,pos,parent)}
 tube(points:readonly V3[],r:number,mat:THREE.Material,parent?:THREE.Object3D,closed=false){return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),closed),this.seg(points.length*10),r,this.seg(10),closed),mat,[0,0,0],parent)}
 extrude(shape:THREE.Shape,depth:number,mat:THREE.Material,pos:V3=[0,0,0],parent?:THREE.Object3D,bevel=.02){return this.add(new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:this.mobile?1:3,curveSegments:this.seg(20)}),mat,pos,parent)}
 /** Walls, backdrops, far scenery: printed only as the pale wash behind the subject, however near they stand.
  * Everything else is the subject and keeps its full ink. */
 air<T extends THREE.Object3D>(root:T):T{
  root.traverse(o=>{if(!(o instanceof THREE.Mesh)||Array.isArray(o.material))return
   const from=o.material as THREE.Material;let to=this.airy.get(from)
   if(!to){
    to=from.clone();to.userData={...from.userData}
    if(to instanceof THREE.ShaderMaterial){const u=(from as THREE.ShaderMaterial).uniforms;to.uniforms=u;const at=to.fragmentShader.lastIndexOf('}');to.fragmentShader=to.fragmentShader.slice(0,at)+'gl_FragColor.a=0.;}'}
    else{const before=from.onBeforeCompile,key=from.customProgramCacheKey();to.onBeforeCompile=(x,r)=>{before.call(from,x,r);x.fragmentShader=x.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=0.;')};to.customProgramCacheKey=()=>'air:'+key}
    if(from.transparent)to=from;this.airy.set(from,to)
   }
   o.material=to});return root
 }
 private airy=new Map<THREE.Material,THREE.Material>()
 /** Many copies in one draw. `place` gets an Object3D to pose; optionally return a tint. */
 scatter(count:number,geo:THREE.BufferGeometry,mat:THREE.Material,place:(o:THREE.Object3D,i:number)=>THREE.ColorRepresentation|void,parent:THREE.Object3D=this.scene){
  const m=new THREE.InstancedMesh(geo,mat,count),o=new THREE.Object3D(),c=new THREE.Color();for(let i=0;i<count;i++){o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.set(1,1,1);const tint=place(o,i);o.updateMatrix();m.setMatrixAt(i,o.matrix);if(tint!==undefined)m.setColorAt(i,c.set(tint as THREE.ColorRepresentation))}
  m.castShadow=m.receiveShadow=true;m.frustumCulled=false;parent.add(m);return m
 }
 /** Displaced terrain/water sheet facing +Y. */
 terrain(w:number,d:number,segs:number,height:(x:number,z:number)=>number,mat:THREE.Material,pos:V3=[0,0,0]){const g=new THREE.PlaneGeometry(w,d,this.seg(segs),this.seg(segs));g.rotateX(-Math.PI/2);const p=g.getAttribute('position');for(let i=0;i<p.count;i++)p.setY(i,height(p.getX(i),p.getZ(i)));g.computeVertexNormals();const m=this.add(g,mat,pos);m.castShadow=false;return m}
 /** Practical lamp (no shadow). Keep to 4 or fewer. */
 lamp(color:number,power:number,pos:V3,distance=0,parent:THREE.Object3D=this.scene){const l=new THREE.PointLight(color,power,distance,2);l.position.set(...pos);parent.add(l);return l}
 /** Soft dark pool under an object: grounds it where shadow maps are too thin. */
 contact(x:number,z:number,rx:number,rz=rx,strength=.55,y=.006){const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:strength}},vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;uniform float k;void main(){float a=smoothstep(1.,.1,length(q));gl_FragColor=vec4(0.,0.,0.,a*a*k);}'}));m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.scale.set(rx,rz,1);m.renderOrder=1;this.scene.add(m);return m}
 /** Drifting motes, sparks, snow, spray… animated on the GPU. `flow` is velocity in world units/s inside the box. */
 motes(count:number,o:{box:V3;center?:V3;size:number;color:number;power?:number;flow?:V3;wobble?:number;opacity?:number}){
  const n=this.mobile?Math.ceil(count*.6):count,p=new Float32Array(n*3),s=new Float32Array(n),b=o.box,g=new THREE.BufferGeometry();for(let i=0;i<n;i++){p[i*3]=this.rand();p[i*3+1]=this.rand();p[i*3+2]=this.rand();s[i]=this.rand()}
  g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aSeed',new THREE.BufferAttribute(s,1))
  const u={uTime:{value:0},uBox:{value:new THREE.Vector3(...b)},uCenter:{value:new THREE.Vector3(...(o.center??[0,b[1]/2,0]))},uFlow:{value:new THREE.Vector3(...(o.flow??[0,.05,0]))},uSize:{value:o.size},uColor:{value:new THREE.Color(o.color).multiplyScalar(o.power??1.5)},uWobble:{value:o.wobble??.15},uOpacity:{value:o.opacity??.8},uScale:this.pointScale}
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:u,vertexShader:'attribute float aSeed;uniform float uTime,uSize,uWobble,uScale;uniform vec3 uBox,uCenter,uFlow;varying float vA;void main(){vec3 q=fract(position+uFlow*uTime/uBox*(.6+.8*aSeed));vec3 e=smoothstep(vec3(0.),vec3(.12),q)*smoothstep(vec3(1.),vec3(.88),q);vA=e.x*e.y*e.z*(.45+.55*sin(uTime*(1.+aSeed*2.)+aSeed*40.));vec3 w=(q-.5)*uBox+uCenter+uWobble*vec3(sin(uTime*.7+aSeed*30.),sin(uTime*.9+aSeed*50.),cos(uTime*.6+aSeed*70.));vec4 v=modelViewMatrix*vec4(w,1.);gl_Position=projectionMatrix*v;gl_PointSize=max(1.,uSize*(.5+aSeed)*uScale/-v.z);}',fragmentShader:'uniform vec3 uColor;uniform float uOpacity;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,d);gl_FragColor=vec4(uColor,a*a*vA*uOpacity);}'})
  const pts=new THREE.Points(g,m);pts.frustumCulled=false;this.scene.add(pts);this.clocks.push(u.uTime);return pts
 }
 /** Volumetric-looking light shaft from `top` radius to `bottom` radius. */
 beam(color:number,power:number,top:number,bottom:number,height:number,pos:V3,rot:V3=[0,0,0]){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(color).multiplyScalar(power)}},vertexShader:'varying vec2 q;varying vec3 n,e;void main(){q=uv;vec4 v=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-v.xyz;gl_Position=projectionMatrix*v;}',fragmentShader:'varying vec2 q;varying vec3 n,e;uniform vec3 c;void main(){float f=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(c,pow(max(f,0.),1.6)*smoothstep(0.,1.,q.y)*.55);}'});const o=this.add(new THREE.CylinderGeometry(top,bottom,height,this.seg(32),1,true),m,pos,this.scene,rot);o.castShadow=o.receiveShadow=false;return o}
 /** Thin clear glass without a transmission pass: reflections carry it. */
 glass(tint=0xdfeef0,opacity=.22,o:MatOptions={}){return this.mat(tint,{transparent:true,opacity,roughness:.04,metalness:0,clearcoat:1,clearcoatRoughness:.02,depthWrite:false,side:THREE.DoubleSide,envMapIntensity:1.6,...o})}
 /** Rising volumetric wisps (steam, smoke, incense, fog bank) on a camera-facing card. */
 steam(pos:V3,width:number,height:number,color=0xffffff,opacity=.5,speed=.35){const u={uTime:{value:0},c:{value:new THREE.Color(color)},k:{value:opacity},s:{value:speed},r:{value:this.rand()*40}};this.clocks.push(u.uTime);const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:'varying vec2 q;void main(){q=uv;vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xy+=position.xy;gl_Position=projectionMatrix*v;}',fragmentShader:'varying vec2 q;uniform float uTime,k,s,r;uniform vec3 c;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float b(vec2 p){return .55*n(p)+.28*n(p*2.1+4.)+.17*n(p*4.3+9.);}void main(){float t=uTime*s;vec2 p=vec2((q.x-.5)*2.,q.y);p.x+=(b(vec2(q.y*2.5-t*1.4,r))-.5)*1.5*q.y;float w=mix(.16,.75,q.y),e=smoothstep(w,0.,abs(p.x));float d=b(vec2(p.x*2.6+r,q.y*3.2-t*2.4));float a=e*smoothstep(.32,.78,d)*smoothstep(0.,.14,q.y)*smoothstep(1.,.35,q.y);gl_FragColor=vec4(c,a*k);}'});const o=new THREE.Mesh(new THREE.PlaneGeometry(width,height),m);o.position.set(pos[0],pos[1]+height/2,pos[2]);o.renderOrder=6;this.scene.add(o);return o}
 /** Defocused practical lights far behind the set. */
 bokeh(count:number,o:{center:V3;box:V3;size:number;colors:readonly number[];power?:number}){return this.scatter(count,new THREE.CircleGeometry(1,this.seg(28)),new THREE.MeshBasicMaterial({color:new THREE.Color(1,1,1).multiplyScalar(o.power??1.6),transparent:true,opacity:.5,depthWrite:false,fog:false}),(p)=>{p.position.set(o.center[0]+(this.rand()-.5)*o.box[0],o.center[1]+(this.rand()-.5)*o.box[1],o.center[2]+(this.rand()-.5)*o.box[2]);p.scale.setScalar(o.size*(.5+this.rand()));return o.colors[Math.floor(this.rand()*o.colors.length)]!})}
 /** Any custom shader's uTime uniform can be registered here. */
 readonly clocks:{value:number}[]=[];readonly pointScale={value:600}
}
export type WorldUpdate=(time:number,world:World)=>void
/** The rectangle every camera was composed for, in card units. */
const STAGE={front:{x0:1.9,x1:4.7,y0:-2.83,y1:2.83},back:{x0:-4.7,x1:4.7,y0:-2.83,y1:-.52}} as const
const PATCH={front:[.585,.47,.46,.56],back:[.5,.39,.53,.57]} as const
/** Stage a miniature world and print it straight on the card: no frame, its edges dissolve into the bare stock. `build` returns the per-frame animation;
 * it must be a pure function of time (no accumulated state) so exports and reduced motion are exact. */
export function createWorld(ctx:ArtworkContext,look:Look,build:(w:World)=>WorldUpdate|void):ArtworkInstance{
 const old=STAGE[ctx.mode],r=PRINT[ctx.mode],w=r.maxX-r.minX,h=r.maxY-r.minY,world=new World(ctx,look,w/h),{scene,camera}=world
 const col=(c:number,k=1)=>new THREE.Color(c).multiplyScalar(k),power=look.sky.power??1
 const skyUniforms={a:{value:col(look.sky.top,power)},b:{value:col(look.sky.horizon,power)},c:{value:col(look.sky.ground??look.sky.horizon,power)}}
 const sky=new THREE.Mesh(new THREE.SphereGeometry(180,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyUniforms,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;uniform vec3 a,b,c;void main(){float y=normalize(d).y;gl_FragColor=vec4(y>0.?mix(b,a,pow(min(y*1.6,1.),.62)):mix(b,c,min(-y*5.,1.)),0.);}'}))
 sky.name='world-sky';sky.renderOrder=-10;scene.add(sky)
 if(look.fog)scene.fog=new THREE.Fog(look.fog.color,look.fog.near,look.fog.far)
 const sun=new THREE.DirectionalLight(look.sun.color,look.sun.power),area=look.sun.area??6,[tx,ty,tz]=look.camera.target
 const dir=new THREE.Vector3(...look.sun.dir).normalize();sun.position.copy(dir).multiplyScalar(area*3).add(new THREE.Vector3(tx,ty,tz));sun.target.position.set(tx,ty,tz)
 sun.castShadow=true;sun.shadow.mapSize.setScalar(ctx.mobile?1024:2048);const sc=sun.shadow.camera;sc.left=sc.bottom=-area;sc.right=sc.top=area;sc.near=area*.2;sc.far=area*7;sun.shadow.normalBias=area*.004;sun.shadow.bias=-.0004;sun.shadow.radius=3.2
 scene.add(sun,sun.target)
 const animate=build(world)||(()=>{})
 const group=new THREE.Group();group.name='world-print';group.position.set((r.minX+r.maxX)/2,(r.minY+r.maxY)/2,INK_Z)
 const target=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4}),bright=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,depthBuffer:false})
 target.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);target.texture.generateMipmaps=true;target.texture.minFilter=THREE.LinearMipmapLinearFilter
 const reach=new THREE.Vector3(...look.camera.pos).distanceTo(new THREE.Vector3(...look.camera.target)),paper=new THREE.Color(ctx.backdrop??'#f4e5d0')
 const screen=new THREE.ShaderMaterial({transparent:true,toneMapped:false,depthWrite:false,uniforms:{tWorld:{value:target.texture},tDepth:{value:target.depthTexture},tBloom:{value:bright.texture},uSize:{value:new THREE.Vector2(w,h)},uPatch:{value:new THREE.Vector4(...(look.print?.patch??PATCH[ctx.mode]))},uClip:{value:new THREE.Vector2(camera.near,camera.far)},uKeep:{value:new THREE.Vector2(...(look.print?.keep??[1.12,1.5])).multiplyScalar(reach)},uAir:{value:look.print?.air??.92},/** 1 = the undissolved picture, for the film's thumbnails */uWhole:{value:0},tStock:{value:ctx.stock??null},uTooth:{value:ctx.stock?.42:0},uStock:{value:new THREE.Vector4(r.minX/CARD.w+.5,r.minY/CARD.h+.5,w/CARD.w,h/CARD.h)},uPaper:{value:new THREE.Vector3(...paper.clone().convertLinearToSRGB().toArray())},uExposure:{value:look.exposure??1},uBloom:{value:look.bloom??.55},uSat:{value:look.saturation??1.06},uContrast:{value:look.contrast??1.04},uTilt:{value:look.tilt??.25},uFocus:{value:look.focusY??.45},uShadow:{value:col(look.shadowTint??0x808080)},uLight:{value:col(look.lightTint??0x808080)}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 vUv;uniform sampler2D tWorld,tBloom;uniform highp sampler2D tDepth;uniform sampler2D tStock;uniform vec4 uStock;uniform vec2 uSize,uClip,uKeep;const float REF=90.;uniform vec4 uPatch;uniform float uAir,uWhole,uTooth,uExposure,uBloom,uSat,uContrast,uTilt,uFocus;uniform vec3 uShadow,uLight,uPaper;${TONE}
  float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float noise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  float cloud(vec2 p){return .5*noise(p)+.27*noise(p*2.1+4.)+.15*noise(p*4.3+9.)+.08*noise(p*9.1+2.);}
  // 1 = belongs to the subject, 0 = far behind it
  float nearness(vec2 uv){float s=0.;vec2 px=.75/vec2(textureSize(tDepth,0));for(int i=0;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.);float z=texture2D(tDepth,uv+o*px).r;z=uClip.x*uClip.y/(uClip.y-z*(uClip.y-uClip.x));s+=1.-smoothstep(uKeep.x,uKeep.y,z);}return s/9.;}
  void main(){vec2 p=vUv*uSize;float n=cloud(p*.9+3.)-.5,fine=cloud(p*6.)-.5,near=nearness(vUv)*clamp(texture2D(tWorld,vUv).a,0.,1.);
   float e=length((vUv-uPatch.xy)/uPatch.zw);
   if(e>1.3&&uWhole<.5)discard;
   float blur=uTilt*pow(abs(vUv.y-uFocus)/max(uFocus,1.-uFocus),1.7)*3.2;vec3 c=whole(texture2D(tWorld,vUv).rgb,6.);
   if(blur>.15){vec2 px=exp2(blur)/(uSize*REF);float l=max(0.,blur-1.+log2(float(textureSize(tWorld,0).x)/(uSize.x*REF)));vec3 s=c;for(int i=0;i<8;i++){float a=float(i)*2.39996;s+=whole(textureLod(tWorld,vUv+vec2(cos(a),sin(a))*px*sqrt((float(i)+.5)/8.)*1.5,l).rgb,2.);}c=mix(c,s/9.,min(1.,blur*1.4));}
   vec3 g=cubic(tBloom,vUv,0.)*.34+cubic(tBloom,vUv,1.)*.28+cubic(tBloom,vUv,2.)*.22+cubic(tBloom,vUv,3.)*.16+cubic(tBloom,vUv,4.)*.12;c+=g*uBloom;
   c=aces(c*uExposure*1.25);
   c=pow(c,vec3(1./2.2));float y=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(y),c,uSat);c=(c-.5)*uContrast+.5;c+=(pow(uShadow,vec3(1./2.2))-.5)*(1.-y)*(1.-y)*.45+(pow(uLight,vec3(1./2.2))-.5)*y*y*.35;
   // Ink far from the stock's own tone needs a longer fade to look as soft as ink close to it.
   float gap=smoothstep(.12,.6,length(c-uPaper)*.75);
   float fg=1.-smoothstep(mix(.82,.70,gap),1.05,e+n*.24+fine*.05),far=(1.-smoothstep(mix(.42,.02,gap),mix(1.02,.94,gap),e+n*.30+fine*.03));
   float a=mix(far*uAir,fg,near);a=max(a,fg*min(.85,dot(g,vec3(.3333))*uBloom*.55));a=max(a,uWhole);if(a<.004)discard;
   if(uTooth>0.){vec2 k=texture2D(tStock,uStock.xy+vUv*uStock.zw).xy*2.-1.;c*=1.+uTooth*dot(k,vec2(-.6,.8));}
   gl_FragColor=vec4(clamp(c,0.,1.),a);}`})
 const pane=new THREE.Mesh(new THREE.PlaneGeometry(w,h),screen);pane.name='world-ink';group.add(pane)
 // The picture grew around the old composition: same scale, same place on the card, more world at the sides.
 {const k=h/(old.y1-old.y0),cx=(old.x0+old.x1)/2-(r.minX+r.maxX)/2,cy=(old.y0+old.y1)/2-(r.minY+r.maxY)/2;camera.fov=2*Math.atan(Math.tan(camera.fov*Math.PI/360)*k)*180/Math.PI;camera.setViewOffset(1000*w/h,1000,-cx/h*1000,cy/h*1000,1000*w/h,1000)}
 const post=new THREE.Scene(),flat=new THREE.OrthographicCamera(-1,1,1,-1,0,1),glow=new THREE.Vector2(Math.ceil(w*22.5),Math.ceil(h*22.5)),pre=new THREE.ShaderMaterial({depthTest:false,uniforms:{t:{value:target.texture},k:{value:look.bloomThreshold??1},d:{value:glow.x}},vertexShader:quadVertex,fragmentShader:'varying vec2 vUv;uniform sampler2D t;uniform float k,d;'+TONE+'void main(){vec3 c=min(whole(textureLod(t,vUv,max(0.,log2(float(textureSize(t,0).x)/d))).rgb,0.),vec3(24.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*max(0.,l-k)/max(l,1e-4),1.);}'})
 const preQuad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),pre);preQuad.frustumCulled=false;post.add(preQuad)
 const base=new THREE.Vector3(...look.camera.pos),aim=new THREE.Vector3(...look.camera.target),side=new THREE.Vector3().subVectors(aim,base).cross(new THREE.Vector3(0,1,0)).normalize(),drift=look.camera.drift??base.distanceTo(aim)*.035
 let environment:THREE.WebGLRenderTarget|undefined,disposed=false
 function update(frameInfo:AssetFrame){
  const t=frameInfo.motion&&Number.isFinite(frameInfo.time)?frameInfo.time:2.4,l=frameInfo.motion?frameInfo.look:undefined;world.look.x=l?.x??0;world.look.y=l?.y??0
  camera.position.copy(base).addScaledVector(side,drift*(Math.sin(t*.31)+world.look.x*1.6));camera.position.y+=drift*(.45*Math.sin(t*.23+1)+world.look.y);camera.lookAt(aim)
  for(const c of world.clocks)c.value=t;animate(t,world)
 }
 update({time:0,delta:0,motion:false})
 function light(renderer:THREE.WebGLRenderer){
  if(environment)return
  // Fill light and reflections come from this world's own sky plus one soft box along its sun.
  const s=new THREE.Scene(),dome=sky.clone(),boxMat=new THREE.MeshBasicMaterial({color:col(look.sun.color,Math.min(14,look.sun.power*3)),side:THREE.DoubleSide}),boxMesh=new THREE.Mesh(new THREE.PlaneGeometry(26,26),boxMat);boxMesh.position.copy(dir).multiplyScalar(60);boxMesh.lookAt(0,0,0);s.add(dome,boxMesh)
  const p=new THREE.PMREMGenerator(renderer);environment=p.fromScene(s,.03,.1,300);p.dispose();boxMat.dispose();boxMesh.geometry.dispose();scene.environment=environment.texture;scene.environmentIntensity=look.ambient??.8
 }
 return{group,update,
  restore(){environment=undefined},
  compile(renderer:THREE.WebGLRenderer){
   light(renderer);const keep=renderer.getRenderTarget()
   renderer.setRenderTarget(target);renderer.compile(scene,camera);renderer.setRenderTarget(bright);renderer.compile(post,flat);renderer.setRenderTarget(keep)
  },
  prerender(renderer:THREE.WebGLRenderer,pixelsPerUnit:number){
   const k=Math.min(pixelsPerUnit,ctx.mobile?150:210),pw=Math.max(8,Math.round(w*k)),ph=Math.max(8,Math.round(h*k));if(target.width!==pw||target.height!==ph){target.setSize(pw,ph);bright.setSize(glow.x,glow.y);world.pointScale.value=ph/(2*Math.tan(camera.fov*Math.PI/360))}
   light(renderer)
   const keep=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();renderer.setClearAlpha(1);renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,camera);renderer.setRenderTarget(bright);renderer.render(post,flat);renderer.setRenderTarget(keep);renderer.setClearAlpha(alpha)
  },
  /** Exposed for budgets and lifecycle tests. */
  inner:scene,buffers:[target,bright],
  dispose(){if(disposed)return;disposed=true;environment?.dispose();target.dispose();bright.dispose();target.depthTexture?.dispose();pre.dispose();preQuad.geometry.dispose();sun.shadow.dispose();disposeTree(scene)}
 }
}
export function disposeTree(root:THREE.Object3D){
 const all=new Set<{dispose():void}>();root.traverse(o=>{if(!(o instanceof THREE.Mesh||o instanceof THREE.Points||o instanceof THREE.Line))return;if(o instanceof THREE.InstancedMesh)all.add(o);all.add(o.geometry);for(const m of [o.material].flat() as THREE.Material[]){all.add(m);for(const v of Object.values(m))if(v instanceof THREE.Texture)all.add(v);if(m instanceof THREE.ShaderMaterial)for(const u of Object.values(m.uniforms))if(u.value instanceof THREE.Texture)all.add(u.value)}});for(const x of all)x.dispose()
}
