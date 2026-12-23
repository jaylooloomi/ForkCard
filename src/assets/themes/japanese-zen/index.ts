import { frontC } from "../front-c.ts"
import * as THREE from 'three'
import type {ThemeAsset, AssetFrame} from '../../contract'

/** An original quiet miniature: weathered stone, raked sand, bamboo and a timber shelter. */
const theme={
  kind:'theme', id:'japanese-zen', title:'Japanese Zen',
  create(ctx){
    if(ctx.mode==="front")return frontC("japanese-zen",ctx)
    const group=new THREE.Group(); group.name='theme:japanese-zen'
    const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
    if(!(w>0&&h>0&&Number.isFinite(w+h)))return {group,update(){}}
    let s=(ctx.seed>>>0)^0x987b612e
    const rand=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
    const between=(a:number,b:number)=>a+(b-a)*rand()
    const scene=new THREE.Group(); scene.name='zen:garden';scene.rotation.x=.49;scene.rotation.y=-.08;group.add(scene)
    const standard=(color:number,roughness=.88)=>new THREE.MeshStandardMaterial({color,roughness})
    const wood=standard(0x865832,.78), endWood=standard(0x60442c,.87), cedar=standard(0xb1834f,.73), tile=standard(0x3b4745,.88), moss=standard(0x65764b,.99), bamboo=standard(0x70864c,.85)
    const sandMat=standard(0xffffff,.99), stoneMat=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.96}), leafMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.87,side:THREE.DoubleSide})
    function mesh(p:THREE.Group,geo:THREE.BufferGeometry,mat:THREE.Material,x=0,y=0,z=0,name?:string){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;if(name)o.name='zen:'+name;p.add(o);return o}
    type Pose={x:number;y:number;z:number;sx?:number;sy?:number;sz?:number;ry?:number;rx?:number;rz?:number;color?:number}
    function instance(p:THREE.Group,geo:THREE.BufferGeometry,mat:THREE.Material,poses:Pose[],name:string){const o=new THREE.InstancedMesh(geo,mat,poses.length),q=new THREE.Object3D(); for(let i=0;i<poses.length;i++){const a=poses[i];q.position.set(a.x,a.y,a.z);q.rotation.set(a.rx??0,a.ry??0,a.rz??0);q.scale.set(a.sx??1,a.sy??1,a.sz??1);q.updateMatrix();o.setMatrixAt(i,q.matrix);if(a.color!==undefined)o.setColorAt(i,new THREE.Color(a.color))}o.castShadow=true;o.receiveShadow=true;o.name='zen:'+name;p.add(o);return o}
    const box=new THREE.BoxGeometry(1,1,1)
    function timber(p:THREE.Group,x:number,y:number,z:number,sx:number,sy:number,sz:number,mat=wood,name?:string){const o=mesh(p,box,mat,x,y,z,name);o.scale.set(sx,sy,sz);return o}
    // Original fine-grain, seeded sand pigment. True curved ridge geometry supplies relief.
    const ts=ctx.mobile?96:160,pix=new Uint8Array(ts*ts*4)
    for(let j=0;j<pix.length;j+=4){const v=between(-13,12),salt=rand()<.09?between(-16,8):0;pix[j]=231+v+salt;pix[j+1]=218+v+salt;pix[j+2]=192+v+salt;pix[j+3]=255}
    const sandTexture=new THREE.DataTexture(pix,ts,ts);sandTexture.colorSpace=THREE.SRGBColorSpace;sandTexture.wrapS=sandTexture.wrapT=THREE.RepeatWrapping;sandTexture.repeat.set(3,1.5);sandTexture.magFilter=THREE.LinearFilter;sandTexture.minFilter=THREE.LinearMipmapLinearFilter;sandTexture.generateMipmaps=true;sandTexture.needsUpdate=true;sandMat.map=sandTexture
    timber(scene,0,-.08,0,6,.25,3.22,endWood,'garden-base')
    timber(scene,0,.055,0,5.84,.14,3.06,sandMat,'sand-bed')
    // Cedar edge; no separate floating labels. Four neat mitred-look rails.
    for(const z of [-1.55,1.55])timber(scene,0,.11,z,5.99,.17,.13,cedar,'garden-border')
    for(const x of [-2.94,2.94])timber(scene,x,.11,0,.13,.17,3,cedar)
    // Sand ridges use triangular cross sections with rounded crest, as actual continuous indexed geometry.
    const pos:number[]=[],idx:number[]=[],rakeColor:number[]=[]
    function ridge(points:THREE.Vector2[],width=.032,amp=.028,shade=1){
      const start=pos.length/3
      for(let i=0;i<points.length;i++){
        const q=points[i],p=points[Math.max(0,i-1)],r=points[Math.min(points.length-1,i+1)],dx=r.x-p.x,dz=r.y-p.y,n=Math.hypot(dx,dz)||1
        const taper=Math.min(1,(i+1)/3,(points.length-i)/3)
        for(let j=0;j<3;j++){
          const off=(j-1)*width*.62;pos.push(q.x-dz/n*off,.127+(j===1?amp*taper:0),q.y+dx/n*off)
          const c=new THREE.Color(j===1?0xf0e4c8:0xcdbb97).multiplyScalar(shade);rakeColor.push(c.r,c.g,c.b)
        }
      }
      for(let i=0;i<points.length-1;i++)for(let j=0;j<2;j++){const a=start+i*3+j,b=a+1,c=a+3,d=c+1;idx.push(a,b,c,b,d,c)}
    }
    // Asymmetrical island of three stones, surrounded by coherent concentric contours.
    const sx=-1.32,sz=-.03
    const count=ctx.mobile?56:96
    for(let j=0;j<6;j++){
      const rx=.64+j*.115,rz=.43+j*.103,pts=[]
      for(let i=0;i<=count;i++){const a=i/count*Math.PI*2;pts.push(new THREE.Vector2(sx+rx*Math.cos(a)*(1+.07*Math.sin(a*3+.8)),sz+rz*Math.sin(a)*(1+.04*Math.cos(a*2))))}
      ridge(pts,.033,.031,1)
    }
    // Remaining parallel curves flow around the island; skip the island and the shelter footprint.
    for(let j=0;j<18;j++){
      const z=-1.33+j*.15;let pts:THREE.Vector2[]=[]
      for(let i=0;i<=(ctx.mobile?72:120);i++){
        const x=-2.77+i/(ctx.mobile?72:120)*5.54
        const zz=z+.09*Math.sin(x*1.3+z*1.8)+.06*Math.sin(x*2.2)
        const inIsland=((x-sx)/1.38)**2+((zz-sz)/1.13)**2<1
        const shelter=x>.43&&zz<-.38
        if(inIsland||shelter){if(pts.length>2)ridge(pts,.03,.026,.96+(j%2)*.04);pts=[];continue}
        pts.push(new THREE.Vector2(x,zz))
      }
      if(pts.length>2)ridge(pts,.03,.026,.96+(j%2)*.04)
    }
    const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));rg.setAttribute('color',new THREE.Float32BufferAttribute(rakeColor,3));rg.setIndex(idx);rg.computeVertexNormals()
    const relief=mesh(scene,rg,new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1,side:THREE.DoubleSide}),0,0,0,'raked-sand-relief')
    relief.castShadow=false
    // Unmatched stone shapes: seeded irregular closed rock surfaces with mineral coloration.
    function stoneGeo(seed:number){const g=new THREE.IcosahedronGeometry(1,ctx.mobile?1:2),p=g.attributes.position,colors:number[]=[]
      for(let j=0;j<p.count;j++){
        const v=new THREE.Vector3().fromBufferAttribute(p,j),noise=Math.sin(5*v.x+3*v.z+seed)*Math.sin(4*v.y-2*v.z+seed*.6)
        const f=1+.17*noise+.065*Math.cos(11*v.y+7*v.z+seed);v.multiplyScalar(f);v.y=Math.max(-.64,v.y);p.setXYZ(j,v.x,v.y,v.z)
        const c=new THREE.Color(noise>.12?0x929489:0x676e64).lerp(new THREE.Color(0xb0a998),.07+.14*Math.sin(v.y*6+v.x*3+seed)**2);colors.push(c.r,c.g,c.b)
      }
      g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g
    }
    const rockConfigs=[[-1.48,.48,-.17,.42,.66,.33,.25],[-.91,.26,.18,.40,.25,.32,-.6],[-1.86,.25,.33,.25,.29,.19,.4]]
    rockConfigs.forEach((a,i)=>{const o=mesh(scene,stoneGeo(between(0,8)),stoneMat,a[0],a[1],a[2],'stone-'+i);o.scale.set(a[3],a[4],a[5]);o.rotation.y=a[6];o.rotation.z=i===0?-.08:.05})
    const mossPos:Pose[]=[]
    for(let i=0;i<(ctx.mobile?32:56);i++){const a=rand()*Math.PI*2,r=between(.54,.92);mossPos.push({x:sx+Math.cos(a)*r,y:.13,z:sz+Math.sin(a)*r*.61,sx:between(.06,.17),sy:between(.025,.072),sz:between(.07,.15),ry:rand()*6.28,color:i%3?0x6b8450:0x87965d})}
    instance(scene,new THREE.IcosahedronGeometry(1,0),moss,mossPos,'moss-cushions')
    const pathway=[{x:-.05,y:.15,z:1.02,sx:.25,sy:.07,sz:.17,ry:.22},{x:.52,y:.15,z:.88,sx:.29,sy:.07,sz:.16,ry:-.1},{x:1.02,y:.15,z:.57,sx:.24,sy:.07,sz:.19,ry:.26}]
    instance(scene,stoneGeo(9),stoneMat,pathway,'stepping-stones')
    // Small timber shelter with exposed posts, rafters, raised plank deck and true swept roof.
    const house=new THREE.Group();house.name='zen:timber-shelter';house.position.set(1.50,0,-.69);scene.add(house)
    timber(house,0,.23,0,2.10,.14,1.42,wood,'raised-deck')
    const boards:Pose[]=[]
    for(let i=0;i<11;i++)boards.push({x:-.98+i*.195,y:.31,z:0,sx:.183,sy:.042,sz:1.35,color:i%3===0?0xc79a65:0xa67543})
    instance(house,box,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.83}),boards,'deck-boards')
    const posts:Pose[]=[]
    for(const x of [-.82,.82])for(const z of [-.47,.47])posts.push({x,y:.91,z,sx:.12,sy:1.19,sz:.125})
    instance(house,box,wood,posts,'timber-posts')
    for(const z of [-.53,.53])timber(house,0,1.48,z,1.98,.14,.13,wood,'crossbeam')
    for(const x of [-.87,.87])timber(house,x,1.43,0,.12,.13,1.2)
    timber(house,0,1.93,0,2.24,.13,.14,endWood,'roof-ridge')
    timber(house,0,.47,-.54,1.73,.14,.095,cedar,'rear-rail')
    timber(house,0,.36,-.16,1.45,.09,.34,wood,'bench')
    // Raked roof profiles: low concave slopes with slightly upturned eaves, not a flat triangle.
    const roofX=ctx.mobile?22:36,roofZ=ctx.mobile?14:24,rpos:number[]=[],ridx:number[]=[]
    const roofY=(z:number,x:number)=>1.94-.48*(Math.abs(z)/.91)+.085*(Math.abs(z)/.91)**4+.035*(Math.abs(x)/1.22)**6
    for(let j=0;j<=roofZ;j++)for(let i=0;i<=roofX;i++){const x=-1.22+2.44*i/roofX,z=-.91+1.82*j/roofZ;rpos.push(x,roofY(z,x),z)}
    for(let j=0;j<roofZ;j++)for(let i=0;i<roofX;i++){const a=j*(roofX+1)+i,b=a+1,c=a+roofX+1,d=c+1;ridx.push(a,c,b,b,c,d)}
    const roof=new THREE.BufferGeometry();roof.setAttribute('position',new THREE.Float32BufferAttribute(rpos,3));roof.setIndex(ridx);roof.computeVertexNormals()
    tile.side=THREE.DoubleSide;mesh(house,roof,tile,0,0,0,'curved-roof')
    const tiles:Pose[]=[]
    for(let j=0;j<(ctx.mobile?9:15);j++){const z=-.83+j*1.66/(ctx.mobile?8:14);tiles.push({x:0,y:roofY(z,0)+.012,z,sx:2.43,sy:.018,sz:.035})}
    instance(house,box,tile,tiles,'roof-course-ridges')
    const branch=new THREE.Group();branch.name='zen:bamboo-grove';branch.position.set(-2.50,.14,-.99);scene.add(branch)
    const culm=new THREE.CylinderGeometry(.06,.066,1,ctx.mobile?8:14),nodeGeo=new THREE.TorusGeometry(.065,.009,ctx.mobile?5:8,ctx.mobile?8:12),stalks:Pose[]=[],nodes:Pose[]=[],leaves:Pose[]=[]
    // Thin upright segmented bamboo and actual narrow folded leaf surfaces.
    const leafGeo=new THREE.BufferGeometry();leafGeo.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,-.047,.19,.025,0,.36,.014,.054,.18,.021,0,.18,.065],3));leafGeo.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);leafGeo.computeVertexNormals()
    for(let k=0;k<5;k++){
      const x=between(-.16,.23),z=between(-.12,.17),height=between(.98,1.75),lean=between(-.13,.13)
      const segments=5
      for(let j=0;j<segments;j++){const t=(j+.5)/segments;stalks.push({x:x+lean*t,y:height*t,z,sx:.78,sy:height/segments-.008,sz:.78,rz:-lean/height});nodes.push({x:x+lean*j/segments,y:height*j/segments,z,sx:.78,sy:.78,sz:.78,rx:Math.PI/2})}
      for(let j=0;j<5;j++){const t=.53+j*.10;const sign=j%2?1:-1;leaves.push({x:x+lean*t,y:height*t,z,sx:between(.67,1),sy:between(.78,1.18),ry:between(-1.6,1.6),rz:sign*between(.85,1.4),color:j%3?0x789750:0x597440})}
    }
    instance(branch,culm,bamboo,stalks,'segmented-bamboo')
    instance(branch,nodeGeo,bamboo,nodes,'bamboo-nodes')
    instance(branch,leafGeo,leafMat,leaves,'bamboo-leaves')
    // Fit all real geometry into the reserved artwork rectangle; animation has margin.
    const bounds=new THREE.Box3().setFromObject(scene,true),size=bounds.getSize(new THREE.Vector3()),centre=bounds.getCenter(new THREE.Vector3()),scale=.87*Math.min(w/size.x,h/size.y)
    group.scale.set(scale,scale,Math.min(scale,.46));group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2-centre.x*scale,(ctx.bounds.minY+ctx.bounds.maxY)/2-centre.y*scale,.60)
    const phase=rand()*Math.PI*2
    function update({time,motion}:AssetFrame){const t=motion&&Number.isFinite(time)?time:0;branch.rotation.z=.024*Math.sin(.76*t+phase);branch.rotation.x=.012*Math.sin(.53*t+phase+.8)}
    update({time:0,delta:0,motion:false});return{group,update}
  }
} satisfies ThemeAsset
export default theme
