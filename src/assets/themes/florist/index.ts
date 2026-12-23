import { frontC } from "../front-c.ts"
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

const TAU=Math.PI*2
const fract=(n:number)=>n-Math.floor(n)
const rnd=(n:number,seed:number)=>fract(Math.sin(n*127.1+seed*.016+9.17)*43758.5453123)

// Sculpted single petal with raised central vein, curled lip and softly rippled edges.
// U advances radially from the corolla center and V across the petal.
function petalGeometry(mobile:boolean, seed:number) {
  const N=mobile?10:18,M=mobile?6:10
  const p:number[]=[],col:number[]=[],idx:number[]=[]
  for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
    const u=i/N,v=2*j/M-1
    const width=(.14+.86*Math.pow(Math.sin(Math.PI*u),.72))*(.99+.04*Math.sin(u*TAU*2+seed*.01))
    const y=.075+.93*u,z=.17*Math.sin(Math.PI*u)-.11*u*u+.075*u*Math.pow(Math.abs(v),2)+.023*Math.sin(u*TAU*3+v*4)*u*Math.abs(v)
    p.push(v*.32*width,y,z)
    const vein=Math.exp(-Math.abs(v)*18)*.07
    const tint=.89+.12*u+vein+(rnd(i*37+j,seed)-.5)*.032
    col.push(tint,tint,tint)
  }
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;idx.push(a,a+1,b,a+1,b+1,b)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g
}
function leafGeometry(mobile:boolean){
  const p:number[]=[],idx:number[]=[],N=mobile?8:14,M=4
  for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){const u=i/N,v=j/M*2-1; p.push(v*.17*Math.pow(Math.sin(Math.PI*u),.9),u*.62,.12*Math.sin(Math.PI*u)*(1-Math.abs(v))+.03*v*v*u)}
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*(M+1)+j,b=a+M+1;idx.push(a,a+1,b,a+1,b+1,b)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return g
}
const florist={
  kind:'theme',id:'florist',title:'Florist',
  create(ctx){
    if(ctx.mode==="front")return frontC("florist",ctx)
    const group=new THREE.Group();group.name='theme:florist'
    const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
    if(!(w>0&&h>0&&[minX,maxX,minY,maxY,w,h].every(Number.isFinite)))return {group,update(){}}
    const rig=new THREE.Group();group.add(rig)
    const mobile=ctx.mobile,seg=mobile?18:34
    const mat=(color:number,roughness:number,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
    const wood=mat(0xa57c50,.78),edge=mat(0xe1c79f,.69),ceramic=new THREE.MeshPhysicalMaterial({color:0xe4d9bb,roughness:.37,clearcoat:.38,clearcoatRoughness:.28})
    const ceramicInner=mat(0x7f8674,.56),stemMat=mat(0x476c3c,.76),leafMat=new THREE.MeshStandardMaterial({color:0x537e48,side:THREE.DoubleSide,roughness:.7})
    const ribbonMat=mat(0xb86b66,.46),steel=mat(0xbabfbd,.25,.78),darkSteel=mat(0x556065,.42,.64),handle=mat(0x6c776b,.6)
    const mesh=(parent:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o
    }
    const box=(p:THREE.Object3D,x:number,y:number,z:number,W:number,H:number,D:number,r:number,m:THREE.Material)=>
      mesh(p,new RoundedBoxGeometry(W,H,D,mobile?1:2,r),m,x,y,z)
    // Solid timber florist counter with beveled natural cream trim.
    box(rig,0,.08,0,4.88,.16,1.66,.06,wood)
    box(rig,0,.18,0,4.66,.055,1.48,.02,edge)
    // Foot, belly, neck, lip and inner wall form a single closed ceramic vase.
    const vaseProfile=[[.001,0],[.34,0],[.43,.06],[.5,.18],[.56,.45],[.51,.76],[.36,.96],[.27,1.12],[.28,1.23],[.33,1.26],[.33,1.31],[.29,1.34],[.25,1.32],[.24,1.16],[.31,.97],[.43,.72],[.48,.43],[.36,.12],[.001,.12],[.001,0]]
    const vase=mesh(rig,new THREE.LatheGeometry(vaseProfile.map(([r,y])=>new THREE.Vector2(r,y)),mobile?28:52),ceramic,-.32,.21,0);vase.name='florist:hollow-ceramic-vase'
    const water=mesh(rig,new THREE.CircleGeometry(.238,seg),ceramicInner,-.32,1.39,0);water.rotation.x=-Math.PI/2
    const neckBand=mesh(rig,new THREE.TorusGeometry(.28,.033,6,seg*2),ribbonMat,-.32,1.34,.0);neckBand.rotation.x=Math.PI/2
    // Ribbon tied at the throat with folded fabric loops and dangling tails.
    for(const sign of [-1,1]){
      const pts=[new THREE.Vector3(-.32,1.34,.30),new THREE.Vector3(-.32+sign*.25,1.50,.34),new THREE.Vector3(-.32+sign*.42,1.32,.38),new THREE.Vector3(-.32,1.34,.30)]
      const loop=mesh(rig,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),mobile?12:24,.045,5,false),ribbonMat);loop.name='florist:ribbon-loop'
      const tail=box(rig,-.32+sign*.15,1.14,.32,.105,.37,.035,.012,ribbonMat);tail.rotation.z=sign*.48
    }
    mesh(rig,new THREE.SphereGeometry(.082,12,8),ribbonMat,-.32,1.34,.33).scale.z=.55
    // Each bouquet branch pivots gently from inside the neck. Layered instanced
    // petals have concave shapes; inner petals are tighter, smaller and offset.
    const pg=petalGeometry(mobile,ctx.seed),lg=leafGeometry(mobile)
    const branches:THREE.Group[]=[]
    const heads=[
      {x:-.70,y:1.28,z:.19,size:.48,color:0xe2a8a2,inner:0xb96a67,petals:9},
      {x:-.24,y:1.69,z:-.12,size:.51,color:0xf7dac0,inner:0xdca77f,petals:10},
      {x:.42,y:1.39,z:.16,size:.48,color:0xc97985,inner:0xa85064,petals:10},
      {x:.73,y:.95,z:-.09,size:.39,color:0xeab2b6,inner:0xb76b7e,petals:8},
      {x:-.91,y:.82,z:-.17,size:.36,color:0xf1e3b9,inner:0xd2ba81,petals:8},
    ]
    for(let k=0;k<heads.length;k++){
      const f=heads[k],br=new THREE.Group();br.name='florist:branch-'+k;br.position.set(-.32,1.39,0);rig.add(br);branches.push(br)
      const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,-.06,0),new THREE.Vector3(f.x*.34,f.y*.38,f.z*.38),new THREE.Vector3(f.x*.76,f.y*.78,f.z*.76),new THREE.Vector3(f.x,f.y,f.z)])
      const stem=mesh(br,new THREE.TubeGeometry(curve,mobile?13:24,.023,6,false),stemMat);stem.name='florist:stem'
      const leaves=new THREE.InstancedMesh(lg,leafMat,2);leaves.name='florist:veined-leaves';const dummy=new THREE.Object3D()
      for(let j=0;j<2;j++){const at=curve.getPoint(.32+j*.27);dummy.position.copy(at);dummy.rotation.set(.45*(j?1:-1),.22,(j===0?-1:1)*(1.0+.17*rnd(k,ctx.seed)));dummy.scale.setScalar(.66+.19*rnd(j+k*7,ctx.seed));dummy.updateMatrix();leaves.setMatrixAt(j,dummy.matrix)}br.add(leaves)
      const bloom=new THREE.Group();bloom.name='florist:blossom';bloom.position.set(f.x,f.y,f.z+.02);bloom.rotation.set(-.24,.22*f.x,-.10*f.x);bloom.scale.setScalar(f.size);br.add(bloom)
      for(let layer=0;layer<2;layer++){
        const count=layer?Math.max(5,f.petals-3):f.petals
        const m=new THREE.MeshStandardMaterial({color:layer?f.inner:f.color,roughness:.64,metalness:0,side:THREE.DoubleSide,vertexColors:true})
        const petals=new THREE.InstancedMesh(pg,m,count);petals.name='florist:petal-layer-'+layer
        for(let j=0;j<count;j++){
          dummy.position.set(0,0,layer?.12:0);dummy.rotation.set(0,0,TAU*j/count+layer*.26+rnd(j+k*23,ctx.seed)*.07)
          const s=(layer?.61:1)*(.93+.10*rnd(j+k*17+layer*57,ctx.seed));dummy.scale.set(s,s,s);dummy.updateMatrix();petals.setMatrixAt(j,dummy.matrix)
        }
        bloom.add(petals)
      }
      const center=mesh(bloom,new THREE.SphereGeometry(.13,mobile?10:18,mobile?7:12),mat(0xc59b52,.72),0,0,.18);center.name='florist:pollen-center'
      center.scale.z=.58
      const pollen=new THREE.InstancedMesh(new THREE.SphereGeometry(.027,7,5),mat(0xd6ba72,.75),mobile?9:15)
      for(let j=0;j<pollen.count;j++){const a=TAU*j/pollen.count;dummy.position.set(.105*Math.cos(a),.105*Math.sin(a),.205);dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);dummy.updateMatrix();pollen.setMatrixAt(j,dummy.matrix)}bloom.add(pollen)
    }
    // Florist shears resting open on the right-hand work mat. Both blades and
    // ring handles are true geometry, joined at a visible pivot.
    box(rig,1.37,.225,.04,1.17,.04,1.14,.035,mat(0xc3c4ad,.83))
    const shears=new THREE.Group();shears.name='florist:scissors';shears.position.set(1.38,.31,.05);shears.rotation.x=-Math.PI/2;shears.rotation.z=-.34;rig.add(shears)
    const bladeShape=new THREE.Shape();bladeShape.moveTo(0,-.18);bladeShape.lineTo(-.045,.09);bladeShape.quadraticCurveTo(-.045,.55,.035,.73);bladeShape.quadraticCurveTo(.09,.47,.085,.12);bladeShape.lineTo(.08,-.18);bladeShape.closePath()
    for(const sign of [-1,1]){
      const arm=new THREE.Group();arm.rotation.z=sign*.28;shears.add(arm)
      const g=new THREE.ExtrudeGeometry(bladeShape,{depth:.022,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.008,bevelThickness:.008,curveSegments:mobile?6:12})
      mesh(arm,g,steel,0,0,0)
      mesh(arm,new THREE.TorusGeometry(.15,.041,6,seg),handle,0,-.30,.008).scale.y=1.24
    }
    mesh(shears,new THREE.CylinderGeometry(.045,.045,.035,seg),darkSteel).rotation.x=Math.PI/2
    const phase=rnd(44,ctx.seed)*TAU
    function update({time,motion}:AssetFrame){
      const t=motion&&Number.isFinite(time)?time:0
      branches.forEach((br,i)=>{br.rotation.z=.024*Math.sin(t*.83+i*.82+phase);br.rotation.y=.022*Math.sin(t*.64+i*.67+phase)})
    }
    const s=.91*Math.min(w/5.14,h/4.03)
    group.scale.set(s,s,Math.min(s,.48));group.position.set((minX+maxX)/2,(minY+maxY)/2-1.91*s,.54)
    update({time:0,delta:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset
export default florist
