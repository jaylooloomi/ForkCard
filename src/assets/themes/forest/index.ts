import { frontC } from "../front-c.ts"
import * as THREE from 'three'
import type {ThemeAsset, AssetFrame} from '../../contract'

/** Original miniature woodland: sculpted trees, layered organic ground and understory. */
const forest = {
  kind:'theme', id:'forest', title:'Forest',
  create(ctx){
    if(ctx.mode==="front")return frontC("forest",ctx)
    const group=new THREE.Group();group.name='theme:forest'
    const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
    if(!(w>0&&h>0&&Number.isFinite(w+h)))return{group,update(){}}
    let state=(ctx.seed>>>0)^0x26ac9f17
    const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
    const range=(a:number,b:number)=>a+(b-a)*rand(),n=ctx.mobile?10:18
    const phase=range(0,Math.PI*2)
    const scene=new THREE.Group();scene.rotation.x=.32;scene.name='forest:woodland';group.add(scene)
    const mats=(color:number,roughness=.85)=>new THREE.MeshStandardMaterial({color,roughness})
    const moss=mats(0x4b6939,.99)
    const stone=mats(0x7a8075,.94), canopy=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.93,vertexColors:true})
    const leafMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.88,side:THREE.DoubleSide})
    const litterMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,side:THREE.DoubleSide})
    const capMat=mats(0xb76938,.68), stemMat=mats(0xe0c8a2,.91)
    const mesh=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0,name?:string)=>{
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;if(name)o.name=name;p.add(o);return o
    }
    type Pose={x:number;y:number;z:number;sx?:number;sy?:number;sz?:number;ry?:number;rz?:number;rx?:number;color?:number}
    const instances=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,a:Pose[],name:string)=>{
      const o=new THREE.InstancedMesh(g,m,a.length),q=new THREE.Object3D()
      for(let i=0;i<a.length;i++){const t=a[i];q.position.set(t.x,t.y,t.z);q.scale.set(t.sx??1,t.sy??1,t.sz??1);q.rotation.set(t.rx??0,t.ry??0,t.rz??0);q.updateMatrix();o.setMatrixAt(i,q.matrix);if(t.color!==undefined)o.setColorAt(i,new THREE.Color(t.color))}
      o.name=name;o.castShadow=true;o.receiveShadow=true;p.add(o);return o
    }
    // Seeded tileable bark relief (actual Three DataTexture, not a painted image).
    const s=ctx.mobile?96:192,albedo=new Uint8Array(s*s*4),normal=new Uint8Array(s*s*4),heights=new Float32Array(s*s)
    for(let y=0;y<s;y++)for(let x=0;x<s;x++){
      const u=2*Math.PI*x/s,v=2*Math.PI*y/s
      const furrow=Math.pow(.5+.5*Math.sin(13*u+.52*Math.sin(3*v)+.20*Math.sin(7*u+v)),4)
      const ridge=.5+.5*Math.sin(23*u+Math.sin(v*2)+.12*Math.cos(v*5))
      heights[y*s+x]=.54+.23*ridge-.35*furrow+range(-.04,.04)+.06*Math.sin(5*u+v)
    }
    for(let y=0;y<s;y++)for(let x=0;x<s;x++){
      const j=(y*s+x)*4,t=THREE.MathUtils.clamp(heights[y*s+x],0,1)
      albedo[j]=Math.round(74+86*t);albedo[j+1]=Math.round(47+61*t);albedo[j+2]=Math.round(30+40*t);albedo[j+3]=255
      const dx=(heights[y*s+(x+1)%s]-heights[y*s+(x+s-1)%s])*1.9
      const dy=(heights[((y+1)%s)*s+x]-heights[((y+s-1)%s)*s+x])*1.9
      const inv=1/Math.sqrt(dx*dx+dy*dy+1);normal[j]=Math.round(127.5*(1-dx*inv));normal[j+1]=Math.round(127.5*(1-dy*inv));normal[j+2]=Math.round(127.5*(1+inv));normal[j+3]=255
    }
    const tex=(data:Uint8Array,color=false)=>{const t=new THREE.DataTexture(data,s,s,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;if(color)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t}
    const bark=new THREE.MeshStandardMaterial({color:0xffffff,map:tex(albedo,true),normalMap:tex(normal),roughness:.94,normalScale:new THREE.Vector2(.55,.55)})
    // Irregular elliptical soil strata and sculptured moss relief (vertex-level pigment).
    const groundAngles=ctx.mobile?48:72,rings=ctx.mobile?5:7
    function contour(a:number){return 1+.035*Math.sin(5*a+phase)+.021*Math.sin(11*a+.7)}
    function terrain(x:number,z:number){return .24+.065*Math.cos(1.6*x+phase)*Math.sin(2.4*z)+.037*Math.sin(3*x+1.8*z)}
    const groundPos:number[]=[0,terrain(0,0),0],groundColor:number[]=[],groundIdx:number[]=[]
    const greens=[0x50633b,0x526b3a,0x678041,0x475e35,0x82714a].map(c=>new THREE.Color(c))
    const col=(r:number)=>{const c=greens[Math.min(greens.length-1,Math.floor(rand()*greens.length))].clone();if(r>.85)c.lerp(new THREE.Color(0x806344),.4);groundColor.push(c.r,c.g,c.b)}
    col(0)
    for(let j=1;j<=rings;j++)for(let i=0;i<groundAngles;i++){
      const a=i*Math.PI*2/groundAngles,r=j/rings,r2=r*contour(a)
      const x=2.7*r2*Math.cos(a),z=1.28*r2*Math.sin(a)
      groundPos.push(x,terrain(x,z),z);col(r)
    }
    for(let i=0;i<groundAngles;i++)groundIdx.push(0,1+(i+1)%groundAngles,1+i)
    for(let j=1;j<rings;j++)for(let i=0;i<groundAngles;i++){const a=1+(j-1)*groundAngles+i,b=1+(j-1)*groundAngles+(i+1)%groundAngles,c=a+groundAngles,d=b+groundAngles;groundIdx.push(a,b,c,b,d,c)}
    const ground=new THREE.BufferGeometry();ground.setAttribute('position',new THREE.Float32BufferAttribute(groundPos,3));ground.setAttribute('color',new THREE.Float32BufferAttribute(groundColor,3));ground.setIndex(groundIdx);ground.computeVertexNormals()
    mesh(scene,ground,new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1}),0,0,0,'forest:sculpted-moss-ground')
    const sidePos:number[]=[],sideIdx:number[]=[],sideColors:number[]=[]
    for(let ringI=0;ringI<3;ringI++)for(let i=0;i<=groundAngles;i++){
      const a=i*2*Math.PI/groundAngles,r=contour(a)*(ringI===2?.98:1),x=2.7*r*Math.cos(a),z=1.28*r*Math.sin(a)
      sidePos.push(x,ringI===0?terrain(x,z):ringI===1?.11:.015,z)
      const c=new THREE.Color(ringI===0?0x62472b:ringI===1?0x8d6440:0x73523a).multiplyScalar(range(.84,1.12));sideColors.push(c.r,c.g,c.b)
    }
    for(let r=0;r<2;r++)for(let i=0;i<groundAngles;i++){const a=r*(groundAngles+1)+i,b=a+1,c=a+groundAngles+1,d=c+1;sideIdx.push(a,c,b,b,c,d)}
    const sideGeo=new THREE.BufferGeometry();sideGeo.setAttribute('position',new THREE.Float32BufferAttribute(sidePos,3));sideGeo.setAttribute('color',new THREE.Float32BufferAttribute(sideColors,3));sideGeo.setIndex(sideIdx);sideGeo.computeVertexNormals()
    const cliff=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,vertexColors:true,side:THREE.DoubleSide});mesh(scene,sideGeo,cliff,0,0,0,'forest:soil-strata')
    // Curved tapering stems/root/branch meshes with actual cylindrical relief and UVs.
    function twig(points:THREE.Vector3[],radii:number[],radial=n,steps=points.length*3){
      const curve=new THREE.CatmullRomCurve3(points),frames=curve.computeFrenetFrames(steps,false),pos:number[]=[],uv:number[]=[],idx:number[]=[]
      const twist=range(0,Math.PI*2)
      for(let k=0;k<=steps;k++){
        const t=k/steps,j=Math.min(radii.length-2,Math.floor(t*(radii.length-1))),r=THREE.MathUtils.lerp(radii[j],radii[j+1],t*(radii.length-1)-j),p=curve.getPointAt(t)
        for(let i=0;i<=radial;i++){const a=i*2*Math.PI/radial,rr=r*(1+.12*Math.sin(5*a+twist+t*.9)+.045*Math.sin(8*a-3*t));const v=p.clone().addScaledVector(frames.normals[k],rr*Math.cos(a)).addScaledVector(frames.binormals[k],rr*Math.sin(a));pos.push(v.x,v.y,v.z);uv.push(i/radial,2*t)}
      }
      for(let k=0;k<steps;k++)for(let i=0;i<radial;i++){const a=k*(radial+1)+i,b=a+1,c=a+radial+1,d=c+1;idx.push(a,b,c,b,d,c)}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
    }
    // Non-spherical, lobed crown surfaces; fine leaf geometry breaks their edges.
    const crownGeo=new THREE.IcosahedronGeometry(1,ctx.mobile?1:2),cpos=crownGeo.attributes.position,ccol:number[]=[]
    for(let i=0;i<cpos.count;i++){
      const v=new THREE.Vector3().fromBufferAttribute(cpos,i),r=1+.10*Math.sin(5*v.x+4*v.z)+.06*Math.cos(v.y*8-v.x*3)
      v.multiplyScalar(r);cpos.setXYZ(i,v.x,v.y,v.z)
      const color=new THREE.Color(0xffffff).multiplyScalar(.76+.21*(.5+.5*Math.sin(v.x*8+v.z*6+phase)));ccol.push(color.r,color.g,color.b)
    }
    crownGeo.setAttribute('color',new THREE.Float32BufferAttribute(ccol,3));crownGeo.computeVertexNormals()
    const blade=new THREE.BufferGeometry();blade.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,-.055,.105,.012,0,.22,.027,.055,.105,.012,0,.105,.039],3));blade.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);blade.computeVertexNormals()
    const moving: {o:THREE.Group;phase:number;amount:number}[]=[]
    const crownPalette=[0x4f7538,0x678b46,0x789b4b,0x3f6331,0x82a24b]
    const forestTrees:[number,number,number,number][]=[[-1.57,.36,2.30,.22],[.04,.52,2.77,.27],[1.50,.11,1.99,.20]]
    forestTrees.forEach(([x,z,height,trunkR],treeI)=>{
      const tree=new THREE.Group();tree.name='forest:tree-'+treeI;tree.position.set(x,terrain(x,z),z);scene.add(tree)
      const lean=range(-.12,.12)
      const pts=[new THREE.Vector3(0,0,0),new THREE.Vector3(-lean*.2,height*.19,.02),new THREE.Vector3(lean*.28,height*.56,-.06),new THREE.Vector3(lean,height*.94,.02),new THREE.Vector3(lean*1.4,height,0)]
      mesh(tree,twig(pts,[trunkR*1.75,trunkR*.94,trunkR*.65,trunkR*.22,.012],n,ctx.mobile?12:20),bark,0,0,0,'forest:fluted-trunk')
      // Exposed flared roots curve downward and taper into the moss.
      for(let k=0;k<4;k++){
        const a=k*Math.PI*.5+range(-.22,.22),r=trunkR*range(1.5,2.3),p=new THREE.Vector3(Math.cos(a)*r,0,Math.sin(a)*r)
        mesh(tree,twig([new THREE.Vector3(0,.17,0),new THREE.Vector3(p.x*.57,.08,p.z*.57),p],[trunkR*.52,trunkR*.34,.009],ctx.mobile?6:10,6),bark)
      }
      const crown=new THREE.Group();crown.position.y=height*.45;crown.name='forest:wind-crown';tree.add(crown);moving.push({o:crown,phase:range(0,Math.PI*2),amount:range(.025,.043)})
      const clumps:Pose[]=[],leaves:Pose[]=[]
      for(let k=0;k<5;k++){
        const a=k*Math.PI*2/5+range(-.32,.32),radius=range(.49,.79)*(treeI===1?1.08:1),y=height*range(.35,.55)
        const end=new THREE.Vector3(Math.cos(a)*radius,y,Math.sin(a)*radius*.76)
        mesh(crown,twig([new THREE.Vector3(0,.10+k*.055,0),new THREE.Vector3(end.x*.53,end.y*.6,end.z*.52),end],[trunkR*.36,trunkR*.21,.015],ctx.mobile?7:11,8),bark,0,0,0,'forest:curved-branch')
        for(let j=0;j<3;j++){
          const sx=end.x+range(-.25,.25),sy=end.y+range(-.02,.21),sz=end.z+range(-.22,.22)
          clumps.push({x:sx,y:sy,z:sz,sx:range(.31,.43),sy:range(.28,.39),sz:range(.28,.40),ry:rand()*6.28,color:crownPalette[(treeI+k+j)%crownPalette.length]})
        }
        for(let j=0;j<(ctx.mobile?9:17);j++){
          const angle=rand()*Math.PI*2,rr=range(.28,.50)
          leaves.push({x:end.x+Math.cos(angle)*rr,y:end.y+range(-.19,.36),z:end.z+Math.sin(angle)*rr*.75,sx:range(.72,1.20),sy:range(.79,1.15),sz:1,ry:range(-3.14,3.14),rz:range(-2,2),rx:range(-1.4,1.4),color:crownPalette[Math.floor(rand()*crownPalette.length)]})
        }
      }
      clumps.push({x:lean,y:height*.57,z:.02,sx:.49,sy:.39,sz:.43,color:crownPalette[2]})
      instances(crown,crownGeo,canopy,clumps,'forest:sculpted-leaf-crown')
      instances(crown,blade,leafMat,leaves,'forest:individual-leaves')
    })
    // Low moss cushions, pebbles, oak-like curved litter and miniature bracket mushrooms.
    const rockGeo=new THREE.DodecahedronGeometry(1,0),rockPos=rockGeo.attributes.position
    for(let i=0;i<rockPos.count;i++){const v=new THREE.Vector3().fromBufferAttribute(rockPos,i);v.multiplyScalar(1+.12*Math.sin(9*v.x+5*v.z));rockPos.setXYZ(i,v.x,v.y,v.z)}rockGeo.computeVertexNormals()
    const stones:Pose[]=[{x:-1.93,y:terrain(-1.93,-.49)+.13,z:-.49,sx:.38,sy:.23,sz:.30,ry:1.4,color:0x90978a},{x:1.82,y:terrain(1.82,-.48)+.13,z:-.48,sx:.42,sy:.24,sz:.30,ry:.5,color:0x737967}]
    for(let i=0;i<8;i++){const a=range(0,Math.PI*2),r=range(.5,.82),x=2.7*r*Math.cos(a),z=1.28*r*Math.sin(a);stones.push({x,y:terrain(x,z)+.025,z,sx:range(.05,.115),sy:range(.035,.07),sz:range(.06,.12),ry:rand()*6.28,color:0x809080})}
    instances(scene,rockGeo,stone,stones,'forest:granite-rocks')
    const mossP:Pose[]=[],litter:Pose[]=[],grass:Pose[]=[]
    for(let i=0;i<(ctx.mobile?36:65);i++){
      const a=range(0,Math.PI*2),r=range(.23,.88),x=2.7*r*Math.cos(a),z=1.28*r*Math.sin(a)
      mossP.push({x,y:terrain(x,z)+.022,z,sx:range(.06,.19),sy:range(.026,.064),sz:range(.08,.16),ry:rand()*6.28,color:i%3===0?0x7c9a50:0x53743c})
      const ax=range(-2.12,2.12),az=range(-.78,.62)
      litter.push({x:ax,y:terrain(ax,az)+.022,z:az,sx:range(.56,.94),sy:range(.53,.98),sz:1,ry:rand()*6.28,rx:Math.PI/2,rz:range(-.3,.3),color:[0xa76c39,0xbd874a,0x99713f,0x735234][i%4]})
      grass.push({x,y:terrain(x,z),z,sx:.5,sy:range(.8,1.35),sz:1,ry:rand()*6.28,rz:range(-.35,.35),color:i%2?0x839d50:0x45652f})
    }
    instances(scene,new THREE.IcosahedronGeometry(1,0),moss,mossP,'forest:moss-cushions')
    instances(scene,blade,litterMat,litter,'forest:leaf-litter')
    instances(scene,blade,leafMat,grass,'forest:understory-blades')
    const stems:Pose[]=[],caps:Pose[]=[]
    for(let k=0;k<6;k++){const x=(k<3?-1.04:1.17)+range(-.22,.22),z=range(-.8,-.47),y=terrain(x,z),h=range(.10,.18),r=range(.09,.14);stems.push({x,y:y+h*.5,z,sx:.038,sy:h,sz:.038});caps.push({x,y:y+h,z,sx:r,sy:r*.8,sz:r,ry:rand()*6.28})}
    instances(scene,new THREE.CylinderGeometry(.72,1,1,ctx.mobile?8:14),stemMat,stems,'forest:mushroom-stems')
    const capGeo=new THREE.LatheGeometry([new THREE.Vector2(0,-.04),new THREE.Vector2(.73,-.08),new THREE.Vector2(1,0),new THREE.Vector2(.88,.38),new THREE.Vector2(.52,.65),new THREE.Vector2(0,.78)],ctx.mobile?10:20)
    instances(scene,capGeo,capMat,caps,'forest:mushroom-caps')
    // A tiny fallen twig connects ground and tree scale.
    mesh(scene,twig([new THREE.Vector3(-.56,terrain(-.56,-.52)+.025,-.52),new THREE.Vector3(-.21,terrain(-.21,-.63)+.04,-.63),new THREE.Vector3(.11,terrain(.11,-.59)+.025,-.59)],[.068,.052,.018],7,7),bark,0,0,0,'forest:fallen-twig')
    // Fit the actual sculpted geometry with margin for wind-driven crowns.
    const bounds=new THREE.Box3().setFromObject(scene,true),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3())
    const scale=.82*Math.min(w/size.x,h/size.y)
    group.scale.set(scale,scale,Math.min(scale,.49))
    group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2-center.x*scale,(ctx.bounds.minY+ctx.bounds.maxY)/2-center.y*scale,.60)
    function update({time,motion}:AssetFrame){
      const t=motion&&Number.isFinite(time)?time:0
      for(const a of moving){a.o.rotation.z=Math.sin(t*.65+a.phase)*a.amount;a.o.rotation.x=Math.sin(t*.47+a.phase+.7)*a.amount*.55}
    }
    update({time:0,delta:0,motion:false});return{group,update}
  }
} satisfies ThemeAsset
export default forest

