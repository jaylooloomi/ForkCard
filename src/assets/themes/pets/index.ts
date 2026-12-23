import * as T from 'three'
import type {ThemeAsset,ArtworkContext} from '../../contract'

type E=[number,number,number,number,number,number]
const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
const soft=(a:number,b:number,k:number)=>{const h=T.MathUtils.clamp(.5+.5*(b-a)/k,0,1);return T.MathUtils.lerp(b,a,h)-k*h*(1-h)}
const ell=(x:number,y:number,z:number,e:E)=>{
 const px=(x-e[0])/e[3],py=(y-e[1])/e[4],pz=(z-e[2])/e[5]
 const a=Math.hypot(px,py,pz),b=Math.hypot(px/e[3],py/e[4],pz/e[5])
 return b<1e-8?-Math.min(e[3],e[4],e[5]):a*(a-1)/b
}
const s=(a:number,b:number,x:number)=>T.MathUtils.smoothstep(x,a,b)
const ginger=new T.Color('#c8935e'),gold=new T.Color('#e6c4a0'),dark=new T.Color('#ab754c'),ivory=new T.Color('#f1e4d3')
function bodyColor(x:number,y:number,z:number,hx:number,hy:number,rear:boolean){
 const head=s(hy-.40,hy-.13,y)
 const faceZ=s(.13,.44,z)
 const chest=(rear?s(.11,.48,z)*(1-s(.10,.44,Math.abs(x-hx))):s(.10,.48,z)*(1-s(.10,.42,Math.abs(x))))*(1-head)
 const muzzle=head*faceZ*(1-s(.10,.31,Math.abs(x-hx)))*(1-s(hy-.13,hy+.05,y))
 const paw=(1-s(.04,.30,y))*s(.02,.32,z)
 const tailTone=rear?0:s(.40,.74,-x)*s(.15,.47,z)*(1-s(.34,.53,y));
 const cream=T.MathUtils.clamp(Math.max(chest*.78,muzzle*.83,paw*.82)*(1-tailTone*.78),0,1)
 const bands=.5+.5*Math.sin((rear?x*19.+y*6.:y*17.+x*3.8)+2.2*Math.sin(z*3.8+x*4.5))
 const stripe=s(.76,.98,bands)*(1-cream)*(1-head)*.23
 const brow=head*faceZ*s(hy+.10,hy+.30,y)*(1-s(.26,.47,Math.abs(x-hx)))
 const browLine=s(.84,.98,.5+.5*Math.cos((x-hx)*33.+(hy+.24-y)*9.*Math.sign(x-hx)))*brow*.30
 // Under-glaze blush on the integrated rounded ears, no glued pink plate.
 const ear=s(hy+.22,hy+.37,y)*s(.25,.36,Math.abs(x-hx))*s(.045,.13,z)*(1-s(hy+.40,hy+.51,y))
 const c=ginger.clone().lerp(gold,.18+.40*s(.00,.45,z)+.13*Math.sin(x*3.1+y*1.7+z*2.8))
 c.lerp(dark,Math.max(stripe,browLine,tailTone*.23));c.lerp(ivory,cream)
 c.lerp(new T.Color('#c5a087'),ear*.45)
 return c
}
/** A watertight, smooth implicit sculpt; no visible intersecting primitive
 * seams. Surface nets keep mobile triangles compact and produce shared normals. */
