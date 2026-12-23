import { frontC } from "../front-c.ts"
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

const TAU=Math.PI*2
const fract=(x:number)=>x-Math.floor(x)
const hash=(n:number,seed:number)=>fract(Math.sin(n*127.1+seed*.0136+19.17)*43758.5453123)
type Point=readonly [number,number]

// Closed cross-section with a rounded lip, genuine wall thickness and a recessed
// interior. The small oscillations are actual circumferential throwing ridges,
// not fake painted-on stripes. The full surface revolves on the wheel.
function vesselGeometry(mobile:boolean, seed:number) {
  const outer:Point[]=[
    [.07,.02],[.27,.02],[.30,.06],[.34,.14],[.42,.23],[.48,.37],
    [.50,.54],[.47,.70],[.39,.85],[.31,.96],[.276,1.05],[.280,1.13],
    [.303,1.18],[.309,1.215],[.290,1.235],[.262,1.222],
  ]
  const points:THREE.Vector2[]=[]
  for(let i=0;i<outer.length-1;i++){
    const [r,y]=outer[i],[R,Y]=outer[i+1]
    const subdivisions=Math.max(1,Math.ceil((Y-y)*27))
    for(let j=0;j<subdivisions;j++){
      const t=j/subdivisions,h=y+(Y-y)*t
      const ridge=.0045*Math.sin(h*TAU*23.6+seed*.002)+.0017*Math.sin(h*TAU*37)
      points.push(new THREE.Vector2(r+(R-r)*t+ridge,h))
    }
  }
  points.push(new THREE.Vector2(.262,1.222))
  // From the lip back down inside the vessel, leaving a sealed clay foot.
  for(const [r,y] of [[.250,1.188],[.234,1.115],[.238,1.045],[.277,.950],[.345,.84],[.429,.69],[.454,.52],[.431,.38],[.366,.24],[.286,.16],[.14,.12],[.015,.115],[.001,.115]] as Point[]) points.push(new THREE.Vector2(r,y))
  points.push(new THREE.Vector2(.001,.02))
  return new THREE.LatheGeometry(points,mobile?32:56)
}

// Original mottled stoneware glaze with kiln speckles and subtly pooled glaze
// between lathe ridges. Long seam-free U direction; color map in sRGB.
function glazeTexture(size:number,seed:number) {
  const a=new Uint8Array(size*size*4)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size
    const p=TAU*u
    const wave=.48*Math.sin(p*4+Math.sin(v*8+seed*.01))+.27*Math.cos(p*7-v*10)
    const cloud=.6*Math.sin(p*3+v*11+seed*.01)+.4*Math.sin(p*5-v*17)
    const fleck=hash(x+y*size,seed)
    const spot=fleck>.987?-39:fleck>.96?-14:0
    const band=Math.sin(v*TAU*16+.32*wave)
    const rim=Math.min(1,Math.pow(Math.abs(v-.54)*1.06,2.2))
    const i=(x+y*size)*4
    const noise=(fleck-.5)*5
    for(const [k,b,d] of [[0,69,50],[1,129,27],[2,125,14]] as const) a[i+k]=Math.max(0,Math.min(255,b+d*rim+8*cloud+3*band+spot+noise))
    a[i+3]=255
  }
  const t=new THREE.DataTexture(a,size,size,THREE.RGBAFormat);t.name='ceramics:original-mottled-glaze'
  t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.generateMipmaps=true
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true
  return t
}
function bowlGeometry(mobile:boolean) {
  // The foot, outer wall, round rim and entire inner wall are modeled in one mesh.
  const p:Point[]=[[.02,0],[.18,0],[.22,.03],[.25,.10],[.36,.19],[.43,.32],[.45,.38],
    [.447,.405],[.425,.414],[.401,.391],[.382,.31],[.32,.22],[.24,.15],[.16,.125],[.02,.12],[.001,.12],[.001,0]]
  return new THREE.LatheGeometry(p.map(([r,y])=>new THREE.Vector2(r,y)),mobile?24:42)
}

