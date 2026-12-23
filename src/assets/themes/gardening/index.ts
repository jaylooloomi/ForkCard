import { frontC } from "../front-c.ts"
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { AssetFrame, ThemeAsset } from '../../contract'

const TAU = 2 * Math.PI
const fract = (a: number) => a - Math.floor(a)
const rand = (i: number, seed: number) => fract(Math.sin(i*127.1 + seed*.017 + 12.17) * 43758.5453)
type P = readonly [number,number]
/** A raised central rib, taper and camber create real leaf volume, not a billboard. */
function leafGeometry(mobile: boolean) {
  const steps=mobile?7:11, widthSteps=4
  const pos:number[]=[], uv:number[]=[], ix:number[]=[]
  for(let j=0;j<=steps;j++){
    const t=j/steps, span=.002 + .5*Math.pow(Math.sin(Math.PI*t),1.15)*(1-.22*t)
    for(let k=0;k<=widthSteps;k++){
      const u=k/widthSteps*2-1
      pos.push(u*span,t,.105*(1-u*u)*Math.sin(Math.PI*t)-.14*t*t)
      uv.push(k/widthSteps,t)
      if(j<steps&&k<widthSteps){const i=j*(widthSteps+1)+k;ix.push(i,i+1,i+widthSteps+1,i+1,i+widthSteps+2,i+widthSteps+1)}
    }
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  g.setIndex(ix);g.computeVertexNormals();return g
}
function soilTexture(seed:number, n:number) {
  const a=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=x+y*n, r=rand(i,seed), low=rand(Math.floor(x/5)+n*Math.floor(y/5),seed+119)
    const light=.63*r+.37*low, fleck=r>.975&&low>.48
    a.set(fleck?[151,133,97,255]:[42+47*light,27+31*light,19+17*light,255],4*i)
  }
  const t=new THREE.DataTexture(a,n,n,THREE.RGBAFormat)
  t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true
  t.name='gardening:seeded-potting-mix';return t
}
const gn = {
  kind:'theme',id:'gardening',title:'Gardening',
  create(ctx) {
    if(ctx.mode==="front")return frontC("gardening",ctx)
    const group=new THREE.Group();group.name='theme:gardening'
    const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
    if(!(w>0&&h>0&&[minX,minY,maxX,maxY,w,h].every(Number.isFinite)))return {group,update(){}}
    const rig=new THREE.Group();rig.name='gardening:miniature-potting-bench';group.add(rig)
    const mobile=ctx.mobile, segments=mobile?14:28
    function material(c:number, roughness=.66, metalness=0){return new THREE.MeshStandardMaterial({color:c,roughness,metalness})}
    const oak=material(0x946748,.78), endgrain=material(0xd6ab79,.71), darkOak=material(0x72513b,.86)
    const terra=material(0xb96b48,.77), terraPale=material(0xcd835f,.81), rim=material(0x945333,.75)
    const soil=new THREE.MeshStandardMaterial({color:0xffffff,map:soilTexture(ctx.seed,mobile?64:128),roughness:.96})
    const sage=material(0x547568,.53,.21), brass=material(0xb1955d,.37,.72)
    const steel=material(0x9ca9a8,.31,.83), black=material(0x425149,.76)
    const stemMat=material(0x637b3c,.85), paleStem=material(0x7f9254,.76)
    const foliage=[0x6c9847,0x397950,0x8fad4c].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.63,side:THREE.DoubleSide}))
    const water=new THREE.MeshPhysicalMaterial({color:0x95cecb,roughness:.15,transparent:true,opacity:.64,metalness:.07,clearcoat:1})
    function mesh(p:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0,name=''){
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true
      if(name)o.name='gardening:'+name;p.add(o);return o
    }
    function box(p:THREE.Object3D,x:number,y:number,z:number,W:number,H:number,D:number,r:number,m:THREE.Material,name=''){
      return mesh(p,new RoundedBoxGeometry(W,H,D,mobile?1:2,r),m,x,y,z,name)
    }
    function cyl(p:THREE.Object3D,r1:number,r2:number,H:number,m:THREE.Material,x:number,y:number,z:number,name=''){
      return mesh(p,new THREE.CylinderGeometry(r1,r2,H,segments),m,x,y,z,name)
    }
    function lathe(p:THREE.Object3D,pts:P[],m:THREE.Material,x:number,y:number,z:number,name=''){
      return mesh(p,new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),segments),m,x,y,z,name)
    }
    function tube(p:THREE.Object3D,pts:number[][],r:number,m:THREE.Material,name=''){
      return mesh(p,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x,y,z])=>new THREE.Vector3(x,y,z))),mobile?10:19,r,mobile?5:7,false),m,0,0,0,name)
    }
    // Slatted gardener's workbench with visible warm hardwood front edge and joints.
    box(rig,0,.12,0,4.82,.24,1.57,.055,oak,'bench')
    const slats=new THREE.InstancedMesh(new RoundedBoxGeometry(4.68,.065,.218,1,.015),endgrain,6)
    const dummy=new THREE.Object3D()
    for(let i=0;i<6;i++){dummy.position.set(0,.27,-.65+i*.258);dummy.updateMatrix();slats.setMatrixAt(i,dummy.matrix)}
    slats.receiveShadow=true;rig.add(slats)
    box(rig,0,.09,.77,4.62,.13,.035,.015,darkOak)
    // Open, restrained greenhouse frame + a thin shelf, behind the living plants.
    for(const x of [-2.14,2.14])box(rig,x,1.25,-.68,.062,1.93,.065,.012,sage)
    box(rig,0,2.18,-.68,4.34,.074,.076,.012,sage,'greenhouse-crossbar')
    box(rig,0,.82,-.69,4.34,.056,.07,.012,sage)
    // Real hollow terracotta planters with rolled lip and inset growing substrate.
    const potProfile:P[]=[[.001,0],[.255,0],[.285,.04],[.345,.46],[.378,.47],[.386,.53],[.372,.58],[.323,.58],[.312,.54],[.31,.48],[.238,.076],[.001,.076],[.001,0]]
    const leafGeo=leafGeometry(mobile), plantRoots:THREE.Group[]=[], leafList:{o:THREE.Mesh,angle:number,tilt:number,phase:number}[]=[]
    function plant(x:number,z:number,s:number,i:number,height:number,palette:number){
      const pot=new THREE.Group();pot.position.set(x,.307,z);pot.scale.setScalar(s);rig.add(pot)
      lathe(pot,potProfile,i===0?terraPale:terra,0,0,0,'hollow-terracotta-planter')
      const band=mesh(pot,new THREE.TorusGeometry(.353,.018,mobile?5:8,segments*2),rim,0,.50,0,'planter-rolled-lip');band.rotation.x=Math.PI/2
      cyl(pot,.302,.302,.035,soil,0,.477,0,'seeded-soil')
      const root=new THREE.Group();root.name='gardening:living-seedling-'+i;root.position.y=.494;pot.add(root);plantRoots.push(root)
      const stem= tube(root,[[0,0,0],[.03,height*.34,0],[-.018,height*.69,.025],[.016,height,.015]],.024,i===1?paleStem:stemMat,'central-growing-stem')
      stem.castShadow=true
      const count=i===1?7:5
      for(let j=0;j<count;j++){
        const frac=.24+(j/(count-1))*.67, a=j*2.399+rand(i,ctx.seed)*TAU, length=(i===1?.43:.54)*(1-.25*frac)
        const leaf=new THREE.Mesh(leafGeo,foliage[(palette+j%2)%foliage.length]);leaf.name='gardening:seedling-leaf'
        leaf.position.set(.018*Math.sin(j),height*frac,.02);leaf.scale.set(length*.86,length,length*.9)
        leaf.rotation.set(.26+.22*frac,a,(j%2?1:-1)*(.88+.19*(1-frac)),'YXZ')
        leaf.castShadow=true;root.add(leaf)
        leafList.push({o:leaf,angle:a,tilt:leaf.rotation.z,phase:rand(101+i*13+j,ctx.seed)*TAU})
      }
      // A pair of just-unfurled, upright young leaves.
      for(let j=0;j<2;j++){
        const a=j*Math.PI+.49, o=new THREE.Mesh(leafGeo,foliage[(palette+1)%3]);o.name='gardening:new-leaf'
        o.position.set(.015,height*.97,.01);o.scale.set(.21,.32,.24);o.rotation.set(.08,a,j===0?.38:-.38,'YXZ');root.add(o)
        leafList.push({o,angle:a,tilt:o.rotation.z,phase:rand(150+i*4+j,ctx.seed)*TAU})
      }
    }
    plant(-1.53,.08,1.05,0,.83,0)
    plant(-.55,-.13,1.18,1,1.01,1)
    plant(.45,.37,.78,2,.62,2)
    // Ceramic seedling tray with tiny fresh green shoots, foreground.
    box(rig,-.54,.37,.64,1.07,.12,.44,.055,sage,'seedling-propagation-tray')
    for(let j=0;j<4;j++){
      cyl(rig,.105,.105,.026,soil,-.91+j*.246,.442,.63)
      const young=new THREE.Mesh(leafGeo,foliage[j%3])
      young.position.set(-.91+j*.246,.453,.63);young.scale.set(.14,.22,.15);young.rotation.set(.08,j*1.3,.31+(j%2)*.24,'YXZ');rig.add(young)
    }
    // Garden tool: a sculpted blade with pointed tip and subtle bowl curve.
    const trowel=new THREE.Group();trowel.name='gardening:trowel';trowel.position.set(1.53,.38,.60);trowel.rotation.set(-Math.PI/2,0,-.96);rig.add(trowel)
    const blade=new THREE.Shape();blade.moveTo(0,-.12);blade.bezierCurveTo(-.17,.04,-.23,.28,-.15,.40);blade.quadraticCurveTo(0,.62,.15,.40);blade.bezierCurveTo(.23,.28,.17,.04,0,-.12)
    const bladeGeo=new THREE.ExtrudeGeometry(blade,{depth:.024,steps:1,bevelEnabled:true,bevelThickness:.015,bevelSize:.013,bevelSegments:1,curveSegments:mobile?5:9})
    const bladeMesh=mesh(trowel,bladeGeo,steel,0,0,0,'steel-trowel-blade');bladeMesh.scale.set(.86,.85,1)
    cyl(trowel,.038,.03,.23,steel,0,-.19,.01)
    const handle=cyl(trowel,.082,.064,.35,endgrain,0,-.42,.01,'wooden-trowel-handle');handle.rotation.z=.025
    // Enamel watering can: classic round rolled body, loop handle, long tapered spout, perforated rose.
    const can=new THREE.Group();can.name='gardening:watering-can';can.position.set(1.5,.31,-.11);rig.add(can)
    lathe(can,[[.001,0],[.30,0],[.34,.055],[.36,.37],[.31,.46],[.27,.51],[.235,.51],[.23,.45],[.28,.38],[.27,.065],[.001,.065],[.001,0]],sage,0,0,0,'enamel-can-body')
    tube(can,[[.23,.42,0],[.50,.54,0],[.58,.40,0],[.50,.12,0],[.29,.10,0]],.055,sage,'loop-handle')
    tube(can,[[-.24,.15,0],[-.43,.23,0],[-.65,.49,0],[-.86,.66,0]],.055,sage,'water-spout')
    const nozzle=cyl(can,.115,.09,.065,brass,-.86,.66,0,'perforated-rose');nozzle.rotation.z=.91
    cyl(can,.16,.16,.027,black,0,.48,0)
    const dropGeo=new THREE.SphereGeometry(1,mobile?7:10,mobile?5:7)
    const droplets=new THREE.InstancedMesh(dropGeo,water,8);droplets.name='gardening:watering-drops';droplets.frustumCulled=false;rig.add(droplets)
    const phase=rand(99,ctx.seed)*TAU
    function update(frame:AssetFrame){
      const active=frame.motion&&Number.isFinite(frame.time), t=active?frame.time:0
      const p=fract(t/10+phase/TAU), pour=active?THREE.MathUtils.smoothstep(p,.25,.39)*(1-THREE.MathUtils.smoothstep(p,.61,.76)):0
      can.rotation.z=.25*pour
      plantRoots.forEach((o,i)=>{o.rotation.z=active?.029*Math.sin(t*.92+phase+i):0;o.rotation.x=active?.016*Math.sin(t*.74+i):0})
      leafList.forEach(({o,angle,tilt,phase})=>{
        o.rotation.y=angle+(active?.043*Math.sin(t*1.12+phase):0)
        o.rotation.z=tilt+(active?.035*Math.cos(t*1.03+phase):0)
      })
      droplets.visible=pour>.1
      for(let j=0;j<8;j++){
        const q=fract(t*1.12+j/8)
        // Stream spans the can rose to the foreground seedling soil, never above the greenhouse.
        dummy.position.set(.51-.08*q+.026*Math.sin(j*2.3),.87-.42*q,.02+.13*q)
        const sz=Math.max(.002,.025*pour*(.83+.17*Math.sin(j*1.7)))
        dummy.scale.set(sz,sz*(1+.9*q),sz);dummy.rotation.set(0,0,0);dummy.updateMatrix();droplets.setMatrixAt(j,dummy.matrix)
      }
      droplets.instanceMatrix.needsUpdate=true
    }
    // Safe-world fit leaves room both above and below the rigid greenhouse frame.
    const s=.88*Math.min(w/4.95,h/2.49)
    group.scale.set(s,s,Math.min(s,.44));group.position.set((minX+maxX)/2,(minY+maxY)/2-1.12*s,.54)
    update({time:0,delta:0,motion:false});return {group,update}
  },
} satisfies ThemeAsset
export default gn

