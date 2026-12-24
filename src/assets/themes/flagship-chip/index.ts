import * as THREE from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ThemeAsset } from '../../contract'
import { createWorld, type Look, type World, type V3 } from '../../kit/world.ts'
import { dataTexture } from '../../kit/surface.ts'
import { clamp, hash, noise, smooth } from '../../kit/noise.ts'

const SKY={top:0xd2dbe4,horizon:0xe4e4e0,ground:0x8b8b8a}
const front:Look={
 sky:{...SKY,power:.72},sun:{dir:[-.36,1,.5],color:0xffecd2,power:7.4,area:5},ambient:.8,
 camera:{pos:[4.75,1.72,10.6],target:[.14,2.0,0],fov:27.6,drift:.2},
 exposure:.98,bloom:.32,bloomThreshold:1.25,tilt:.1,focusY:.5,saturation:1.02,contrast:1.08,shadowTint:0x757a84,lightTint:0x838280,
 print:{keep:[90,99],air:0,patch:[.62,.5,.70,.72]}
}
const back:Look={
 sky:{...SKY,power:.72},sun:{dir:[-.36,1,.5],color:0xffecd2,power:3.9,area:8.6},ambient:.8,
 camera:{pos:[-1.3,4.1,10.6],target:[-.05,.44,-.5],fov:19.4,drift:.26},
 exposure:.98,bloom:.32,bloomThreshold:1.25,tilt:.22,focusY:.42,saturation:1.02,contrast:1.08,shadowTint:0x757a84,lightTint:0x838280,
 print:{keep:[90,99],air:0,patch:[.5,.47,.66,.72]}
}
/** Daylight enters through one slit in the roof, so the sun is a sheet: x of the slit, half its width, height of the roof, slope. */
type Room={slit:{value:THREE.Vector4};clock:{value:number}}
/** On dark stock the tone sinks as its ink runs out, so that no pale seam is left round the figures. */
const fall=(dark:boolean)=>dark?'gl_FragColor.rgb*=mix(.22,1.,a);':''
const GLSL=/* glsl */`uniform vec4 uSlit;uniform float uClock;varying vec3 vAt;varying vec3 vClip;
float sheet(vec3 p){float d=uSlit.z-p.y,s=.012+.022*d;return smoothstep(-s,s,uSlit.y-abs(p.x-d*uSlit.w-uSlit.x));}
float h2(vec2 v){vec3 k=fract(vec3(v.xyx)*.1031);k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}
float n2(vec2 v){vec2 i=floor(v),f=v-i;f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
// A joint of half width w at every whole number; it thins out into tone before it can alias.
float joint(float x,float w){float f=fwidth(x)+1e-5,d=abs(fract(x-.5)-.5);return (1.-smoothstep(max(w-f,0.),w+f,d))*min(1.,w*1.6/f+.15);}
float away(vec2 p,vec2 c,vec2 r){return length(max(abs(p-c)-r,0.));}
/** What polished metal sees: a dim room, the slit overhead, a tall window on the left, a narrow one on the right. */
vec3 tent(vec3 r,float s){float a=atan(r.x,r.z);vec3 c=mix(vec3(.13,.135,.145),vec3(.42,.43,.45),smoothstep(-.5,.9,r.y));
 c+=vec3(1.5,1.46,1.38)*smoothstep(.62-s,.80+s,r.y)*(1.-smoothstep(.93-s,1.+s,r.y));
 c+=vec3(1.05,1.02,.97)*smoothstep(-1.75-s,-1.45+s,a)*(1.-smoothstep(-.95-s,-.6+s,a))*smoothstep(-.35-s,-.05,r.y);
 c+=vec3(.75,.78,.82)*smoothstep(.98-s,1.06+s,a)*(1.-smoothstep(1.16-s,1.26+s,a));return c;}
`
type Dress={tint?:string;occlude?:string;shine?:string;ink?:string;head?:string}
/** A lit surface of this room: gated by the sheet of sun, with its own tint, occlusion, reflection and extent of ink (GLSL; p world point, n world normal, r mirrored view, q place in the print 0..1). */
function skin(room:Room,color:number,o:THREE.MeshPhysicalMaterialParameters,d:Dress={}){
 const m=new THREE.MeshPhysicalMaterial({color,roughness:.6,metalness:0,...o}),key=JSON.stringify(d)
 m.customProgramCacheKey=()=>'chip:'+key
 m.onBeforeCompile=x=>{
  Object.assign(x.uniforms,{uSlit:room.slit,uClock:room.clock})
  x.vertexShader='varying vec3 vAt,vClip;\n'+x.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvec4 atW=vec4(transformed,1.);\n#ifdef USE_INSTANCING\natW=instanceMatrix*atW;\n#endif\nvAt=(modelMatrix*atW).xyz;vClip=gl_Position.xyw;')
  x.fragmentShader=GLSL+(d.head??'')+'\n'+x.fragmentShader
   .replace('#include <color_fragment>','#include <color_fragment>\nvec3 p=vAt;vec2 q=vClip.xy/vClip.z*.5+.5;'+(d.tint??''))
   .replace('#include <lights_fragment_begin>',THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight );directLight.color*=sheet(vAt);'))
   .replace('#include <aomap_fragment>',`#include <aomap_fragment>\n{float ao=1.;${d.occlude??''}reflectedLight.indirectDiffuse*=ao;reflectedLight.indirectSpecular*=ao;}`)
   .replace('#include <opaque_fragment>',`{vec3 n=inverseTransformDirection(normal,viewMatrix),v=normalize(cameraPosition-p),r=reflect(-v,n);${d.shine??''}}\n#include <opaque_fragment>`)
   .replace('#include <dithering_fragment>',`#include <dithering_fragment>\n{float a=1.;${d.ink??''}gl_FragColor.a*=clamp(a,0.,1.);}`)
 }
 return m
}
const live=<T extends THREE.Object3D>(o:T)=>{o.userData.live=true;return o}
const joint=(w:World,parent:THREE.Object3D,x=0,y=0,z=0)=>{const g=w.group(parent,x,y,z);g.userData.joint=true;return g}
/** Everything rigid between two joints becomes one draw per material. */
function weld(root:THREE.Object3D){
 root.updateMatrixWorld(true);const sets=new Map<string,{home:THREE.Object3D;mat:THREE.Material;list:THREE.Mesh[]}>()
 const walk=(o:THREE.Object3D,home:THREE.Object3D)=>{if(o.userData.joint)home=o;if(o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh)&&!o.userData.live&&o.material instanceof THREE.MeshPhysicalMaterial){const k=home.uuid+o.material.uuid,s=sets.get(k)??{home,mat:o.material,list:[]};s.list.push(o);sets.set(k,s)}for(const c of o.children)walk(c,home)}
 walk(root,root)
 for(const {home,mat,list} of sets.values()){if(list.length<2)continue;const inv=home.matrixWorld.clone().invert(),g=mergeGeometries(list.map(m=>{const c=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld));for(const k of Object.keys(c.attributes))if(!['position','normal','uv'].includes(k))c.deleteAttribute(k);return c}));for(const m of list){m.removeFromParent();m.geometry.dispose()}const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;home.add(m)}
}
const outline=(W:number,H:number,r:number,cut=0)=>{const s=new THREE.Shape(),x=W/2,y=H/2;s.moveTo(-x+(cut||r),-y);s.lineTo(x-r,-y);s.absarc(x-r,-y+r,r,-Math.PI/2,0);s.lineTo(x,y-r);s.absarc(x-r,y-r,r,0,Math.PI/2);s.lineTo(-x+r,y);s.absarc(-x+r,y-r,r,Math.PI/2,Math.PI);if(cut){s.lineTo(-x,-y+cut);s.lineTo(-x+cut,-y)}else{s.lineTo(-x,-y+r);s.absarc(-x+r,-y+r,r,Math.PI,Math.PI*1.5)}return s}
/** Plate with a flat, diamond-cut chamfer; lies in XY, thickness along Z, centred. */
function plate(w:World,W:number,H:number,T:number,r:number,c:number,cut=0){const g=new THREE.ExtrudeGeometry(outline(W-2*c,H-2*c,Math.max(.004,r-c),cut),{depth:T-2*c,bevelEnabled:true,bevelSize:c,bevelThickness:c,bevelSegments:1,curveSegments:w.seg(12)});g.translate(0,0,-T/2+c);return toCreasedNormals(g,.45)}