const ceramics={
  kind:'theme',id:'ceramics',title:'Ceramics',
  create(ctx){
    if(ctx.mode==="front")return frontC("ceramics",ctx)
    const group=new THREE.Group();group.name='theme:ceramics'
    const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
    if(!(w>0&&h>0&&[minX,maxX,minY,maxY,w,h].every(Number.isFinite)))return {group,update(){}}
    const rig=new THREE.Group();group.add(rig)
    const mobile=ctx.mobile, detail=mobile?1:2, seg=mobile?20:40
    const mat=(color:number,roughness:number,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
    const wood=mat(0x8b6142,.69),woodEdge=mat(0xc8a47a,.64)
    const clay=mat(0xb86b45,.91),clayWet=mat(0x9a6042,.58),porcelain=mat(0xf3e6ce,.37)
    const base=mat(0x485d58,.44,.24),rubber=mat(0x303b38,.92)
    const steel=mat(0xb5b6ad,.25,.78),steelDark=mat(0x788683,.48,.64)
    const brass=mat(0xbd985c,.37,.63),glaze= new THREE.MeshPhysicalMaterial({
      color:0xffffff,map:glazeTexture(mobile?128:256,ctx.seed),roughness:.24,clearcoat:.64,clearcoatRoughness:.17,
    })
    const transparentGlaze=new THREE.MeshPhysicalMaterial({color:0x70a99f,roughness:.12,ior:1.45,
      transmission:mobile?.2:.5,transparent:true,opacity:.72,thickness:.1,clearcoat:.9,clearcoatRoughness:.1})
    const mesh=(parent:THREE.Object3D,geometry:THREE.BufferGeometry,material:THREE.Material,x=0,y=0,z=0)=>{
      const o=new THREE.Mesh(geometry,material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o
    }
    const box=(p:THREE.Object3D,x:number,y:number,z:number,W:number,H:number,D:number,r:number,m:THREE.Material)=>
      mesh(p,new RoundedBoxGeometry(W,H,D,detail,r),m,x,y,z)
    const cylinder=(p:THREE.Object3D,r1:number,r2:number,H:number,m:THREE.Material,x:number,y:number,z:number)=>
      mesh(p,new THREE.CylinderGeometry(r1,r2,H,seg),m,x,y,z)
    const torus=(p:THREE.Object3D,r:number,t:number,m:THREE.Material,x:number,y:number,z:number)=>{
      const o=mesh(p,new THREE.TorusGeometry(r,t,mobile?5:8,seg*2),m,x,y,z);o.rotation.x=Math.PI/2;return o
    }
    // Low tactile timber workbench on a subtle beveled plinth.
    box(rig,0,.09,0,4.82,.18,1.57,.055,wood)
    box(rig,0,.20,0,4.66,.066,1.44,.02,woodEdge)
    const wheel=new THREE.Group();wheel.position.set(-1.0,.24,0);rig.add(wheel)
    box(wheel,0,.18,0,1.67,.36,1.36,.09,base)
    for(const x of [-.64,.64])for(const z of [-.48,.48])cylinder(wheel,.10,.11,.10,rubber,x,-.025,z)
    // Fixed splash pan and metal bearing. Spinning head is separate articulate group.
    cylinder(wheel,.77,.71,.10,porcelain,0,.39,0)
    torus(wheel,.72,.043,porcelain,0,.445,0)
    cylinder(wheel,.26,.26,.16,steelDark,0,.48,0)
    const spin=new THREE.Group();spin.name='ceramics:rotating-wheel';spin.position.y=.55;wheel.add(spin)
    cylinder(spin,.63,.61,.12,steel,0,0,0)
    for(const r of [.43,.51,.57])torus(spin,r,.008,steelDark,0,.061,0)
    // Discrete locator marks make the rotating metal platter visually legible.
    for(let i=0;i<8;i++){
      const a=i*TAU/8
      const tick=box(spin,.599*Math.cos(a),.062,.599*Math.sin(a),.072,.009,.016,.003,brass)
      tick.rotation.y=-a
    }
    cylinder(spin,.39,.39,.045,clayWet,0,.087,0)
    const vessel=mesh(spin,vesselGeometry(mobile,ctx.seed),glaze,0,.109,0);vessel.name='ceramics:hollow-thrown-vessel'
    // Thrown foot ring is raw terracotta, complementing the celadon glaze.
    torus(spin,.255,.024,clay,0,.14,0)
    box(wheel,.57,.21,.696,.22,.11,.025,.012,steelDark)
    const dial=cylinder(wheel,.042,.042,.035,brass,.57,.211,.72);dial.rotation.x=Math.PI/2
    // A short loop trimming tool enters at the edge of the wheel and follows
    // the clay wall (rather than merely floating over the vignette).
    const tool=new THREE.Group();tool.name='ceramics:trimming-tool';tool.position.set(-.23,1.22,.15);rig.add(tool)
    const handle=cylinder(tool,.044,.054,.51,woodEdge,.24,0,0);handle.rotation.z=-Math.PI/2
    const ferrule=cylinder(tool,.037,.037,.12,brass,-.058,0,0);ferrule.rotation.z=-Math.PI/2
    const curve=new THREE.CatmullRomCurve3([
      new THREE.Vector3(-.11,0,0),new THREE.Vector3(-.18,.08,0),new THREE.Vector3(-.31,.075,0),
      new THREE.Vector3(-.36,0,0),new THREE.Vector3(-.30,-.07,0),new THREE.Vector3(-.18,-.075,0),
      new THREE.Vector3(-.11,0,0)],false)
    mesh(tool,new THREE.TubeGeometry(curve,mobile?18:28,.013,mobile?5:8,false),steel)
    // A second, already fired bowl with a visible hollow and glazed lip.
    const bowl=mesh(rig,bowlGeometry(mobile),porcelain,1.34,.245,.27)
    bowl.name='ceramics:finished-bowl';torus(rig,.435,.017,brass,1.34,.645,.27)
    // Glaze dish on the right rear: shallow thick glass walls + wet glaze pool.
    const dish=mesh(rig,bowlGeometry(mobile),transparentGlaze,1.70,.245,-.49)
    dish.name='ceramics:translucent-glaze-dish';dish.scale.set(.82,.47,.82)
    const pool=cylinder(rig,.279,.279,.018,glaze,1.70,.344,-.49);pool.name='ceramics:liquid-glaze'
    // Wedged clay block, scoring lines, rib and a wire-cut tool on the bench.
    box(rig,.33,.36,-.43,.51,.25,.52,.105,clay)
    for(let i=0;i<3;i++)box(rig,.33,.489,-.56+i*.13,.38,.008,.012,.003,clayWet)
    const rib=box(rig,.66,.272,.53,.43,.045,.18,.022,woodEdge);rib.rotation.y=-.25
    for(const x of [.99,1.89]){
      const grip=cylinder(rig,.055,.055,.21,woodEdge,x,.30,.65);grip.rotation.z=Math.PI/2
    }
    mesh(rig,new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.095,.30,.65),new THREE.Vector3(1.28,.275,.68),
      new THREE.Vector3(1.56,.27,.66),new THREE.Vector3(1.785,.30,.65)
    ]),mobile?10:18,.009,5,false),steel)
    const phase=hash(11,ctx.seed)*TAU
    function update({time,motion}:AssetFrame){
      const t=motion&&Number.isFinite(time)?time:0
      spin.rotation.y=phase+t*TAU*.37
      const shaping=motion&&Number.isFinite(time)?Math.sin(.88*t+phase):0
      vessel.scale.set(1+.009*shaping,1-.005*shaping,1+.009*shaping)
      tool.position.x=-.23+.06*shaping
      tool.position.y=1.22+.105*shaping
      tool.rotation.z=.035*shaping
    }
    // Stable conservative envelope covering both sides of the card, including
    // mobile portrait and the full platter/tool animation. z stays shallow.
    const s=.92*Math.min(w/5.15,h/2.30)
    group.scale.set(s,s,Math.min(s,.48))
    group.position.set((minX+maxX)/2,(minY+maxY)/2-1.09*s,.54)
    update({time:0,delta:0,motion:false})
    return {group,update}
  },
} satisfies ThemeAsset
export default ceramics
