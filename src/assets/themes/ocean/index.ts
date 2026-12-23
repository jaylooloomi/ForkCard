import { frontC } from "../front-c.ts"
import * as THREE from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {AssetFrame, ThemeAsset} from '../../contract'

const TAU=2*Math.PI
const fract=(n:number)=>n-Math.floor(n)
const rnd=(i:number,seed:number)=>fract(Math.sin(i*127.1+(seed>>>0)*.01317+18.713)*43758.5453)
const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
function sandMap(seed:number,n:number){
  const out=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,r=rnd(i,seed),grain=rnd(Math.floor(x/3)+n*Math.floor(y/3),seed+97)
    const ripple=Math.sin((x*.27+y*.31)+.5*Math.sin(x*.15))*.5+.5
    const k=.7+.3*(.58*r+.24*grain+.18*ripple)
    out.set([223*k,200*k,160*k,255],4*i)
  }
  const t=new THREE.DataTexture(out,n,n,THREE.RGBAFormat)
  t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true
  t.name='ocean:seeded-sand';return t
}
/** A closed streamlined fish surface with front-facing gill coloration and scaled belly. */
function fishBody(mobile:boolean){
  const stations=mobile?12:22,segments=mobile?12:20,p:number[]=[],c:number[]=[],idx:number[]=[]
  const colors=[new THREE.Color(0x285967),new THREE.Color(0x8cc1b7),new THREE.Color(0xf1d9a2)]
  for(let i=0;i<=stations;i++)for(let j=0;j<=segments;j++){
    const t=i/stations,a=j/segments*TAU
    const r=(i===0||i===stations)?0:.015+.233*Math.pow(Math.sin(Math.PI*t),.91)*(1-.20*t)
    const x=.47-t*.94,y=r*Math.cos(a),z=.59*r*Math.sin(a)
    p.push(x,y,z)
    const dorsal=(Math.cos(a)+1)/2
    const stripe=Math.exp(-Math.pow((t-.24)/.045,2))*.35
    const base=colors[2].clone().lerp(colors[1],THREE.MathUtils.smoothstep(dorsal,.12,.66)).lerp(colors[0],THREE.MathUtils.smoothstep(dorsal,.72,1))
    base.lerp(colors[0],stripe);c.push(base.r,base.g,base.b)
    if(i<stations&&j<segments){const q=i*(segments+1)+j,b=q+segments+1;idx.push(q,b,q+1,q+1,b,b+1)}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(idx);g.computeVertexNormals()
  return g
}
/** Actual curved fin, not a screen sprite. The geometry is closed by thickness. */
function finGeometry(points:number[][]){
  const shape=new THREE.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath()
  return new THREE.ExtrudeGeometry(shape,{depth:.012,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.006,bevelThickness:.006,curveSegments:5})
}
function coralBranchGeometry(seed:number,mobile:boolean){
  const geos:THREE.BufferGeometry[]=[]
  const n=mobile?7:12
  const tube=(pts:THREE.Vector3[],r:number)=>geos.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),n,r,mobile?5:8,false))
  for(let i=0;i<5;i++){
    const x=(i-2)*.13,base=V(x*.32,0,.00),h=.45+rnd(i,seed)*.40, bend=.11*(i-2)
    const mid=V(x*.70,h*.53,.03*Math.sin(i)),end=V(x+bend,h,.10*Math.sin(i*.7))
    tube([base,mid,end],.048-(i%2)*.009)
    for(let j=0;j<2;j++){
      const side=j?1:-1,tip=mid.clone().lerp(end,.72).add(V(.17*side,.12+.09*rnd(i*3+j,seed),.08*side))
      tube([mid,mid.clone().lerp(tip,.51).add(V(.015*side,.035,0)),tip],.026)
    }
  }
  const g=mergeGeometries(geos)!;geos.forEach(s=>s.dispose());return g
}
function grassGeometry(mobile:boolean,seed:number){
  const p:number[]=[],idx:number[]=[],colors:number[]=[],steps=mobile?8:13
  const a=new THREE.Color(0x226956),b=new THREE.Color(0x8aab5d)
  for(let i=0;i<5;i++){
    const start=p.length/3,h=.44+.29*rnd(i+21,seed),bend=(i-2)*.15
    for(let j=0;j<=steps;j++){
      const t=j/steps,s=.003+.051*Math.sin(Math.PI*t)
      for(const side of [-1,1]){
        p.push(bend*t*t+side*s,h*t,.10*Math.sin(t*2.4)+.025*Math.sin(i))
        const k=a.clone().lerp(b,t*.85);colors.push(k.r,k.g,k.b)
      }
      if(j<steps){let q=start+j*2;idx.push(q,q+1,q+2,q+1,q+3,q+2)}
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();return g
}
const asset={
  kind:'theme',id:'ocean',title:'Ocean',
  create(ctx){
    if(ctx.mode==="front")return frontC("ocean",ctx)
    const group=new THREE.Group();group.name='theme:ocean'
    const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
    if(!(w>0&&h>0&&[minX,maxX,minY,maxY,w,h].every(Number.isFinite)))return{group,update(){}}
    const rig=new THREE.Group();rig.name='ocean:diorama';group.add(rig)
    const mobile=ctx.mobile,n=mobile?16:32
    const mat=(color:number,roughness=.65,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
    function make(p:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0,name=''){
      const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;p.add(mesh)
      if(name)mesh.name='ocean:'+name;return mesh
    }
    const teal=mat(0x205d66,.47),cream=mat(0xd1ba91,.79),rock=mat(0x73847a,.93)
    const sand=new THREE.MeshStandardMaterial({color:0xffffff,map:sandMap(ctx.seed,mobile?64:128),roughness:.95})
    const coral=new THREE.MeshPhysicalMaterial({color:0xf19a82,roughness:.78,sheen:.23,sheenColor:new THREE.Color(0xe8c9a7),sheenRoughness:.7})
    const coralAlt=mat(0xc87571,.79), grass=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.71,side:THREE.DoubleSide})
    const bodyMat=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.39,clearcoat:.32,clearcoatRoughness:.5})
    const fins=new THREE.MeshPhysicalMaterial({color:0xd4af79,roughness:.54,clearcoat:.22,side:THREE.DoubleSide})
    const eye=mat(0x172e36,.24),eyeRim=mat(0xe3d39a,.44)
    // Low cut-away sand shelf, deep turquoise water glass beneath.
    const plinth=make(rig,new THREE.CylinderGeometry(2.28,2.48,.17,n*2),teal,0,.085,0,'water-plinth');plinth.scale.z=.37
    const rim=make(rig,new THREE.CylinderGeometry(2.39,2.28,.075,n*2),cream,0,.205,0);rim.scale.z=.38
    const sp:number[]=[],su:number[]=[],sc:number[]=[],si:number[]=[];const rings=mobile?7:13
    const a=new THREE.Color(0xc2d3ab),b=new THREE.Color(0xf3d9a8)
    for(let i=0;i<=rings;i++)for(let j=0;j<=n*2;j++){
      const o=j/(n*2)*TAU,r=i/rings,x=2.35*r*Math.cos(o),z=.90*r*Math.sin(o)
      const y=.24+.12*(1-r*r)+.032*Math.sin(x*4.8+z*3.2)*Math.min(1,4*(1-r))
      sp.push(x,y,z);su.push(.5+x/4.7,.5+z/1.8)
      const col=a.clone().lerp(b,.65+.27*Math.sin(o*3+r*6.0));sc.push(col.r,col.g,col.b)
      if(i<rings&&j<n*2){const q=i*(n*2+1)+j,f=q+n*2+1;si.push(q,q+1,f,q+1,f+1,f)}
    }
    const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));sg.setAttribute('uv',new THREE.Float32BufferAttribute(su,2));sg.setAttribute('color',new THREE.Float32BufferAttribute(sc,3));sg.setIndex(si);sg.computeVertexNormals();sand.vertexColors=true
    make(rig,sg,sand,0,0,0,'sandy-seabed')
    // Curved translucent water layers form a gentle open backdrop; colored caustic stripes are not billboards.
    const waterMat=new THREE.MeshPhysicalMaterial({color:0x7ec9bc,roughness:.28,transparent:true,opacity:.19,depthWrite:false,side:THREE.DoubleSide,clearcoat:.5})
    const waterDeep=new THREE.MeshPhysicalMaterial({color:0x367f8b,roughness:.33,transparent:true,opacity:.13,depthWrite:false,side:THREE.DoubleSide})
    const backDrop=(height:number,z:number,m:THREE.Material)=>{
      const pp:number[]=[],ii:number[]=[]
      for(let j=0;j<=n;j++){const t=j/n,x=(t-.5)*4.48,curve=.06*Math.cos(t*TAU)
        pp.push(x,.33,z+curve,x,height-.24*x*x/5+.08*Math.sin(t*TAU*2),z+curve+.07)
        if(j<n){const k=j*2;ii.push(k,k+1,k+2,k+1,k+3,k+2)}
      }
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));g.setIndex(ii);g.computeVertexNormals()
      const o=make(rig,g,m,0,0,0,'water-layer');o.castShadow=false;o.receiveShadow=false;return o
    }
    const backdrop=backDrop(2.49,-.75,waterDeep);const backdrop2=backDrop(2.23,-.62,waterMat)
    const rubble=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,mobile?0:1),rock,11)
    const dummy=new THREE.Object3D();rubble.name='ocean:seabed-rocks';rig.add(rubble);rubble.castShadow=true;rubble.receiveShadow=true
    for(let i=0;i<11;i++){
      const x=(rnd(i+80,ctx.seed)-.5)*3.97,z=(rnd(i+94,ctx.seed)-.5)*.76
      dummy.position.set(x,.34,z);dummy.rotation.set(.5*rnd(i+11,ctx.seed),TAU*rnd(i+45,ctx.seed),.3*rnd(i+65,ctx.seed))
      let r=.065+.12*rnd(i+79,ctx.seed);dummy.scale.set(r*1.4,r*.56,r);dummy.updateMatrix();rubble.setMatrixAt(i,dummy.matrix)
      rubble.setColorAt(i,new THREE.Color(0xb7c1a8).lerp(new THREE.Color(0x708a8a),rnd(i+103,ctx.seed)))
    }
    rubble.instanceMatrix.needsUpdate=true;rubble.computeBoundingBox();rubble.computeBoundingSphere()
    let plantGroups:THREE.Group[]=[]
    for(const [i,x,z,s] of [[0,-1.80,.42,.85],[1,-.78,-.25,.72],[2,1.17,.40,.83],[3,1.74,-.31,.71]] as const){
      let p=new THREE.Group();p.position.set(x,.34,z);p.scale.setScalar(s);rig.add(p);plantGroups.push(p)
      make(p,grassGeometry(mobile,ctx.seed+i*11),grass,0,0,0,'grass')
    }
    const corals=coralBranchGeometry(ctx.seed,mobile)
    make(rig,corals,coral,-1.36,.35,.39,'peach-coral').scale.setScalar(.96)
    make(rig,corals,coralAlt,1.54,.36,.03,'rose-coral').scale.set(.78,.78,.78)
    // Goldfish-like reef school: genuine tapered 3-dimensional surfaces with articulated tails/fins.
    const body=fishBody(mobile),tail=finGeometry([[0,0],[-.24,.23],[-.18,.07],[-.32,0],[-.18,-.07],[-.24,-.23]])
    const dorsal=finGeometry([[-.31,0],[-.07,.20],[.24,0]])
    const pectoral=finGeometry([[0,0],[-.21,-.12],[-.16,-.02]])
    const eyeGeo=new THREE.SphereGeometry(.034,mobile?7:11,mobile?5:8),rimGeo=new THREE.SphereGeometry(.052,mobile?7:11,mobile?5:8)
    const fish:Array<{o:THREE.Group;tail:THREE.Group;fins:THREE.Mesh[];x:number;y:number;z:number;phase:number}>=[]
    const school=mobile?4:5
    for(let i=0;i<school;i++){
      const o=new THREE.Group();o.name='ocean:fish:'+i;rig.add(o)
      const s=.62+.24*rnd(i+120,ctx.seed);o.scale.setScalar(s)
      make(o,body,bodyMat,0,0,0,'fish-body')
      const t=new THREE.Group();t.name='ocean:tail:'+i;t.position.x=-.44;o.add(t);make(t,tail,fins)
      make(o,dorsal,fins,-.04,.15,-.003)
      const fin1=make(o,pectoral,fins,.09,-.02,.121),fin2=make(o,pectoral,fins,.09,-.02,-.121)
      fin1.rotation.y=.55;fin2.rotation.y=-.55
      for(const side of [-1,1]){
        make(o,rimGeo,eyeRim,.30,.065,side*.081).scale.z=.6
        make(o,eyeGeo,eye,.31,.067,side*.106).scale.z=.6
      }
      fish.push({o,tail:t,fins:[fin1,fin2],x:-1.43+i*.72,y:1.27+.29*(i%2)+.13*rnd(i+137,ctx.seed),z:-.02+i*.012,phase:TAU*rnd(i+200,ctx.seed)})
    }
    const s=.9*Math.min(w/5.15,h/2.8)
    group.scale.set(s,s,Math.min(s,.43));group.position.set((minX+maxX)/2,(minY+maxY)/2-1.24*s,.56)
    function update(frame:AssetFrame){
      const active=frame.motion&&Number.isFinite(frame.time),t=active?frame.time:0
      for(let i=0;i<fish.length;i++){
        const f=fish[i],phase=f.phase
        f.o.position.set(f.x+.20*Math.sin(t*.48+phase),f.y+.095*Math.sin(t*.77+phase),f.z+.09*Math.cos(t*.45+phase))
        f.o.rotation.y=.14*Math.sin(t*.48+phase);f.o.rotation.z=.055*Math.cos(t*.65+phase)
        f.tail.rotation.y=.33*Math.sin(t*3.25+phase)
        f.fins[0].rotation.y=.54+.16*Math.cos(t*2.4+phase)
        f.fins[1].rotation.y=-.54-.16*Math.cos(t*2.4+phase)
      }
      plantGroups.forEach((p,i)=>{p.rotation.z=.057*Math.sin(t*.72+i*.9);p.rotation.x=.028*Math.cos(t*.65+i)})
      backdrop.scale.y=1+.012*Math.sin(t*.39);backdrop2.scale.y=1+.013*Math.cos(t*.46)
    }
    update({time:0,delta:0,motion:false});return{group,update}
  }
} satisfies ThemeAsset
export default asset