// The processor, in its own units: carrier, heat spreader, contacts.
const SUB=[2.42,3.02,.11] as const,LID=[2.02,2.62,.17] as const
/** Engraving of the lid: one height field, axis-parallel, with exact coverage per texel. */
function engraving(w:World){
 const px=w.mobile?512:800,py=Math.round(px*LID[1]/LID[0]),k=px/LID[0],cut=new Float32Array(px*py)
 const bar=(x0:number,y0:number,x1:number,y1:number,v:number)=>{x0*=k;x1*=k;y0*=k;y1*=k;for(let y=Math.max(0,Math.floor(y0));y<Math.min(py,y1);y++){const b=Math.min(y1,y+1)-Math.max(y0,y);for(let x=Math.max(0,Math.floor(x0));x<Math.min(px,x1);x++){const c=v*b*(Math.min(x1,x+1)-Math.max(x0,x)),i=y*px+x;if(c>cut[i]!)cut[i]=c}}}
 const frame=(x0:number,y0:number,x1:number,y1:number,t:number,v:number)=>{bar(x0,y0,x1,y0+t,v);bar(x0,y1-t,x1,y1,v);bar(x0,y0,x0+t,y1,v);bar(x1-t,y0,x1,y1,v)}
 const hatch=(x0:number,y0:number,x1:number,y1:number,n:number,up:boolean,v:number,fill=.45)=>{for(let i=0;i<n;i++){const s=(up?x1-x0:y1-y0)/n,a=(up?x0:y0)+(i+.5-fill/2)*s;up?bar(a,y0,a+s*fill,y1,v):bar(x0,a,x1,a+s*fill,v)}}
 const T=.0062,X0=.43,X1=LID[0]-.43,Y0=.86,Y1=2.24
 frame(.085,.085,LID[0]-.085,LID[1]-.085,.005,.55)
 frame(X0-.05,Y0-.05,X1+.05,Y1+.05,.010,1);frame(X0-.022,Y0-.022,X1+.022,Y1+.022,.004,.6)
 // Two columns of cores, a shared memory between them, a wide array on top, the input/output ring below.
 for(let r=0;r<4;r++)for(const s of [0,1]){const y=Y0+.15+r*.228,x=s?X1-.40:X0,m=(a:number)=>s?x+.40-a:x+a,lr=(a:number,b:number):[number,number]=>s?[m(b),m(a)]:[m(a),m(b)]
  frame(x,y,x+.40,y+.208,T,.95);const [a,b]=lr(.02,.225),[c,d]=lr(.245,.38);hatch(a,y+.02,b,y+.12,11,true,.62);hatch(a,y+.138,b,y+.19,3,false,.75);frame(c,y+.02,d,y+.10,T*.8,.8);hatch(c+.014,y+.034,d-.014,y+.086,5,true,.5);hatch(c,y+.118,d,y+.19,6,false,.66)}
 for(let r=0;r<8;r++){const y=Y0+.15+r*.114;frame(X0+.425,y,X1-.425,y+.094,T*.8,.8);hatch(X0+.437,y+.012,X1-.437,y+.082,w.mobile?4:6,false,.42)}
 for(let r=0;r<2;r++)for(let c=0;c<8;c++){const s=(X1-X0+.02)/8,x=X0+c*s,y=Y0+1.075+r*.156;frame(x,y,x+s-.02,y+.136,T*.8,.85);hatch(x+.016,y+.016,x+s-.036,y+.12,c%2===r?5:4,c%2===r,.5)}
 hatch(X0,Y0+.018,X1,Y0+.062,58,true,.8);hatch(X0,Y0+.082,X1,Y0+.122,29,true,.55)
 // Below: a fine scale, a neutral mark and the small square code every chip carries.
 bar(X0-.05,.60,X1+.05,.606,.8);for(let i=0;i<=30;i++)bar(X0-.05+i*(X1-X0+.10-.005)/30,.606,X0-.045+i*(X1-X0+.10-.005)/30,i%5?.628:.652,.8)
 const glyph=(x:number,y:number,s:number,on:readonly string[])=>on.forEach((row,j)=>[...row].forEach((c,i)=>{if(c==='#')bar(x+i*s,y+(on.length-1-j)*s,x+(i+1)*s,y+(on.length-j)*s,.9)}))
 glyph(X0-.05,.40,.0165,['.###.','#...#','#...#','#...#','#...#','#...#','.###.']);glyph(X0+.06,.40,.0165,['..#..','.##..','..#..','..#..','..#..','..#..','.###.'])
 for(let j=0;j<12;j++)for(let i=0;i<12;i++)if(i===0||j===0||(i===11&&j%2)||(j===11&&i%2)||hash(i,j,9)>.52)bar(X1-.118+i*.014,.40+j*.014,X1-.104+i*.014,.414+j*.014,.85)
 for(let i=0;i<10;i++)bar(.16,.16+i*.009,.16+(10-i)*.009,.169+i*.009,.85)
 const map=new Uint8Array(px*py*4),normal=new Uint8Array(px*py*4),rough=new Uint8Array(px*py*4),brush=new Float32Array(px*py)
 for(let y=0;y<py;y++)for(let x=0;x<px;x++)brush[y*px+x]=.62*noise(x/px*5,y*.61,3)+.38*noise(x/px*17,y*1.3,8)
 for(let y=0,i=0;y<py;y++)for(let x=0;x<px;x++,i++){const c=cut[i]!,b=brush[i]!,j=i*4,l=.94+.055*b-.50*c,at=(a:number,d:number)=>cut[clamp(d,0,py-1)*px+clamp(a,0,px-1)]!,nx=(at(x+1,y)-at(x-1,y))*.55,ny=(at(x,y+1)-at(x,y-1))*.55+.11*(brush[clamp(y+1,0,py-1)*px+x]!-brush[clamp(y-1,0,py-1)*px+x]!),q=Math.hypot(nx,ny,1)
  map[j]=clamp(l)*252;map[j+1]=clamp(l)*251;map[j+2]=clamp(l)*249;map[j+3]=255;normal[j]=(nx/q*.5+.5)*255;normal[j+1]=(ny/q*.5+.5)*255;normal[j+2]=(1/q*.5+.5)*255;normal[j+3]=255;rough[j]=255;rough[j+1]=clamp(.40+.07*b+.3*c)*255;rough[j+2]=c*255;rough[j+3]=255}
 return{map:dataTexture(map,px,py,true),normalMap:dataTexture(normal,px,py),roughnessMap:dataTexture(rough,px,py)}
}
function chipKit(w:World,room:Room,lying=false){
 const metal=(k:number,s:string)=>`outgoingLight+=diffuseColor.rgb*tent(r,${s})*${k.toFixed(2)};`
 const art=engraving(w),sweep='float g=clamp(.5+(p.y-2.)*.16-(p.x)*.16,0.,1.);'
 const lid=skin(room,0xc3c8ce,{...art,roughness:1,metalness:.62,envMapIntensity:.3},{shine:(lying?'float g=.10+.90*exp(-abs(p.x-(uSlit.z-p.y)*uSlit.w-uSlit.x)*.42);':sweep)+'outgoingLight=outgoingLight*mix(.74,1.12,g)+diffuseColor.rgb*tent(r,.35)*mix(.16,.62,g);'})
 const rim=skin(room,0xdfe1e3,{metalness:.85,roughness:.2,envMapIntensity:.25},{shine:metal(.85,'.05')+'outgoingLight+=diffuseColor.rgb*sheet(p)*vec3(1.,.9,.76)*.9;'})
 const carrier=skin(room,0x1c1f24,{roughness:.42,clearcoat:.5,clearcoatRoughness:.3,envMapIntensity:.6},{shine:'outgoingLight+=vec3(.05)*tent(r,.25);'})
 const gold=skin(room,0xe3b062,{metalness:1,roughness:.28,envMapIntensity:.4},{shine:metal(.8,'.12')+'outgoingLight+=diffuseColor.rgb*sheet(p)*.9;'})
 const seal=skin(room,0x0c0d0f,{roughness:.8}),shoe=skin(room,0x4b4f55,{metalness:.7,roughness:.4,envMapIntensity:.4},{shine:metal(.5,'.2')})
 const geo={sub:plate(w,...SUB,.07,.012,.15),seal:plate(w,LID[0]-.05,LID[1]-.05,.03,.1,.004),lid:plate(w,...LID,.115,.034),face:new THREE.ShapeGeometry(outline(LID[0]-.072,LID[1]-.072,.08),w.seg(12))}
 {const uv=geo.face.getAttribute('uv'),at=geo.face.getAttribute('position');for(let i=0;i<uv.count;i++)uv.setXY(i,at.getX(i)/LID[0]+.5,at.getY(i)/LID[1]+.5)}
 // Contacts fold round the rim of the carrier.
 const pads:{x:number;y:number;turn:number}[]=[],step=.0815
 for(let i=0;i<32;i++)for(const s of [-1,1])pads.push({x:s*(SUB[0]/2-.052),y:(i-15.5)*step,turn:s>0?0:Math.PI})
 for(let i=0;i<24;i++)for(const s of [-1,1])pads.push({x:(i-11.5)*step,y:s*(SUB[1]/2-.052),turn:s*Math.PI/2})
 const zLid=SUB[2]/2+.02+LID[2]/2
 return{art,lid,rim,carrier,gold,seal,shoe,geo,pads,step,zLid,zFace:zLid+LID[2]/2+.005}
}
type Kit=ReturnType<typeof chipKit>
/** A visitor, one unit tall: long coat, arms at rest, looking up. */
function visitor(w:World,room:Room,pos:V3,yaw:number,h:number,coat:number,hair:number,skinTone:number){
 const cloth=skin(room,coat,{roughness:.9}),dark=skin(room,0x24262b,{roughness:.8}),tone=skin(room,skinTone,{roughness:.6}),crown=skin(room,hair,{roughness:.55})
 const g=joint(w,w.scene,...pos);g.rotation.y=yaw;g.scale.setScalar(h)
 for(const s of [-1,1]){w.cyl(.047,.030,.46,dark,[s*.050,.26,s*.008],g,12);w.box(.062,.045,.145,dark,[s*.053,.0225,.024+s*.008],g,.02)}
 const body=joint(w,g);w.lathe([[.001,.335],[.112,.33],[.116,.35],[.104,.46],[.094,.585],[.110,.70],[.118,.765],[.092,.818],[.046,.838],[.001,.84]],cloth,[0,0,0],body).scale.z=.66
 w.lathe([[.052,.82],[.050,.85],[.043,.862],[.036,.85]],cloth,[0,0,-.004],body)
 for(const s of [-1,1]){w.tube([[s*.098,.792,0],[s*.132,.745,-.004],[s*.150,.63,-.012],[s*.149,.52,.006],[s*.143,.445,.026]],.029,cloth,body);w.ball(.024,tone,[s*.142,.418,.032],body,10).scale.set(.75,1.25,1)}
 w.cyl(.028,.032,.07,tone,[0,.862,0],body,12)
 const head=joint(w,body,0,.885,.002);w.ball(.060,tone,[0,.055,.004],head,20).scale.set(.84,1.10,.96);w.ball(.063,crown,[0,.066,-.010],head,20).scale.set(.90,1.04,.94);w.ball(.012,tone,[0,.044,.062],head,8);for(const s of [-1,1])w.ball(.013,tone,[s*.051,.048,.0],head,8).scale.set(.5,1,.8)
 return{g,body,head}
}
/** Dust in the light: how much of the sheet lies along the line of sight between two depths. It adds light and never ink. */
function haze(w:World,room:Room,z:number,far:number,k:number,size:V3){
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,uniforms:{uSlit:room.slit,uClock:room.clock,uFar:{value:far},uK:{value:k}},vertexShader:'varying vec3 vAt,vClip;void main(){vAt=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vAt,1.);vClip=gl_Position.xyw;}',
  fragmentShader:GLSL+'uniform float uFar,uK;void main(){vec3 d=vAt-cameraPosition;d/=-d.z;float s=0.,j=h2(gl_FragCoord.xy);for(int i=0;i<10;i++){vec3 p=vAt+d*(vAt.z-uFar)*(float(i)+j)/10.;if(p.y>0.&&p.y<uSlit.z)s+=sheet(p)*(.72+.56*n2(p.xy*1.7+vec2(uClock*.05,p.z*2.-uClock*.03)))*smoothstep(0.,1.2,p.y);}gl_FragColor=vec4(vec3(1.,.90,.74)*s*.1*uK,0.);}'})
 const o=live(new THREE.Mesh(new THREE.PlaneGeometry(size[0],size[1]),m));o.position.set(size[2],size[1]/2,z);o.renderOrder=5;w.scene.add(o);return o
}
const sunOf=(w:World)=>w.scene.children.find(o=>o instanceof THREE.DirectionalLight) as THREE.DirectionalLight
/** The sun wanders and the sheet swings about its slit like the hand of a sundial. */
function daylight(w:World,room:Room,slope:number,swing:number,phase:number){const sun=sunOf(w),d=new THREE.Vector3();return(t:number)=>{const k=slope+swing*Math.sin(t*.2+phase);room.clock.value=t;room.slit.value.w=k;d.set(-k,1,.5).normalize();sun.position.copy(sun.target.position).addScaledVector(d,sun.shadow.camera.right*3)}}