function sculpt(parts:E[],mobile:boolean,hx:number,hy:number,rear:boolean){
 const lo=V(Math.min(...parts.map(e=>e[0]-e[3]))-.12,-.11,Math.min(...parts.map(e=>e[2]-e[5]))-.12)
 const hi=V(Math.max(...parts.map(e=>e[0]+e[3]))+.12,Math.max(...parts.map(e=>e[1]+e[4]))+.12,Math.max(...parts.map(e=>e[2]+e[5]))+.12)
 const step=mobile?.067:.046
 const nx=Math.ceil((hi.x-lo.x)/step),ny=Math.ceil((hi.y-lo.y)/step),nz=Math.ceil((hi.z-lo.z)/step)
 const gx=nx+1,gy=ny+1
 const vi=(x:number,y:number,z:number)=>x+gx*(y+gy*z)
 const ci=(x:number,y:number,z:number)=>x+nx*(y+ny*z)
 const values=new Float32Array(gx*gy*(nz+1))
 for(let z=0;z<=nz;z++)for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
  const px=lo.x+x*step,py=lo.y+y*step,pz=lo.z+z*step
  let dist=1e3
  for(const e of parts)dist=soft(dist,ell(px,py,pz,e),.090)
  values[vi(x,y,z)]=dist
 }
 const cell=new Int32Array(nx*ny*nz).fill(-1),pos:number[]=[],colors:number[]=[],indices:number[]=[]
 const offsets=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]]
 const edges=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]]
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const vs=offsets.map(o=>values[vi(x+o[0],y+o[1],z+o[2])])
  if(vs.every(v=>v<0)||vs.every(v=>v>=0))continue
  let cx=0,cy=0,cz=0,count=0
  for(const [a,b] of edges){const av=vs[a],bv=vs[b];if((av<0)===(bv<0))continue
   const t=av/(av-bv),oa=offsets[a],ob=offsets[b];cx+=oa[0]+t*(ob[0]-oa[0]);cy+=oa[1]+t*(ob[1]-oa[1]);cz+=oa[2]+t*(ob[2]-oa[2]);count++
  }
  const px=lo.x+(x+cx/count)*step,py=lo.y+(y+cy/count)*step,pz=lo.z+(z+cz/count)*step
  cell[ci(x,y,z)]=pos.length/3;pos.push(px,py,pz)
  const c=bodyColor(px,py,pz,hx,hy,rear);colors.push(c.r,c.g,c.b)
 }
 const quad=(a:number,b:number,c:number,d:number,inside:boolean)=>{if(Math.min(a,b,c,d)<0)return;indices.push(...(inside?[a,b,c,a,c,d]:[a,c,b,a,d,c]))}
 for(let z=1;z<nz;z++)for(let y=1;y<ny;y++)for(let x=1;x<nx;x++){
  const val=values[vi(x,y,z)],inside=val<0
  if(inside!==(values[vi(x+1,y,z)]<0))quad(cell[ci(x,y-1,z-1)],cell[ci(x,y,z-1)],cell[ci(x,y,z)],cell[ci(x,y-1,z)],inside)
  if(inside!==(values[vi(x,y+1,z)]<0))quad(cell[ci(x-1,y,z-1)],cell[ci(x-1,y,z)],cell[ci(x,y,z)],cell[ci(x,y,z-1)],inside)
  if(inside!==(values[vi(x,y,z+1)]<0))quad(cell[ci(x-1,y-1,z)],cell[ci(x,y-1,z)],cell[ci(x,y,z)],cell[ci(x-1,y,z)],inside)
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(pos.flatMap((v,i)=>i%3===0?[v*1.5,pos[i+1]*1.5]:[]),2));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingBox();return geo
}
function fibre(seed:number){
 const n=64,pix=new Uint8Array(n*n*4);let a=seed>>>0
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  a=(Math.imul(a,1664525)+1013904223)>>>0
  const v=128+Math.sin(x*.85+Math.sin(y*.22)*.5)*13+(a/4294967296-.5)*42
  pix.set([v,v,v,255],(x+y*n)*4)
 }
 const map=new T.DataTexture(pix,n,n);map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true;return map
}
function almond(width:number,height:number,depth:number,mobile:boolean){
 const n=mobile?18:28,verts=[0,0,depth],faces:number[]=[]
 for(let r=1;r<=3;r++)for(let i=0;i<n;i++){
  const a=i/n*Math.PI*2,t=r/3
  verts.push(Math.cos(a)*width*t,Math.sin(a)*height*t*(.75+.25*Math.abs(Math.sin(a))),depth*(1-t*t))
 }
 for(let i=0;i<n;i++)faces.push(0,1+i,1+(i+1)%n)
 for(let r=0;r<2;r++)for(let i=0;i<n;i++){const a=1+r*n+i,b=1+r*n+(i+1)%n,c=a+n,d=b+n;faces.push(a,c,b,b,c,d)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(faces);geo.computeVertexNormals();return geo
}
function shadow(){
 const n=64,rgba=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const r=Math.hypot((x+.5-n/2)/(n/2),(y+.5-n/2)/(n/2))
  rgba.set([74,51,34,Math.round(122*Math.max(0,1-r*r)**2)],(y*n+x)*4)
 }
 const tex=new T.DataTexture(rgba,n,n);tex.needsUpdate=true
 return new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}))
}
function cat(ctx:ArtworkContext){
 const front=ctx.mode==='front',rear=!front,root=new T.Group(),animal=new T.Group(),rig=new T.Group()
 root.name=front?'Tabby portrait—hand sculpted':'Tabby at rest—paper vignette';root.add(rig);rig.add(animal)
 const hx=front?.07:.53,hy=front?1.43:.58,hz=.09
 const parts:E[]=front?[
  [-.03,.61,-.13,.54,.60,.43],[.04,.96,.06,.35,.43,.35],[.06,.88,.20,.35,.45,.28],
  [-.37,.40,-.14,.29,.38,.36],[.34,.39,-.13,.29,.37,.36],
  [-.15,.37,.30,.13,.38,.16],[.18,.37,.30,.13,.38,.16],
  [-.16,.14,.43,.17,.145,.235],[.18,.14,.43,.17,.145,.235],
  [-.40,.16,.01,.21,.17,.29],[.38,.16,.01,.21,.17,.29]
 ]:[
  [-.20,.38,-.06,.70,.38,.47],[-.47,.35,-.09,.43,.35,.43],[.26,.41,.07,.36,.32,.34],
  [.45,.49,.055,.32,.27,.30],[.59,.17,.30,.38,.16,.19],[.82,.14,.34,.26,.13,.18],[.84,.13,.14,.21,.13,.16]
 ]
 // Neck, skull, cheek and ears all share the same implicit volume.
 parts.push([hx,hy,hz,.44,.352,.38],[hx-.19,hy-.08,hz+.11,.245,.20,.25],[hx+.19,hy-.08,hz+.11,.245,.20,.25],[hx,hy-.16,hz+.25,.21,.15,.19],[hx,hy-.22,hz+.18,.20,.13,.16])
 for(const side of [-1,1]){
   parts.push([hx+side*.265,hy+.23,hz-.035,.155,.152,.13],
              [hx+side*.307,hy+.32,hz-.04,.113,.135,.108],
              [hx+side*.350,hy+.405,hz-.043,.049,.083,.060])
 }
 // Sculpt the tail directly into the rump: a chain of overlapping tapered
 // ovoids along a smooth curl. It is one mesh with the cat, no ring seam.
 const path=front?[[-.40,.23,-.28],[-.63,.21,-.07],[-.77,.19,.15],[-.74,.23,.36],[-.60,.29,.53],[-.42,.31,.60],[-.26,.27,.60]]:
  [[-.67,.29,-.23],[-.83,.23,-.09],[-.90,.18,.19],[-.76,.14,.42],[-.47,.12,.54],[-.18,.13,.57],[.05,.13,.55]]
 const curve=new T.CatmullRomCurve3(path.map(v=>V(v[0],v[1],v[2])))
 for(let i=0;i<=12;i++){const f=i/12,q=curve.getPoint(f),r=.121-.070*f;parts.push([q.x,q.y,q.z,r,r*.80,r*1.13])}
 const map=fibre(ctx.seed)
 const coat=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.42,metalness:0,clearcoat:.42,clearcoatRoughness:.32,bumpMap:map,bumpScale:.003})
 const body=new T.Mesh(sculpt(parts,ctx.mobile,hx,hy,rear),coat);body.name='unified sculpted feline anatomy';animal.add(body)
 // The global key light otherwise projects a hard cutout shadow on paper.
 // Small custom soft contact shadow integrates the sculpture into the page.
 const shade=shadow();shade.scale.set(front?1.82:2.55,front?.46:.41,1);shade.position.set(front?0:.04,.10,-.26);shade.name='soft contact shadow above paper';rig.add(shade)
 const head=new T.Group();head.name='face-detail';head.position.set(hx,hy,hz);animal.add(head)
 const m=(color:number,roughness=.72)=>new T.MeshStandardMaterial({color,roughness})
 const glaze=new T.MeshPhysicalMaterial({color:0x967747,roughness:.19,clearcoat:1,clearcoatRoughness:.08})
 const iris=new T.MeshPhysicalMaterial({color:0x746039,roughness:.19,clearcoat:1,clearcoatRoughness:.08})
 const pupil=new T.MeshPhysicalMaterial({color:0x302418,roughness:.16,clearcoat:1,clearcoatRoughness:.08})
 const glint=new T.MeshBasicMaterial({color:0xfff8e9}),nose=m(0x986c5d,.37),lip=m(0xac8268),whisker=m(0xcaa88a,.80)
 const eyes:T.Group[]=[]
 for(const side of [-1,1]){
  const eye=new T.Group();eye.name='almond amber eye';eye.position.set(side*.184,.068,.333);eye.rotation.y=side*.31;eye.rotation.z=side*.14;head.add(eye);eyes.push(eye)
  const mesh=(g:T.BufferGeometry,mat:T.Material,z:number)=>{const o=new T.Mesh(g,mat);o.position.z=z;eye.add(o);return o}
  // Convex glazed eye inset without painted black linework.
  mesh(almond(.109,.063,.028,ctx.mobile),glaze,.007)
  mesh(almond(.084,.051,.024,ctx.mobile),iris,.022)
  mesh(almond(.022,.044,.011,ctx.mobile),pupil,.047)
  const shine=mesh(almond(.012,.009,.003,ctx.mobile),glint,.057);shine.position.x=-.019;shine.position.y=.022
 }
 const nshape=new T.Shape();nshape.moveTo(-.072,.010);nshape.quadraticCurveTo(-.045,.04,0,.032);nshape.quadraticCurveTo(.045,.04,.071,.010);nshape.quadraticCurveTo(.04,-.025,0,-.043);nshape.quadraticCurveTo(-.04,-.025,-.072,.010)
 const n=new T.Mesh(new T.ExtrudeGeometry(nshape,{depth:.024,bevelEnabled:true,bevelSize:.010,bevelThickness:.007,curveSegments:8,bevelSegments:2}),nose);n.name='small sculpted nose';n.position.set(0,-.116,.462);head.add(n)
 function line(points:T.Vector3[],radius:number,material:T.Material,parent:T.Object3D){
  const o=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),ctx.mobile?8:13,radius,ctx.mobile?4:6,false),material);parent.add(o);return o
 }
 line([V(0,-.158,.457),V(0,-.198,.439),V(-.060,-.217,.409)],.0037,lip,head)
 line([V(0,-.198,.439),V(.060,-.217,.409)],.0037,lip,head)
 // Minute cheek impressions are intentionally omitted: a clean glazed surface
 // is more elegant than painted whisker linework at business-card scale.
 void whisker
 // Tiny etched toe separation rather than spherical welded-on paws.
 for(const side of [-1,1]){
  const x=front?side*.18:.76+side*.12,z=front?.58:.47
  line([V(x-.040,.115,z),V(x-.034,.065,z+.003)],.004,lip,animal)
 }
 for(const o of [body,...head.children])if(o instanceof T.Mesh){o.castShadow=false;o.receiveShadow=false}
 animal.rotation.y=front?-.53:.37
 // Safe print fit using actual complete mesh bounds, margin for gentle
 // breathing and tail motion. Align figure on the lower baseline.
 rig.updateMatrixWorld(true);const box=new T.Box3().setFromObject(rig,true),size=box.getSize(V(0,0,0)),cx=(box.min.x+box.max.x)/2
 const bw=ctx.bounds.maxX-ctx.bounds.minX,bh=(front?ctx.bounds.maxY:Math.min(-.85,ctx.bounds.maxY))-ctx.bounds.minY
 const scale=Math.min(bw/(size.x+.25),Math.max(.08,bh)/(size.y+.24))
 root.scale.set(scale,scale,Math.min(scale,.76));root.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2-cx*scale,ctx.bounds.minY-box.min.y*scale+.08*bh,.43)
 const phase=(ctx.seed%37)*.113
 const animate=(t:number,motion:boolean)=>{
  const time=motion?t:0
  animal.scale.y=1+(motion?.011*Math.sin(time*1.65+phase):0)
  animal.rotation.y=(front?-.53:.37)+(motion?.025*Math.sin(time*.62+phase):0)
  const cycle=(Math.max(0,time)+phase)%5.4,blink=motion?1-.87*Math.exp(-Math.pow((cycle-.29)/.093,2)):1
  for(const eye of eyes)eye.scale.y=front?blink:blink*.36+.05
 }
 animate(0,false)
 return {group:root,update(frame:{time:number;motion:boolean}){if(frame.motion)animate(frame.time,true)}}
}
const pets:ThemeAsset={kind:'theme',id:'pets',title:'Pets',create:cat}
export default pets
