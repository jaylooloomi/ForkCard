import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { clamp, fbm, mix, mixRGB, ridge, rgb, smooth, TAU } from '../../kit/noise.ts'

const apothecary:Look={
 sky:{top:0x0d2f2a,horizon:0x4f8a6a,ground:0x07130f,power:.7},fog:{color:0x0c2a23,near:10,far:22},
 sun:{dir:[-1.0,1.0,1.75],color:0xffe2b8,power:4.3,area:4.4},ambient:.6,
 camera:{pos:[.05,2.9,9.6],target:[0,1.98,0],fov:33,drift:.36},
 exposure:1.12,bloom:.62,tilt:.24,focusY:.36,shadowTint:0x5f8a80,lightTint:0x8c8470,saturation:1.08,print:{keep:[9,11],air:.2,patch:[.66,.5,.56,.68]}
}
const wetNight:Look={
 sky:{top:0x0a1830,horizon:0x24405c,ground:0x0a121c,power:.7},fog:{color:0x142a3e,near:12,far:34},
 sun:{dir:[-.8,1.6,1.2],color:0x86b4e0,power:.9,area:7},ambient:.8,
 camera:{pos:[-.6,1.30,12.6],target:[0,.93,0],fov:11.6,drift:.42},
 exposure:1.18,bloom:.9,tilt:.18,focusY:.5,shadowTint:0x5f789a,lightTint:0x86887a,print:{keep:[9,11],air:.3,patch:[.5,.4,.58,.76]}
}
/** Ink that soaks away round `at`: full up to `core`, gone at one radius `r`. Floors, counters and backdrops end in the bare stock, never at an edge. */
function soak<M extends THREE.Material>(from:M,at:V3,r:V3,core=.35,ink=1):M{
 const m=from.clone() as M,v=(a:V3)=>`vec3(${a.map(n=>n.toFixed(3)).join()})`
 m.onBeforeCompile=x=>{x.vertexShader='varying vec3 vSoak;\n'+x.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 soakAt=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nsoakAt=instanceMatrix*soakAt;\n#endif\nvSoak=(modelMatrix*soakAt).xyz;')
  x.fragmentShader='varying vec3 vSoak;\n'+x.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>\nvec3 soakQ=vSoak*2.6;gl_FragColor.a=${ink.toFixed(3)}*(1.-smoothstep(${core.toFixed(3)},1.,length((vSoak-${v(at)})/${v(r)})+.07*sin(soakQ.x+1.8*sin(soakQ.z*.8+soakQ.y))+.05*sin(soakQ.z*2.1+soakQ.x*1.7-soakQ.y)));`)}
 m.customProgramCacheKey=()=>`soak ${v(at)}${v(r)}${core} ${ink}`;return m
}
/** Light without ink: beams, halos and dust brighten what is printed but never print a shape of their own on bare stock. */
const hush=<T extends THREE.Object3D>(o:T):T=>{const k=(o as unknown as THREE.Mesh).material as THREE.Material,add=k.blending===THREE.AdditiveBlending;k.blending=THREE.CustomBlending;k.blendDst=add?THREE.OneFactor:THREE.OneMinusSrcAlphaFactor;k.blendSrcAlpha=THREE.ZeroFactor;k.blendDstAlpha=THREE.OneFactor;return o}
/** Merge still meshes sharing a material into one draw each; `live` subtrees stay separate. */
function fuse(root:THREE.Object3D,live:readonly THREE.Object3D[]=[]){
 root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),sets=new Map<string,THREE.Mesh[]>()
 const walk=(o:THREE.Object3D)=>{if(live.includes(o))return;for(const c of o.children)walk(c);if(o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh)&&!o.children.length&&o.material instanceof THREE.MeshPhysicalMaterial){const k=o.material.uuid+o.castShadow+o.renderOrder;sets.set(k,[...(sets.get(k)??[]),o])}}
 walk(root)
 for(const list of sets.values()){if(list.length<2)continue
  const first=list[0]!,parts=list.map(m=>{const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld));m.removeFromParent();m.geometry.dispose();return g})
  const m=new THREE.Mesh(mergeGeometries(parts),first.material);m.castShadow=first.castShadow;m.receiveShadow=first.receiveShadow;m.renderOrder=first.renderOrder;root.add(m)}
}
/** Falling rain: thin camera-facing streaks placed entirely in the vertex shader. */
function rain(w:World,count:number,box:V3,center:V3,color:number,speed:number,slant:number,length=.42,thick=.006,opacity=.5){
 const n=w.mobile?Math.ceil(count*.6):count,p=new Float32Array(n*12),s=new Float32Array(n*16),ix:number[]=[];for(let i=0;i<n;i++){const q=[w.rand(),w.rand(),w.rand(),w.rand()];for(let k=0;k<4;k++){p.set([k%2?1:-1,k>1?1:0,0],(i*4+k)*3);s.set(q,(i*4+k)*4)}ix.push(i*4,i*4+1,i*4+2,i*4+1,i*4+3,i*4+2)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('aSeed',new THREE.BufferAttribute(s,4));g.setIndex(ix)
 const u={uTime:{value:0},b:{value:new THREE.Vector3(...box)},c:{value:new THREE.Vector3(...center)},k:{value:new THREE.Color(color)},z:{value:new THREE.Vector4(speed,slant,length,thick)},o:{value:opacity}};w.clocks.push(u.uTime)
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:u,vertexShader:'attribute vec4 aSeed;uniform float uTime;uniform vec3 b,c;uniform vec4 z;varying vec2 q;varying float a;void main(){q=position.xy;float v=.75+.5*aSeed.w,f=fract(aSeed.y-uTime*z.x*v/b.y);vec3 w=vec3((aSeed.x-.5)*b.x,(f-.5)*b.y,(aSeed.z-.5)*b.z)+c;w.x+=(f-.5)*b.y*z.y+position.y*z.z*v*z.y+position.x*z.w*(.6+aSeed.w);w.y+=position.y*z.z*v;a=(.35+.65*aSeed.w)*smoothstep(0.,.06,f)*(1.-smoothstep(.92,1.,f));gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);}',fragmentShader:'varying vec2 q;varying float a;uniform vec3 k;uniform float o;void main(){gl_FragColor=vec4(k,clamp(o*a*max(.4,1.-q.x*q.x)*smoothstep(0.,.25,q.y)*(1.-smoothstep(.6,1.,q.y)),0.,1.));}'}));m.frustumCulled=false;m.renderOrder=7;w.scene.add(m);return m
}
/** Rings where drops land. `y` is the wet surface. */
function splashes(w:World,count:number,box:V3,center:V3,color:number,size:number,power=1){
 const n=w.mobile?Math.ceil(count*.6):count,q=Array.from({length:n},()=>[w.rand(),w.rand(),w.rand(),w.rand()]),g=new THREE.InstancedBufferGeometry(),pl=new THREE.PlaneGeometry(2,2);pl.rotateX(-Math.PI/2);g.index=pl.index;g.setAttribute('position',pl.getAttribute('position'));g.setAttribute('uv',pl.getAttribute('uv'));g.setAttribute('aSeed',new THREE.InstancedBufferAttribute(new Float32Array(q.flat()),4));g.instanceCount=n
 const u={uTime:{value:0},b:{value:new THREE.Vector3(...box)},c:{value:new THREE.Vector3(...center)},k:{value:new THREE.Color(color).multiplyScalar(power)},z:{value:size}};w.clocks.push(u.uTime)
 const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:'attribute vec4 aSeed;uniform float uTime,z;uniform vec3 b,c;varying vec2 q;varying float f;float h(float n){return fract(sin(n)*43758.5);}void main(){q=uv*2.-1.;float t=uTime*(.9+.6*aSeed.w)+aSeed.z,i=floor(t);f=fract(t);vec3 w=c+vec3((h(aSeed.x*91.+i*7.1)-.5)*b.x,0.,(h(aSeed.y*57.+i*3.7)-.5)*b.z)+position*z*(.2+f)*(.6+aSeed.w);gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);}',fragmentShader:'varying vec2 q;varying float f;uniform vec3 k;void main(){float r=length(q),a=(1.-smoothstep(0.,.16,abs(r-.8)))*(1.-f)*(1.-f);gl_FragColor=vec4(k,a*.7);}'}));m.frustumCulled=false;m.renderOrder=3;w.scene.add(m);return m
}
const cross=(a:number,b:number)=>{const s=new THREE.Shape();([[b,b],[b,a],[-b,a],[-b,b],[-a,b],[-a,-b],[-b,-b],[-b,-a],[b,-a],[b,-b],[a,-b],[a,b]] as const).forEach(([x,y],i)=>s[i?'lineTo':'moveTo'](x,y));s.closePath();return s}
type P=ReturnType<typeof palette>
const palette=(w:World)=>({
 green:w.mat(0x1d5a45,{roughness:.36,clearcoat:.6,clearcoatRoughness:.25,grain:'wood',grainScale:1,grainDepth:.35}),deep:w.mat(0x0f3a2d,{roughness:.45,clearcoat:.4}),brass:w.mat(0xe0b05c,{metalness:1,roughness:.24}),ivory:w.mat(0xf4ead2,{roughness:.5}),
 porcelain:w.mat(0xfbf6ea,{roughness:.2,clearcoat:.9,clearcoatRoughness:.08}),cork:w.mat(0xb98a5a,{roughness:.9,grain:'soil',grainScale:2}),dark:w.mat(0x16201d,{roughness:.4}),leaf:w.mat(0xffffff,{roughness:.55,side:THREE.DoubleSide})})
/** Show globe: a pear carboy of lit tincture under a cut-glass stopper. */
function carboy(w:World,p:P,x:number,z:number,s:number,color:number,glow:number){
 const g=w.group(w.scene,x,0,z);g.scale.setScalar(s)
 w.lathe([[.001,0],[.46,0],[.48,.04],[.40,.10],[.15,.17],[.10,.30],[.15,.42],[.13,.50]],p.brass,[0,0,0],g)
 const body:[number,number][]=[[.10,.50],[.26,.56],[.52,.80],[.64,1.14],[.58,1.50],[.36,1.80],[.17,2.0],[.12,2.2],[.125,2.36],[.19,2.42]]
 const liquid=w.lathe([[.001,.53],...body.slice(1,6).map(([r,y])=>[r*.945,y+.01] as [number,number]),[.001,1.80]],w.mat(new THREE.Color(color).multiplyScalar(.25).getHex(),{emissive:color,glow:glow*1.9,roughness:.2,clearcoat:.5}),[0,0,0],g);liquid.castShadow=false
 const shell=w.lathe(body,w.glass(0xf2fff6,.10),[0,0,0],g);shell.renderOrder=3;shell.castShadow=false
 const stop=w.lathe([[.10,2.34],[.10,2.44],[.17,2.5],[.13,2.62],[.055,2.72],[.075,2.80],[.001,2.90]],w.glass(0xffffff,.55),[0,0,0],g,false);stop.renderOrder=3;return g
}
/** Two-tone capsules. */
function pills(w:World,n:number,place:(o:THREE.Object3D,i:number)=>number){const half=(s:number)=>{const g=new THREE.CapsuleGeometry(.042,.09,5,w.seg(12));const q=g.getAttribute('position');for(let i=0;i<q.count;i++)if(q.getY(i)*s<0)q.setY(i,0);g.computeVertexNormals();return g},tint:number[]=[],pose:THREE.Matrix4[]=[],o=new THREE.Object3D();for(let i=0;i<n;i++){o.rotation.set(0,0,0);tint.push(place(o,i));o.updateMatrix();pose.push(o.matrix.clone())}
 const m=w.mat(0xffffff,{roughness:.15,clearcoat:1});for(const s of [1,-1])w.scatter(n,half(s),m,(q,i)=>{pose[i]!.decompose(q.position,q.quaternion,q.scale);return s>0?tint[i]!:0xfff8ea})}
const leafGeo=(w:World,l:number,b:number)=>{const g=new THREE.SphereGeometry(1,w.seg(10),w.seg(7));g.scale(b,.012,l);g.translate(0,0,l);const q=g.getAttribute('position');for(let i=0;i<q.count;i++)q.setY(i,q.getY(i)+.35*q.getX(i)**2/b-.25*q.getZ(i)**2/l*.4);g.computeVertexNormals();return g}
/** Hero: a remedy being ground after closing time. */
function hero(w:World){
 const p=palette(w)
 // Counter of green marble with a brass lip
 const slab=w.paint(256,128,(u,v)=>{const k=ridge(u*4+fbm(u*3,v*3,3,2),v*3,4,5);return mixRGB(mixRGB(rgb(0x123d31),rgb(0x1f6149),.5+.5*fbm(u*6,v*6,4,3)),rgb(0xbfe0c8),smooth(.86,.98,k)*.8)});w.box(9,.34,4.6,soak(w.mat(0xffffff,{map:slab,roughness:.12,clearcoat:.9,clearcoatRoughness:.06}),[0,0,.6],[2.4,9,2.35],.3),[0,-.17,.4],undefined,.05)
 // Drawer cabinet: a finished piece of furniture, so its own outline ends the picture
 const cols=6,rows=7,dw=.60,dh=.46,y0=.18;w.box(cols*dw+.16,rows*dh+.24,.3,p.deep,[.04,y0+(rows-1)*dh/2-.02,-3.0],undefined,.03);w.contact(.04,-2.7,2.1,.45,.5);const at=(i:number):V3=>[(i%cols-(cols-1)/2)*dw+.04,y0+Math.floor(i/cols)*dh,-2.82]
 w.scatter(cols*rows,new RoundedBoxGeometry(dw*.93,dh*.90,.10,2,.02),p.green,(o,i)=>{o.position.set(...at(i));const k=.8+w.rand()*.35;return new THREE.Color(k,k,k)});w.scatter(cols*rows,new RoundedBoxGeometry(dw*.80,dh*.70,.05,1,.02),p.green,(o,i)=>{const q=at(i);o.position.set(q[0],q[1],q[2]+.04)})
 w.scatter(cols*rows,new THREE.SphereGeometry(.042,w.seg(16),w.seg(10)),p.brass,(o,i)=>{const q=at(i);o.position.set(q[0],q[1]-.08,q[2]+.13)});w.scatter(cols*rows,new RoundedBoxGeometry(.27,.115,.018,1,.006),p.brass,(o,i)=>{const q=at(i);o.position.set(q[0],q[1]+.085,q[2]+.075)});w.scatter(cols*rows,new THREE.PlaneGeometry(.235,.082),p.ivory,(o,i)=>{const q=at(i);o.position.set(q[0],q[1]+.085,q[2]+.086)});w.scatter(cols*rows*2,new THREE.PlaneGeometry(1,.009),p.dark,(o,i)=>{const q=at(i>>1);o.position.set(q[0]-.01*w.rand(),q[1]+.098-(i&1)*.026,q[2]+.0875);o.scale.x=.09+.08*w.rand()})
 // Porcelain drug jars along the cornice
 const top=y0+rows*dh-.10;w.box(cols*dw+.36,.10,.70,p.green,[.04,top,-2.62],undefined,.03);w.box(cols*dw+.36,.03,.02,p.brass,[.04,top,-2.265],undefined,.006);const jar=new THREE.LatheGeometry(new THREE.SplineCurve([[.001,0],[.17,0],[.19,.04],[.15,.14],[.17,.34],[.21,.46],[.17,.54],[.15,.58],[.19,.60],[.12,.70],[.035,.74],[.05,.80],[.001,.84]].map(([a,b])=>new THREE.Vector2(a,b))).getPoints(w.seg(48)).map(v=>v.set(Math.max(0,v.x),v.y)),w.seg(28))
 w.scatter(6,jar,p.porcelain,(o,i)=>{o.position.set((i-2.5)*.60+.04,top+.05,-2.58);o.scale.set(1.15,1.05+(i%2)*.22,1.15);return[0xffffff,0xdff0e2,0xffffff,0xf3dfae][i%4]});w.scatter(6,new THREE.CylinderGeometry(.203,.203,.13,w.seg(28),1,true,-.75,1.5),w.mat(0x2e8f6c,{roughness:.3,clearcoat:.7,side:THREE.DoubleSide}),(o,i)=>{o.position.set((i-2.5)*.60+.04,top+.05+.27*(1.05+(i%2)*.22),-2.58)})
 // Coloured carboys glow like stained glass
 carboy(w,p,-.90,-.95,1.24,0x00a058,.42);carboy(w,p,1.04,-1.25,1.02,0xe03c08,.5)
 // Mortar: carrara with an enamel badge
 const veins=w.paint(256,192,(u,v)=>{const k=ridge(u*5+.6*fbm(u*4,v*4,3,1),v*2.4,4,9),q=ridge(u*11,v*6,3,4);return mixRGB(mixRGB(rgb(0xfdf8ec),rgb(0xe6e2d4),.5+.5*fbm(u*5,v*4,4,2)),rgb(0x8f9a90),clamp(smooth(.84,.99,k)*.75+smooth(.9,1,q)*.3))}),stone=w.mat(0xffffff,{map:veins,roughness:.2,clearcoat:.8,clearcoatRoughness:.12}),m=w.group(w.scene,-.06,0,.85);m.rotation.y=.5
 w.lathe([[.001,0],[.60,0],[.63,.04],[.61,.13],[.50,.19],[.49,.26],[.66,.40],[.84,.72],[.93,1.12],[.97,1.27],[1.02,1.33],[1.01,1.40],[.94,1.42],[.87,1.37],[.80,1.05],[.66,.66],[.40,.46],[.001,.42]],stone,[0,0,0],m);for(const r of [[.505,.225],[.945,1.215]] as const)w.torus(r[0],.018,p.brass,[0,r[1],0],m).rotation.x=Math.PI/2
 const badge=w.group(w.scene,-.06,.80,1.755);badge.rotation.x=.30;w.add(new THREE.CylinderGeometry(.30,.30,.05,w.seg(48)),p.brass,[0,0,0],badge,[Math.PI/2,0,0]);w.add(new THREE.CylinderGeometry(.265,.265,.06,w.seg(48)),w.mat(0x0f8f63,{roughness:.12,clearcoat:1}),[0,0,0],badge,[Math.PI/2,0,0]);w.extrude(cross(.17,.058),.02,p.ivory,[0,0,.03],badge,.010)
 const herb=w.add(new THREE.SphereGeometry(.74,w.seg(40),w.seg(16),0,TAU,0,1.0),w.mat(0x3f7a30,{roughness:.95,grain:'soil',grainScale:5,grainDepth:1.4}),[-.06,.62,.85]);herb.scale.y=.74
 // Pestle pivots on its polished head
 const pestle=w.group(w.scene,-.06,1.10,.85),shaft=w.group(pestle);w.lathe([[.001,-.02],[.13,0],[.21,.09],[.21,.20],[.13,.36],[.085,.6],[.08,1.2],[.10,1.52],[.15,1.66],[.15,1.76],[.10,1.86],[.001,1.89]],stone,[0,0,0],shaft)
 for(const y of [1.50])w.torus(.112,.016,p.brass,[0,y,0],shaft).rotation.x=Math.PI/2
 // Leaves: in the bowl, on the bench
 const sage=leafGeo(w,.17,.075),loose=w.scatter(26,sage,p.leaf,(o,i)=>{const q=i/26*TAU*3,r=.34+.42*w.rand();o.position.set(-.06+Math.cos(q)*r,1.28+.10*w.rand()-.05*r,.85+Math.sin(q)*r);o.rotation.set((w.rand()-.7)*.8,w.rand()*TAU,(w.rand()-.5)*.9);return[0x5fae58,0x8ccf6c,0x3f8a55,0xb7d98a][i%4]});w.scatter(15,sage,p.leaf,(o,i)=>{o.position.set(.55+w.rand()*.75,.03,1.65+w.rand()*.55);o.rotation.set((w.rand()-.5)*.25,w.rand()*TAU,(w.rand()-.5)*.4);return[0x5fae58,0x8ccf6c,0x3f8a55][i%3]})
 // Dish of capsules, corked vials
 w.lathe([[.001,.02],[.36,.02],[.42,.05],[.52,.14],[.54,.17],[.51,.17],[.40,.08],[.001,.05]],p.brass,[-.92,0,1.92]);pills(w,17,(o,i)=>{const q=i*2.4,r=.09*Math.sqrt(i);o.position.set(-.92+Math.cos(q)*r,.12+(i<6?.075:0)+.01*w.rand(),1.92+Math.sin(q)*r*.9);o.rotation.set(Math.PI/2+(w.rand()-.5)*.4,0,w.rand()*TAU,'YXZ');return[0xe5533c,0x159a6a,0xf0b03a][i%3]!})
 for(const [x,z,s,c] of [[1.10,.72,1,0x8a5cf0],[1.34,1.06,.76,0x2bb0e0]] as const){const v:[number,number][]=[[.001,0],[.15,0],[.17,.03],[.17,.50],[.09,.60],[.08,.70],[.10,.72]];const l=w.lathe(v.slice(0,4).map(([r,y])=>[r*.9*s,y*.8*s+.012] as [number,number]).concat([[.001,.41*s]]),w.mat(c,{glow:.75,roughness:.1}),[x,0,z]);l.castShadow=false;const g=w.lathe(v.map(([r,y])=>[r*s,y*s]),w.glass(0xffffff,.24),[x,0,z]);g.renderOrder=3;g.castShadow=false;w.cyl(.085*s,.07*s,.13*s,p.cork,[x,.75*s,z],undefined,18);w.contact(x,z,.3*s,.25*s,.5)}
 // Drying bundles overhead
 const bundles=[[-.86,4.55,-.3,0x9c86d8],[-.22,4.86,-.9,0x7fb06a],[1.16,4.62,-.5,0xe0b85a]].map(([x,y,z,c],k)=>{const g=w.group(w.scene,x!,y!,z!);w.cyl(.008,.008,1.0,p.cork,[0,.45,0],g,5);w.cyl(.055,.055,.08,p.cork,[0,-.10,0],g,10);w.scatter(24,new THREE.CylinderGeometry(.006,.006,.62,4),w.mat(0x7c9a5a,{roughness:.8}),(o)=>{o.rotation.set((w.rand()-.5)*.7,0,(w.rand()-.5)*.7);o.position.set(Math.sin(o.rotation.z)*.30,-.40,-Math.sin(o.rotation.x)*.30)},g);w.scatter(w.mobile?60:120,new THREE.IcosahedronGeometry(.030,1),w.mat(0xffffff,{roughness:.8}),(o,i)=>{const a1=(w.rand()-.5)*.75,a2=(w.rand()-.5)*.75,l=.50+.30*w.rand();o.position.set(Math.sin(a1)*l,-.10-l*Math.cos(a1),Math.sin(a2)*l);o.scale.set(.8,1.5,.8);return new THREE.Color(c!).multiplyScalar(.6+.6*w.rand())},g);g.rotation.y=k;return g})
 // Library pendant
 const lamp=w.group(w.scene,.44,3.86,-.75);w.lathe([[.52,0],[.51,.03],[.40,.26],[.20,.40],[.10,.44]],w.mat(0x0f7a55,{roughness:.12,clearcoat:1,side:THREE.DoubleSide,emissive:0x0d6b48,glow:.35}),[0,0,0],lamp);w.lathe([[.49,.02],[.38,.25],[.16,.38]],w.mat(0xfff2d4,{side:THREE.BackSide,glow:.8}),[0,0,0],lamp);w.ball(.12,w.mat(0xffe2b0,{glow:7}),[0,.12,0],lamp,18);w.lathe([[.12,.42],[.10,.52],[.05,.58],[.045,.70],[.001,.72]],p.brass,[0,0,0],lamp);w.cyl(.014,.014,3,p.brass,[0,2.1,0],lamp,8);w.torus(.515,.014,p.brass,[0,.01,0],lamp).rotation.x=Math.PI/2
 w.lamp(0xffd49a,15,[.44,3.62,-.45],8);const l1=w.lamp(0x2dffa0,6,[-1.05,3.0,-1.75],4.5),l2=w.lamp(0xff7a3a,4,[1.15,1.3,-.2],3.6);hush(w.beam(0xffe0a8,.32,.45,1.45,3.2,[.40,2.30,-.65])).renderOrder=4
 for(const [x,z,r] of [[-.06,.85,1.05],[-.9,-.95,.75],[1.04,-1.25,.65],[-.92,1.92,.62]] as const)w.contact(x,z,r,r*.85,.6)
 // Tincture bubbles and rising dust from the grind
 for(const o of [w.motes(26,{box:[.8,1.0,.3],center:[-.90,1.35,-.35],size:.045,color:0xaaffd6,power:1.3,flow:[0,.16,0],wobble:.04}),w.motes(34,{box:[1.3,1.6,.9],center:[-.06,2.0,.85],size:.028,color:0xc8f0a0,power:1.4,flow:[.02,.12,0],wobble:.10}),w.motes(40,{box:[4,4.5,3],center:[0,2.5,0],size:.02,color:0xffe0b0,power:1,flow:[.02,.03,0]})])hush(o)
 fuse(w.scene,[pestle,...bundles,lamp]);fuse(shaft);bundles.forEach(g=>fuse(g));fuse(lamp)
 return(t:number)=>{const q=t*1.9,r=.17+.05*Math.sin(t*.43);pestle.position.set(-.06+Math.cos(q)*r,1.05+.03*Math.sin(q*2+.6),.85+Math.sin(q)*r);shaft.rotation.set(.10+Math.sin(q)*.13,0,-.27-Math.cos(q)*.13);pestle.rotation.y=.06*Math.sin(q)
  loose.rotation.y=.035*Math.sin(q-.7);loose.position.set(-.06*(1-Math.cos(loose.rotation.y))-.85*Math.sin(loose.rotation.y),.008*Math.sin(q*2),.85*(1-Math.cos(loose.rotation.y))-.06*Math.sin(loose.rotation.y));bundles.forEach((g,i)=>{g.rotation.z=.05*Math.sin(t*.8+i*2);g.rotation.x=.035*Math.sin(t*.6+i)});lamp.rotation.z=.018*Math.sin(t*.7);l1.intensity=3.4+.6*Math.sin(t*1.1);l2.intensity=4+.7*Math.sin(t*.9+2)}
}
/** Wide: the late-night chemist on a wet street. */
function street(w:World){
 const p=palette(w),brick=(a:number,b:number,mortar:number)=>w.paint(256,256,(u,v)=>{const r=Math.floor(v*30),x=u*22+(r%2)*.5,f=x-Math.floor(x),g=v*30-r,m=Math.max(smooth(.10,.03,Math.min(f,1-f)),smooth(.2,.08,Math.min(g,1-g))),k=fbm(Math.floor(x)*3.1,r*2.7,2,4);return mixRGB(mixRGB(rgb(a),rgb(b),.5+.8*k),rgb(mortar),m)})
 const left=w.mat(0xffffff,{map:brick(0x6a3b34,0x8a4f40,0x3f3434),roughness:.85}),right=w.mat(0xffffff,{map:brick(0x3f4d63,0x566880,0x2c3545),roughness:.85}),stone=w.mat(0x8b95a0,{roughness:.7,grain:'stone',grainScale:4,grainDepth:.4}),wet=w.mat(0x223044,{roughness:.22,transparent:true,opacity:.66,clearcoat:.8,clearcoatRoughness:.2,grain:'leather',grainScale:14,grainDepth:.5}),pave=w.mat(0x55647a,{roughness:.34,clearcoat:.5,grain:'stone',grainScale:9,grainDepth:.35}),iron=w.mat(0x141a22,{roughness:.4,metalness:.4}),warm=(k:number)=>w.mat(0xffcf8a,{glow:k,roughness:.6})
 const at:V3=[0,0,.2],r:V3=[6.2,9,2.1],road=w.box(30,.02,4,soak(wet,at,r),[0,-.01,2.62],undefined,.004);road.renderOrder=1;w.air(w.box(30,.02,8,w.mat(0x0b1420,{roughness:1}),[0,-2.2,1]));w.box(30,.12,2.2,soak(pave,at,r),[0,.02,-.48],undefined,.03);w.box(30,.13,.12,soak(stone,at,r),[0,.025,.60],undefined,.03);w.scatter(24,new THREE.BoxGeometry(.012,.004,1.0),soak(iron,at,r),(o,i)=>{o.position.set((i-12)*.7,.081,.02)})
 const brickAt:V3=[0,.9,-1.2],brickR:V3=[5.7,1.75,9];w.box(6.4,5,1,soak(left,brickAt,brickR,.5),[-6.35,2.4,-1.72],undefined,.02);w.box(6.4,5,1,soak(right,brickAt,brickR,.5),[6.35,2.4,-1.72],undefined,.02);w.box(6.3,.34,.5,w.mat(0x24443d,{roughness:.8,grain:'plaster',grainScale:4}),[0,2.42,-1.40],undefined,.02);w.box(6.46,.06,.62,p.green,[0,2.60,-1.38],undefined,.02)
 // Shopfront joinery
 const f=-1.16;w.box(6.3,.42,.34,p.green,[0,.24,f],undefined,.03);w.box(6.3,.40,.42,p.green,[0,2.02,f+.04],undefined,.03);w.box(6.46,.07,.56,p.green,[0,2.25,f+.08],undefined,.025);w.box(6.36,.022,.03,p.brass,[0,1.85,f+.255],undefined,.006);w.box(6.36,.022,.03,p.brass,[0,2.18,f+.255],undefined,.006)
 for(const x of [-3.05,-.62,.62,3.05]){w.box(.17,2.0,.36,p.green,[x,1.02,f+.02],undefined,.03);w.box(.09,1.5,.03,p.deep,[x,1.02,f+.205],undefined,.012);w.box(.22,.08,.42,p.brass,[x,1.80,f+.04],undefined,.02)}
 for(const x of [-2.55,-1.83,-1.11,1.11,1.83,2.55])w.box(.52,.22,.03,p.deep,[x,.25,f+.175],undefined,.012)
 // Fascia relief: a small gilt mortar between laurels
 w.lathe([[.001,0],[.055,0],[.06,.012],[.03,.03],[.075,.10],[.085,.135],[.001,.135]],p.brass,[0,1.935,f+.27]);const pes=w.cyl(.010,.018,.16,p.brass,[.045,2.09,f+.27],undefined,10);pes.rotation.z=-.5;w.scatter(26,leafGeo(w,.034,.014),p.brass,(o,i)=>{const s=i%2?1:-1,k=(i>>1)/12;o.position.set(s*(.22+k*.62),2.02-.035*Math.sin(k*3),f+.262);o.rotation.set(0,s*(Math.PI/2)-(i%4<2?.5:-.5),Math.PI/2*0,'YXZ')})
 // Lit interior behind the glass
 for(const s of [-1,1]){const x=s*1.835;w.box(2.24,1.40,.04,w.mat(0xf0c07a,{glow:.55,roughness:.9}),[x,1.13,f-.62]).castShadow=false;for(const y of [.86,1.18,1.50])w.box(2.2,.025,.22,p.cork,[x,y,f-.44],undefined,.006)
  w.scatter(39,new THREE.LatheGeometry(([[.001,0],[.05,0],[.054,.01],[.052,.13],[.024,.17],[.024,.20],[.034,.205],[.03,.235],[.001,.235]] as const).map(([a,b])=>new THREE.Vector2(a,b)),w.seg(14)),w.mat(0xffffff,{roughness:.2,clearcoat:.8,emissive:0x5a3a18,glow:.5}),(o,i)=>{o.position.set(x-1.02+(i%13)*.17,.875+Math.floor(i/13)*.32,f-.42);o.scale.set(1.05,.8+.4*w.rand(),1.05);return[0xf6efdc,0x2f9a72,0xc06030,0xf6efdc,0x3a6fae,0xe0b050][Math.floor(w.rand()*6)]})
  w.box(2.24,.05,.30,p.cork,[x,.47,f-.12],undefined,.012);const g=carboy(w,p,x+s*.62,f-.10,.34,s<0?0x18c07a:0xf0402a,1.3);g.position.y=.495;const g2=carboy(w,p,x-s*.72,f-.10,.26,s<0?0xf0a02a:0x3a7cf0,1.3);g2.position.y=.495
  w.scatter(7,new RoundedBoxGeometry(.13,.17,.09,2,.012),w.mat(0xffffff,{roughness:.5}),(o,i)=>{const r=i<4?0:1;o.position.set(x-.26+(r?i-3.5:i)*.15,.585+r*.172,f-.10);return[0xf6efdc,0x2f9a72,0xf2b63e][i%3]});const pane=w.box(2.26,1.38,.012,w.glass(0xcfe8f0,.10),[x,1.14,f+.10]);pane.castShadow=false;pane.renderOrder=4;w.box(.03,1.38,.05,p.brass,[x,1.14,f+.11],undefined,.008)}
 // Door
 w.box(.92,1.55,.05,p.deep,[0,.86,f-.10],undefined,.02);w.box(.70,.92,.03,warm(.95),[0,1.06,f-.07],undefined,.01).castShadow=false;w.box(.025,.92,.03,p.deep,[0,1.06,f-.045]);w.box(.70,.025,.03,p.deep,[0,1.10,f-.045]);w.box(.70,.28,.04,p.green,[0,.34,f-.06],undefined,.02);w.box(1.0,.14,.04,warm(1.2),[0,1.72,f-.06]).castShadow=false;w.ball(.028,p.brass,[.34,.80,f-.02],undefined,14);w.box(1.15,.06,.5,stone,[0,.10,f+.18],undefined,.02)
 // Awning: scalloped stripes over each window
 for(const s of [-1,1])w.scatter(12,new RoundedBoxGeometry(.192,.02,.62,1,.008),w.mat(0xffffff,{roughness:.6}),(o,i)=>{o.position.set(s*1.835-1.06+i*.193,1.72,f+.46);o.rotation.x=.42;return i%2?0xf4ead2:0x1f7a5a});for(const s of [-1,1])w.scatter(12,new THREE.CylinderGeometry(.096,.096,.015,w.seg(18),1,false,-Math.PI/2,Math.PI),w.mat(0xffffff,{roughness:.6}),(o,i)=>{o.position.set(s*1.835-1.06+i*.193,1.595,f+.745);o.rotation.set(Math.PI/2,0,0);return i%2?0xf4ead2:0x1f7a5a})
 // Neon cross
 const sign=w.group(w.scene,3.62,1.62,-.62);w.box(.60,.03,.05,iron,[-.30,.0,-.30],sign);w.extrude(cross(.40,.145),.10,iron,[0,0,-.05],sign,.02);const neon=[.36,.255,.15].map(a=>{const c=cross(a,a*.36).getPoints(),m=new THREE.MeshBasicMaterial({color:new THREE.Color(.2,3.4,1.2)}),curve=new THREE.CurvePath<THREE.Vector3>();c.push(c[0]!.clone());for(let k=0;k<c.length-1;k++)curve.add(new THREE.LineCurve3(new THREE.Vector3(c[k]!.x,c[k]!.y,0),new THREE.Vector3(c[k+1]!.x,c[k+1]!.y,0)));const q=new THREE.Mesh(new THREE.TubeGeometry(curve,w.mobile?48:72,.017,6,true),m);q.position.z=.085;sign.add(q);return m})
 // Neighbours: a sleeping bookshop and a stairwell window
 const sill=(x:number,y:number,b:number,h:number,lit:boolean,z=-1.20)=>{w.box(b+.14,h+.14,.08,stone,[x,y,z],undefined,.02);w.box(b,h,.05,lit?w.mat(0xffb765,{glow:.95}):w.mat(0x101c30,{roughness:.08,clearcoat:1}),[x,y,z+.03],undefined,.01).castShadow=false;w.box(.03,h,.03,p.ivory,[x,y,z+.065]);w.box(b,.03,.03,p.ivory,[x,y+h*.12,z+.065]);w.box(b+.24,.05,.16,stone,[x,y-h/2-.08,z+.06],undefined,.015)}
 sill(-3.95,1.30,.62,.92,false);sill(-5.05,1.30,.62,.92,true);sill(5.05,1.36,.62,.92,true)
 // Street lamp, bench of flower tubs and a waiting bicycle
 for(const x of [-3.42]){w.lathe([[.09,0],[.09,.06],[.045,.14],[.026,.24],[.022,1.55]],iron,[x,.08,.28],undefined,false);w.lathe([[.05,1.62],[.10,1.68],[.13,1.92],[.001,1.94]],w.mat(0xffdca0,{glow:3.4}),[x,.02,.28],undefined,false).castShadow=false;w.lathe([[.16,1.93],[.10,2.02],[.02,2.08],[.001,2.14]],iron,[x,.02,.28],undefined,false)}
 const bike=w.group(w.scene,-4.75,.08,-.35);bike.scale.setScalar(.82);const red=w.mat(0xd9483a,{roughness:.25,clearcoat:.9}),rub=w.mat(0x0d1014,{roughness:.8}),chrome=w.mat(0xd5dde2,{metalness:1,roughness:.2});for(const x of [-.46,.46]){w.torus(.27,.022,rub,[x,.29,0],bike);w.torus(.245,.008,chrome,[x,.29,0],bike);w.scatter(9,new THREE.CylinderGeometry(.0025,.0025,.49,4),chrome,(o,i)=>{o.position.set(x,.29,0);o.rotation.z=i/9*Math.PI},bike)}
 const fr=(...q:V3[])=>w.tube(q,.017,red,bike);fr([-.46,.29,0],[-.27,.45,0],[-.12,.60,0]);fr([-.46,.29,0],[-.24,.28,0],[-.02,.27,0]);fr([-.02,.27,0],[-.08,.46,0],[-.14,.68,0]);fr([-.13,.61,0],[.12,.62,0],[.34,.64,0]);fr([-.02,.27,0],[.17,.45,0],[.35,.61,0]);fr([.46,.29,0],[.39,.48,0],[.33,.74,0]);w.tube([[.33,.74,0],[.32,.80,.05],[.24,.80,.16]],.012,chrome,bike);w.tube([[.33,.74,0],[.32,.80,-.05],[.24,.80,-.16]],.012,chrome,bike);w.box(.22,.045,.10,rub,[-.15,.71,0],bike,.02);w.box(.24,.17,.20,p.cork,[.50,.70,0],bike,.03);w.torus(.05,.008,chrome,[-.02,.27,.03],bike);w.scatter(12,new THREE.IcosahedronGeometry(.05,1),w.mat(0xffffff,{roughness:.7}),(o,i)=>{o.position.set(.42+w.rand()*.17,.80+w.rand()*.06,(w.rand()-.5)*.17);return[0x5fae58,0xf2efe0,0x8ccf6c][i%3]},bike)
 for(const x of [-.86,.86]){w.lathe([[.001,0],[.11,0],[.15,.22],[.14,.24],[.001,.22]],p.deep,[x,.13,f+.42]);w.scatter(w.mobile?40:80,new THREE.IcosahedronGeometry(.036,1),w.mat(0xffffff,{roughness:.7}),(o,i)=>{const a=w.rand()*TAU,b=Math.acos(1-w.rand()*1.5);o.position.set(x+.17*Math.sin(b)*Math.cos(a),.52+.17*Math.cos(b),f+.42+.17*Math.sin(b)*Math.sin(a));return i%7?[0x2c7a4a,0x3f955a][i%2]:0xf6f0da})}
 // A late customer under a scarlet umbrella
 const man=w.group(),coat=w.mat(0x33415c,{roughness:.8,grain:'fabric',grainScale:4}),skin=w.mat(0xd7a07c,{roughness:.6}),legs=[-1,1].map(s=>{const l=w.group(man,0,.36,s*.035);w.add(new THREE.CapsuleGeometry(.036,.26,4,10),rub,[0,-.16,0],l);w.box(.13,.05,.065,rub,[-.022,-.325,0],l,.02);return l});w.lathe([[.001,.0],[.150,.0],[.135,.20],[.105,.36],[.125,.50],[.10,.585],[.045,.62],[.001,.62]],coat,[0,.24,0],man).scale.z=.78;w.ball(.072,skin,[0,.94,0],man,18).scale.set(.95,1.12,.9);w.ball(.012,skin,[-.072,.94,0],man,8);w.lathe([[.118,.0],[.112,.012],[.075,.018],[.07,.075],[.001,.082]],w.mat(0x2a2f3c,{roughness:.8}),[0,.985,0],man,false);w.tube([[0,.78,.10],[-.10,.66,.13],[-.18,.80,.10]],.034,coat,man);w.ball(.028,skin,[-.185,.815,.10],man,10)
 const brolly=w.group(man,-.185,.80,.10);w.cyl(.007,.007,.62,iron,[0,.27,0],brolly,6);{const g=new THREE.SphereGeometry(.46,w.seg(48),w.seg(12),0,TAU,0,1.22),q=g.getAttribute('position');for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),r=Math.hypot(x,z)/.46,s=1-.10*r*r*Math.abs(Math.sin(Math.atan2(z,x)*4));q.setXYZ(i,x*s,(y-.16)*.72,z*s)}g.computeVertexNormals();w.add(g,w.mat(0xe23b32,{roughness:.35,clearcoat:.6,side:THREE.DoubleSide}),[0,.34,0],brolly)}fuse(man,legs)
 // Mirrored light in the wet cobbles
 const mirror=w.group(),clock={value:0};w.clocks.push(clock);mirror.scale.y=-.62;const glow=(q:number,x:number,b:number,h:number,z:number,k=1)=>{const o=w.add(new THREE.PlaneGeometry(b*1.25,h),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uTime:clock,c:{value:new THREE.Color(q).multiplyScalar(k)}},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;uniform float uTime;uniform vec3 c;void main(){float x=abs(q.x-.5)*2.+.10*sin(q.y*38.-uTime*2.2)+.06*sin(q.y*83.+uTime*3.1);float a=smoothstep(1.,.45,x)*smoothstep(1.,.05,q.y)*(.75+.25*sin(q.y*61.-uTime*1.7));gl_FragColor=vec4(c,a);}'}),[x,h/2,z],mirror);o.castShadow=o.receiveShadow=false;return o};for(const s of [-1,1])glow(0xe09a3c,s*1.835,2.0,.8,.45,1.1);glow(0xffc070,0,.6,1.0,.45,2);glow(0xffdca0,-3.42,.16,.9,.45,3.2);for(const x of [-5.05,5.05])glow(0xd08a40,x,.5,.7,.45,1.1);const mx=glow(0x18ff90,3.62,.55,.8,.45,2)
 rain(w,420,[12,4,3.6],[0,1.4,.9],0xbfd8f0,5.2,.10,.34,.0075,.55);splashes(w,70,[12,0,1.8],[0,.006,1.55],0xcfe4ff,.10,.9);splashes(w,40,[12,0,1.1],[0,.086,-.05],0xcfe4ff,.07,.7)
 const gl=w.lamp(0x2dff9c,7,[3.62,1.5,.1],4.2);w.lamp(0xffc07a,8,[0,1.45,-.15],4.6);w.lamp(0xffd094,5,[-3.42,1.75,.5],3.6);w.lamp(0xffc07a,6,[1.9,1.4,-.3],3.6)
 w.steam([5.2,.05,.2],1.0,1.1,0xa8c4dc,.22,.25)
 fuse(w.scene,[man,sign,mirror]);fuse(sign)
 return(t:number)=>{
  neon.forEach((m,i)=>{const k=.55+.45*Math.sin(t*2.2-i*1.15);m.color.setRGB(.10+.25*k,.7+3.6*k,.28+1.2*k)});const k=.5+.5*Math.sin(t*2.2-1);gl.intensity=5+3*k;((mx.material as THREE.ShaderMaterial).uniforms.c!.value as THREE.Color).setRGB(.05,.9+1.1*k,.4+.5*k)
  const s=(t+16)/34%1,x=mix(6.6,-6.6,s),q=t*4.2;man.position.set(x,.004+.018*Math.abs(Math.sin(q)),1.02);legs.forEach((l,i)=>{l.rotation.z=.52*Math.sin(q+i*Math.PI)});man.rotation.z=.03;brolly.rotation.set(.04*Math.sin(t*1.3),0,.12+.03*Math.sin(q))
 }
}
export default {
 kind:'theme',id:'pharmacy',title:'Pharmacy',
 create:ctx=>ctx.mode==='front'?createWorld(ctx,apothecary,hero):createWorld(ctx,wetNight,street)
} satisfies ThemeAsset