const BOX=`float box(vec3 o,vec3 d,vec3 c,vec3 b,out vec3 nn){vec3 m=1./d,k=abs(m)*b,t1=-m*(o-c)-k,t2=-m*(o-c)+k;float tn=max(max(t1.x,t1.y),t1.z),tf=min(min(t2.x,t2.y),t2.z);nn=-sign(d)*step(t1.yzx,t1.xyz)*step(t1.zxy,t1.xyz);return tn>tf||tf<0.?-1.:tn;}`
const SLABS='{vec2 g=vec2(p.x/1.7+.5,p.z/1.7);float j=max(joint(g.x,.0034),joint(g.y,.0034));diffuseColor.rgb*=(1.+.04*(h2(floor(g+.5))-.5)+.04*(n2(p.xz*3.1)-.5)+.03*(n2(p.xz*21.)-.5))*(1.-.36*j);}'
/** Cast wall in large panels with their tie holes. */
const PANELS='{vec2 g=vec2(p.x/2.05+.62,p.y/1.263);float j=max(joint(g.x,.0034),joint(g.y,.0048));vec2 c=(abs(fract(g)-.5)-vec2(.30,.27))*vec2(2.05,1.263);float d=length(c),f=fwidth(d);diffuseColor.rgb*=(1.+.035*(h2(floor(g))-.5)+.05*(n2(p.xy*1.1)-.5)+.03*(n2(p.xy*9.)-.5))*(1.-.30*j)*(1.-.38*(1.-smoothstep(.024-f,.024+f,d)));}'
/** The monument: one closed processor on two steps of limestone, in a gallery that is open to the sky along a single line. */
function hero(w:World,dark:boolean){
 const room:Room={slit:{value:new THREE.Vector4(-1.42,.21,5.05,.36)},clock:{value:0}},kit=chipKit(w,room),WALL=-3.4
 // The gallery prints as one breath of tone round the monument, the floor as a pool of light under it.
 const pool='float e=min(length((q-vec2(.64,.57))/vec2(.56,.58)),length((q-vec2(.60,.17))/vec2(.66,.25)))+(n2(q*vec2(3.,4.))-.5)*.10;a=1.-smoothstep(.16,1.,e);a*=a*(3.-2.*a);'+fall(dark)
 // Honed floor: slabs, and the monument mirrored in them by tracing three boxes.
 const floor=skin(room,0xc3c4c4,{roughness:.5,envMapIntensity:.8},{head:BOX,ink:pool,tint:SLABS,
  occlude:`ao=min(1.,.30+.72*smoothstep(0.,1.3,away(p.xz,vec2(0.),vec2(1.66,.96))))*(.62+.38*smoothstep(0.,1.6,p.z-(${WALL.toFixed(1)})));`,
  shine:`vec3 nn;float f=.05+.95*pow(1.-max(dot(n,v),0.),4.),best=9.;vec3 hit=vec3(0.);float t=box(p,r,vec3(0.,.085,0.),vec3(1.62,.085,1.0),nn);if(t>0.){best=t;hit=vec3(.42,.42,.41)*(.5+.5*nn.z)*(1.+1.6*sheet(p+r*t));}t=box(p,r,vec3(0.,.255,0.),vec3(1.40,.085,.72),nn);if(t>0.&&t<best){best=t;hit=vec3(.42,.42,.41)*(.5+.5*nn.z)*(1.+1.6*sheet(p+r*t));}t=box(p,r,vec3(0.,1.88,.05),vec3(1.21,1.51,.13),nn);if(t>0.&&t<best){best=t;vec3 h=p+r*t;float l=step(abs(h.x),1.01)*step(abs(h.y-1.88),1.31)*nn.z;hit=mix(vec3(.05,.052,.058),vec3(.42,.43,.45)*(1.+2.*sheet(h)),l);}
   float k=step(best,8.9)*f*.95*exp(-best*.30);outgoingLight=mix(outgoingLight,hit,clamp(k,0.,.66));`})
 w.add(new THREE.PlaneGeometry(26,18),floor,[0,0,3],w.scene,[-Math.PI/2,0,0]).castShadow=false
 const wall=skin(room,0xc6c8c9,{roughness:.86,envMapIntensity:.75},{ink:pool,tint:PANELS,occlude:'ao=(.74+.34*smoothstep(0.,1.3,p.y))*(.92+.14*smoothstep(0.,.9,uSlit.z-p.y))*(.94+.62*exp(-abs(p.x-uSlit.x)*.9-(uSlit.z-p.y)*.55));'})
 w.add(new THREE.PlaneGeometry(26,5.05),wall,[0,2.525,WALL]).castShadow=false
 const roof=skin(room,0xe6e7e8,{roughness:.9,envMapIntensity:.85},{ink:pool,occlude:'ao=2.5+.7*exp(-abs(p.x-uSlit.x)*1.1);',shine:'float s=fwidth(p.x)*.8+.004;outgoingLight=mix(outgoingLight,vec3(3.2,3.1,2.95),smoothstep(uSlit.y+s,uSlit.y-s,abs(p.x-uSlit.x)));'})
 w.add(new THREE.PlaneGeometry(26,16),roof,[0,5.05,WALL+8],w.scene,[Math.PI/2,0,0]).castShadow=false
 const set=w.group(),stone=skin(room,0xd3d0c9,{roughness:.72,envMapIntensity:.9},{tint:'{float s=n2(p.xz*7.+p.y*11.),t=n2(vec2(p.x*2.1+p.z*2.3,p.y*24.));diffuseColor.rgb*=1.+.05*(s-.5)+.07*(t-.5)-.08*step(.93,n2(p.xy*31.+p.z*29.));}',occlude:'ao=(.62+.38*smoothstep(0.,.10,p.y))*(p.y>.33?.5+.5*smoothstep(0.,.5,away(p.xz,vec2(0.,.05),vec2(1.2,.13))):p.y>.165&&p.y<.175?.62+.38*smoothstep(0.,.28,away(p.xz,vec2(0.),vec2(1.40,.72))):1.);'})
 w.box(3.24,.17,2.0,stone,[0,.085,0],set,.014);w.box(2.80,.17,1.44,stone,[0,.255,0],set,.014)
 w.box(2.34,.03,.28,kit.shoe,[0,.355,.05],set,.01)
 const chip=w.group(set,0,.37+SUB[1]/2,0);w.add(kit.geo.sub,kit.carrier,[0,0,0],chip);w.add(kit.geo.seal,kit.seal,[0,0,SUB[2]/2+.012],chip);w.add(kit.geo.lid,kit.rim,[0,0,kit.zLid],chip)
 live(w.add(kit.geo.face,kit.lid,[0,0,kit.zFace],chip)).castShadow=false
 w.scatter(kit.pads.length,new THREE.BoxGeometry(.112,.044,SUB[2]+.010),kit.gold,(o,i)=>{const p=kit.pads[i]!;o.position.set(p.x,p.y,0);o.rotation.z=p.turn},chip)
 const who=visitor(w,room,[-.60,0,1.95],Math.PI-.42,.60,0x4d525b,0x2a211c,0xc08f70)
 w.contact(-.60,1.95,.17,.13,.5,.004)
 haze(w,room,-.35,WALL,.42,[16,5.05,0]);haze(w,room,2.9,.9,.16,[16,5.05,0])
 w.motes(60,{box:[4.2,4.4,3.4],center:[.1,2.5,.9],size:.010,color:0xfff0d8,power:1.6,flow:[.012,-.018,.004],wobble:.10,opacity:.45})
 weld(w.scene)
 const light=daylight(w,room,.37,.32,-.72)
 return(t:number)=>{light(t);who.head.rotation.set(-.42+.05*Math.sin(t*.31),.16*Math.sin(t*.23+.6),0);who.body.rotation.set(-.02+.006*Math.sin(t*1.2),0,.014*Math.sin(t*.37));who.g.rotation.z=.006*Math.sin(t*.37)}
}
/** The store: a long tray of finished parts in exact rows. One is awake, one is lifted by a slim vacuum pen, and the daylight walks along the rows. */
function gallery(w:World,dark:boolean){
 const room:Room={slit:{value:new THREE.Vector4(-2.2,.62,6.2,.34)},clock:{value:0}},kit=chipKit(w,room,true),WALL=-6.2
 const pool='float e=min(length((q-vec2(.5,.46))/vec2(.60,.56)),length((q-vec2(.5,.20))/vec2(.62,.42)))+(n2(q*vec2(7.,3.))-.5)*.10;a=1.-smoothstep(.22,1.,e);a*=a*(3.-2.*a);'+fall(dark)
 const COLS=10,ROWS=4,PX=1.24,PZ=1.52,K=.42,Z0=1.62,TOP=.30,xc=.40,x0=xc-(COLS-1)/2*PX,at=(c:number,r:number):[number,number]=>[x0+c*PX,Z0-r*PZ],LIFT=[7,3] as const,WAKE=[3,2] as const,zc=Z0-(ROWS-1)/2*PZ,W=COLS*PX+.14,D=ROWS*PZ+.14
 const half=[W/2,D/2].map(v=>v.toFixed(3)).join(),mid=zc.toFixed(3)
 w.add(new THREE.PlaneGeometry(40,20),skin(room,0xc3c4c4,{roughness:.5,envMapIntensity:.8},{head:BOX,ink:pool,tint:SLABS,occlude:`ao=(.34+.66*smoothstep(0.,.9,away(p.xz,vec2(${xc},${mid}),vec2(${half}))))*(.86+.14*smoothstep(0.,1.8,p.z-(${WALL.toFixed(1)})));`,
  shine:`vec3 nn;float f=.05+.95*pow(1.-max(dot(n,v),0.),4.),t=box(p,r,vec3(${xc},.17,${mid}),vec3(${half.split(',')[0]},.13,${half.split(',')[1]}),nn);if(t>0.)outgoingLight=mix(outgoingLight,vec3(.05,.053,.06)*(1.+3.*sheet(p+r*t)),clamp(f*1.1*exp(-t*.7),0.,.6));`}),[0,0,1],w.scene,[-Math.PI/2,0,0]).castShadow=false
 w.add(new THREE.PlaneGeometry(40,6.2),skin(room,0xc6c8c9,{roughness:.86,envMapIntensity:.75},{ink:pool,tint:PANELS,occlude:'ao=1.02+.26*smoothstep(0.,1.6,p.y);'}),[0,3.1,WALL]).castShadow=false
 // Tray: a dark anodised slab, ribs between the pockets, a ruled front edge.
 const tray=skin(room,0x33373d,{metalness:.55,roughness:.46,envMapIntensity:.5},{shine:'outgoingLight+=diffuseColor.rgb*tent(r,.3)*.35;',occlude:`{vec2 g=abs(fract(vec2((p.x-(${x0.toFixed(3)}))/${PX},(p.z-${Z0})/${PZ})+.5)-.5)*vec2(${PX},${PZ});if(p.y<.24&&p.y>.18)ao=.45+.3*smoothstep(.40,.50,g.x);}`})
 w.box(W,.17,D,tray,[xc,.125,zc],undefined,.02);w.box(W-.5,.06,D-.4,kit.seal,[xc,.02,zc])
 w.scatter(ROWS+1,new THREE.BoxGeometry(W,.10,.10),tray,(o,i)=>{o.position.set(xc,.255,Z0+PZ/2-i*PZ)});w.scatter(COLS+1,new THREE.BoxGeometry(.10,.10,D),tray,(o,i)=>{o.position.set(x0-PX/2+i*PX,.2545,zc)})
 const spots:[number,number][]=[];for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(!(c===LIFT[0]&&r===LIFT[1])&&!(c===WAKE[0]&&r===WAKE[1]))spots.push([c,r])
 const flat=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2),pose=(o:THREE.Object3D,c:number,r:number,z:number)=>{const [x,y]=at(c,r);o.position.set(x,TOP+z*K,y);o.quaternion.copy(flat);o.scale.setScalar(K)}
 // One contact is two faces only: the top of the carrier and its flank.
 const strip=(()=>{const list=kit.pads.map(p=>{const a=new THREE.PlaneGeometry(.112,.044),b=new THREE.PlaneGeometry(SUB[2],.044);a.translate(0,0,SUB[2]/2+.004);b.rotateY(Math.PI/2);b.translate(.058,0,0);const g=mergeGeometries([a,b]);g.rotateZ(p.turn);g.translate(p.x,p.y,0);return g});const g=mergeGeometries(list);for(const x of list)x.dispose();return g})()
 const parts:[THREE.BufferGeometry,THREE.Material,number][]=[[kit.geo.sub,kit.carrier,0],[kit.geo.lid,kit.rim,kit.zLid],[kit.geo.face,kit.lid,kit.zFace],[strip,kit.gold,0]]
 for(const [g,m,z] of parts){const s=w.scatter(spots.length,g,m,(o,i)=>pose(o,spots[i]![0],spots[i]![1],z));s.castShadow=g===kit.geo.sub||g===kit.geo.lid}
 const whole=(parent:THREE.Object3D,face:THREE.Material)=>{const g=w.group(parent);g.quaternion.copy(flat);g.scale.setScalar(K);for(const [a,m,z] of parts)live(w.add(a,m===kit.lid?face:m,[0,0,z],g)).castShadow=m!==kit.lid&&m!==kit.gold;return g}
 const awake=skin(room,0xc3c8ce,{...kit.art,roughness:1,metalness:.62,envMapIntensity:.3},{shine:'float e=1.+.25*sin(uClock*.7);vec2 d=abs(vRoughnessMapUv-vec2(.5,.592))-vec2(.29,.268);outgoingLight=outgoingLight*.8+diffuseColor.rgb*tent(r,.35)*.3+vec3(1.,.56,.20)*e*(3.4*texture2D(roughnessMap,vRoughnessMapUv).b+.55)*smoothstep(.015,-.015,max(d.x,d.y));'})
 {const [x,z]=at(...WAKE),g=w.group(w.scene,x,TOP,z);whole(g,awake)}
 const [lx,lz]=at(...LIFT),held=joint(w,w.scene,lx,TOP,lz);whole(held,kit.lid)
 // Vacuum pen under a slim portal axis.
 const white=skin(room,0xb4bac1,{roughness:.34,clearcoat:.6,clearcoatRoughness:.15}),steel=skin(room,0xc9ccd0,{metalness:.9,roughness:.25,envMapIntensity:.6},{shine:'outgoingLight+=diffuseColor.rgb*tent(r,.1)*.6;'}),rubber=skin(room,0x15171a,{roughness:.7})
 const pen=w.group(held,0,kit.zFace*K,0),BEAM=1.98
 w.lathe([[.001,.0],[.105,.0],[.075,.045],[.085,.06],[.060,.095],[.066,.108],[.034,.135],[.001,.135]],rubber,[0,0,0],pen,false);w.cyl(.020,.020,.24,steel,[0,.22,0],pen,16);w.lathe([[.001,.30],[.028,.30],[.054,.37],[.062,.43],[.062,.80],[.054,.86],[.001,.86]],white,[0,0,0],pen,false);w.cyl(.0635,.0635,.016,steel,[0,.47,0],pen,24);w.cyl(.0635,.0635,.016,steel,[0,.75,0],pen,24);w.cyl(.026,.026,.80,steel,[0,1.22,0],pen,16)
 const span=W/2+.42;w.box(2*span+.12,.15,.15,white,[xc,BEAM,lz],undefined,.03);w.box(2*span-.1,.025,.02,rubber,[xc,BEAM,lz+.075],undefined,.006);for(const s of [-1,1]){w.box(.12,BEAM,.15,white,[xc+s*span,BEAM/2,lz],undefined,.03);w.box(.26,.05,.46,white,[xc+s*span,.025,lz],undefined,.02)}
 w.box(.46,.30,.10,white,[lx,BEAM,lz+.14],undefined,.03);w.box(.20,.34,.20,white,[lx,BEAM,lz],undefined,.03);w.box(.10,.016,.01,steel,[lx+.12,BEAM+.08,lz+.192],undefined,.004)
 const A=[-6.70,.85] as const,B=[-6.28,1.22] as const,who=visitor(w,room,[A[0],0,A[1]],1.15,.66,0x4d525b,0x2a211c,0xc08f70),two=visitor(w,room,[B[0],0,B[1]],1.75,.63,0xd2cec4,0x15120f,0x8a5a3e)
 for(const [x,z] of [A,B])w.contact(x,z,.19,.15,.5,.004)
 weld(w.scene)
 const light=daylight(w,room,.34,.03,0)
 return(t:number)=>{light(t);room.slit.value.x=-2.0+5.4*Math.sin(t*.13-.62)
  // Up out of its pocket, a long look, and down again.
  const c=((t+3)/22)%1,up=smooth(0,.24,c)*(1-smooth(.70,.95,c));held.position.y=TOP+.64*up
  who.head.rotation.set(-.05+.05*Math.sin(t*.31),.22*Math.sin(t*.23+.6),0);two.head.rotation.set(-.02+.04*Math.sin(t*.27+1),.3+.2*Math.sin(t*.19+2),0);who.g.rotation.z=.006*Math.sin(t*.37);two.g.rotation.z=.006*Math.sin(t*.33+1)}
}
export default {kind:'theme',id:'flagship-chip',title:'Flagship chip',create:ctx=>{const n=parseInt((ctx.backdrop??'#f4e5d0').slice(1),16),dark=(n>>16&255)*.3+(n>>8&255)*.59+(n&255)*.11<110;return ctx.mode==='front'?createWorld(ctx,front,w=>hero(w,dark)):createWorld(ctx,back,w=>gallery(w,dark))}} satisfies ThemeAsset
