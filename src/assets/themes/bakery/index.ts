import { frontC } from "../front-c.ts"
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { AssetFrame, ThemeAsset } from '../../contract'

const TAU = Math.PI * 2
const fract = (n:number) => n - Math.floor(n)
const hash = (i:number, seed:number) => fract(Math.sin(i*127.1 + seed*.0157 + 43.1)*43758.5453123)
type Point = (u:number, a:number) => [number,number,number,number,number]

/** Closed pastry surface sampled along a longitudinal profile, with genuine baked vertex colours. */
function pastryGeometry(rows:number, columns:number, seed:number, point:Point) {
  const p:number[]=[], c:number[]=[], idx:number[]=[]
  const honey=new THREE.Color(0xdc9550), brown=new THREE.Color(0x80401d), crumb=new THREE.Color(0xf4cc85)
  for(let i=0;i<=rows;i++) for(let j=0;j<=columns;j++){
    const u=i/rows, a=TAU*j/columns
    const [x,y,z,toasted,exposed]=point(u,a)
    p.push(x,y,z)
    const n=hash(i*(columns+1)+(j===columns?0:j),seed)
    const shade=THREE.MathUtils.clamp(toasted+.065*(n-.5),0,1)
    const col=honey.clone().lerp(brown,shade).lerp(crumb,THREE.MathUtils.clamp(exposed,0,.9))
    c.push(col.r,col.g,col.b)
    if(i<rows&&j<columns){
      const a0=i*(columns+1)+j,b0=a0+columns+1
      idx.push(a0,b0,a0+1,b0,b0+1,a0+1)
    }
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3))
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3))
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere()
  return g
}

/** Cut channels follow diagonal scoring and physically recess the upper loaf crust. */
function loaf(mobile:boolean,seed:number){
  return pastryGeometry(mobile?44:70,mobile?20:30,seed,(u,a)=>{
    const longitudinal=2*u-1, r=Math.max(.012,Math.pow(Math.sin(Math.PI*u),.6))
    const upper=Math.max(0,Math.sin(a))
    let score=0
    for(const cut of [-.45,0,.45]){
      const d=longitudinal-cut-.16*Math.cos(a)
      score=Math.max(score,Math.exp(-Math.pow(d/.056,2))*Math.pow(upper,5))
    }
    const grain=.012*Math.cos(u*56+a*13)*Math.sin(u*31-a*7)
    const radial=r*(1-.17*score+grain)
    return [longitudinal*.68,.18+radial*.20*Math.sin(a),radial*.25*Math.cos(a),
      .24+.42*upper+.19*r*(1-upper),score*.88]
  })
}

/** Laminated crescents have curved tapered horns; each visible roll ridge changes the mesh. */
function croissant(mobile:boolean,seed:number){
  return pastryGeometry(mobile?42:68,mobile?18:28,seed,(u,a)=>{
    const t=THREE.MathUtils.lerp(-1.28,1.28,u)
    const shape=Math.pow(Math.max(.002,Math.sin(u*Math.PI)),.73)
    const seam=.53+.47*Math.cos(TAU*(u*9+.085*Math.sin(a*1.3)))
    const radial=.018+shape*(.137+.032*seam)
    const cx=.42*Math.sin(t),cz=.31*(1-Math.cos(t))
    const ox=-Math.sin(t),oz=Math.cos(t)
    const top=Math.max(0,Math.sin(a))
    const twist=.007*Math.sin(13*a+u*31)*shape
    return [cx+ox*(radial+twist)*Math.cos(a),.17+radial*.82*Math.sin(a),cz+oz*(radial+twist)*Math.cos(a),
      .18+.41*top+.23*(1-seam),.09*seam]
  })
}
function seededTimber(seed:number,size:number){
  const pixels=new Uint8Array(size*size*4)
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const u=x/size,v=y/size
    const warp=8*v+1.3*Math.sin(u*5+v*2)+.22*Math.cos(u*21+v*9)
    const ring=.53*Math.sin(warp*TAU)+.23*Math.sin(warp*TAU*4)
    const n=hash(y*size+x,seed), t=.5+ring*.22+(n-.5)*.1
    const k=(y*size+x)*4
    pixels[k]=142+77*t;pixels[k+1]=88+72*t;pixels[k+2]=45+48*t;pixels[k+3]=255
  }
  const tex=new THREE.DataTexture(pixels,size,size,THREE.RGBAFormat);tex.name='bakery:seeded-timber'
  tex.colorSpace=THREE.SRGBColorSpace;tex.minFilter=THREE.LinearMipmapLinearFilter
  tex.magFilter=THREE.LinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
}
const bakery={
  kind:'theme',id:'bakery',title:'Bakery',
  create(ctx){
    if(ctx.mode==="front")return frontC("bakery",ctx)
    const group=new THREE.Group();group.name='theme:bakery'
    const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
    if(!(w>0&&h>0&&[minX,maxX,minY,maxY].every(Number.isFinite)))return{group,update(){}}
    const rig=new THREE.Group();group.add(rig)
    const mobile=ctx.mobile, seg=mobile?14:26
    const mat=(color:number,roughness:number,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
    const wheat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.68})
    const wood=new THREE.MeshStandardMaterial({color:0xffffff,map:seededTimber(ctx.seed,mobile?64:128),roughness:.68})
    const maple=mat(0xe0bd84,.62), oven=mat(0x3e5351,.4,.32), steel=mat(0xa5aaa6,.32,.76)
    const brass=mat(0xb89a63,.36,.62), dark=mat(0x2b2420,.82)
    const dough=mat(0xe9d4aa,.8), flour=mat(0xf4e6d0,.95), cloth=mat(0xece0c7,.89)
    const glass=new THREE.MeshPhysicalMaterial({color:0xc6ded7,transparent:true,opacity:.27,roughness:.22,transmission:mobile?.05:.28,thickness:.035,ior:1.48})
    const enamel=new THREE.MeshPhysicalMaterial({color:0xe6d8c2,roughness:.38,clearcoat:.52})
    const bakeLight=new THREE.MeshStandardMaterial({color:0xf0a45d,emissive:0xaf4f17,emissiveIntensity:.35,roughness:.7})
    const mesh=(p:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o
    }
    const box=(p:THREE.Object3D,x:number,y:number,z:number,W:number,H:number,D:number,r:number,m:THREE.Material)=>
      mesh(p,new RoundedBoxGeometry(W,H,D,mobile?1:2,r),m,x,y,z)
    const cyl=(p:THREE.Object3D,r:number,r2:number,H:number,m:THREE.Material,x:number,y:number,z:number)=>
      mesh(p,new THREE.CylinderGeometry(r,r2,H,seg),m,x,y,z)
    const round=(p:THREE.Object3D,x:number,y:number,z:number,sx:number,sy:number,sz:number,m:THREE.Material)=>{
      const o=mesh(p,new THREE.SphereGeometry(1,seg,mobile?9:16),m,x,y,z);o.scale.set(sx,sy,sz);return o
    }
    box(rig,0,.10,0,4.72,.2,1.50,.04,wood)
    box(rig,0,.216,0,4.65,.06,1.48,.025,maple)
    // Genuine oven cavity, separated framing, two rails and soft nonflashing oven glow.
    const bakersOven=new THREE.Group();bakersOven.position.set(-1.36,.25,-.15);rig.add(bakersOven)
    box(bakersOven,0,.10,0,1.66,.20,1.10,.075,oven)
    box(bakersOven,-.74,.71,0,.18,1.10,1.10,.055,oven)
    box(bakersOven,.74,.71,0,.18,1.10,1.10,.055,oven)
    box(bakersOven,0,1.20,0,1.66,.24,1.10,.055,oven)
    box(bakersOven,0,.65,-.51,1.38,.98,.12,.025,dark)
    box(bakersOven,0,.94,-.43,1.25,.04,.11,.014,bakeLight)
    box(bakersOven,0,.48,-.02,1.23,.045,1.00,.009,steel)
    box(bakersOven,0,1.16,.56,1.45,.11,.025,.018,steel)
    for(const x of [-.43,.0,.43]){
      const o=cyl(bakersOven,.055,.055,.035,brass,x,1.17,.592);o.rotation.x=Math.PI/2
    }
    // Glass side plate keeps the open front and baked items visible.
    const window=box(bakersOven,-.65,.70,.56,.09,.82,.035,.009,glass);window.name='bakery:display-glass';window.castShadow=false
    box(bakersOven,0,.395,.56,1.39,.065,.045,.012,steel)
    // The tray eases forward, within a fixed safe footprint; genuine bread on top.
    const tray=new THREE.Group();tray.position.set(0,.52,-.04);tray.name='bakery:moving-oven-tray';bakersOven.add(tray)
    box(tray,0,0,0,1.23,.06,.81,.025,steel)
    box(tray,-.59,.061,0,.055,.09,.82,.014,steel)
    box(tray,.59,.061,0,.055,.09,.82,.014,steel)
    const loafGeo=loaf(mobile,ctx.seed), crescentGeo=croissant(mobile,ctx.seed+77)
    const loafOnTray=mesh(tray,loafGeo,wheat,0,.045,0);loafOnTray.name='bakery:scored-oven-loaf';loafOnTray.scale.set(.76,.95,.84)
    // Marble-look pastry stand, separate physical croissant and scored bread.
    const display=new THREE.Group();display.position.set(.20,.247,.19);rig.add(display)
    cyl(display,.29,.37,.10,enamel,0,.05,0)
    cyl(display,.09,.12,.24,brass,0,.20,0)
    const stand=new THREE.Group();stand.position.y=.35;stand.name='bakery:pastry-stand';display.add(stand)
    cyl(stand,.69,.58,.075,enamel,0,0,0)
    const pastry=mesh(stand,crescentGeo,wheat,-.17,.045,-.05);pastry.name='bakery:laminated-croissant';pastry.rotation.y=-.35
    const roll=mesh(stand,loafGeo,wheat,.25,.025,.20);roll.name='bakery:scored-pastry-roll';roll.scale.set(.40,.72,.7);roll.rotation.y=.9
    // A small wooden bench with linen and unfinished dough, against the oven/display.
    box(rig,1.59,.29,0,1.33,.09,1.11,.05,wood)
    const linen=box(rig,1.65,.355,-.26,1.02,.06,.54,.033,cloth)
    linen.rotation.y=.08
    const raw=round(rig,1.56,.42,-.10,.30,.135,.235,dough);raw.name='bakery:raw-dough'
    const raw2=round(rig,1.99,.40,-.28,.19,.105,.16,dough);raw2.rotation.y=.4
    const pin=new THREE.Group();pin.position.set(1.59,.48,.38);pin.rotation.y=-.13;pin.name='bakery:rolling-pin';rig.add(pin)
    const roller=cyl(pin,.107,.108,.75,maple,0,0,0);roller.rotation.z=Math.PI/2
    for(const sign of [-1,1]){
      const spindle=cyl(pin,.047,.051,.20,wood,sign*.45,0,0);spindle.rotation.z=Math.PI/2
      const handle=round(pin,sign*.55,0,0,.10,.052,.052,wood)
      handle.rotation.y=.12
    }
    // Discrete flour grains cast tiny procedural highlights and never cover lettering.
    const grains=new THREE.InstancedMesh(new THREE.SphereGeometry(1,5,4),flour,mobile?33:54)
    grains.name='bakery:flour-dusting'
    const dummy=new THREE.Object3D()
    for(let i=0;i<grains.count;i++){
      dummy.position.set(1.16+.94*hash(i*3,ctx.seed),.35,-.28+.45*hash(i*3+1,ctx.seed))
      const size=.006+.012*hash(i*3+2,ctx.seed);dummy.scale.set(size,.004,.72*size)
      dummy.rotation.set(0,TAU*hash(i,ctx.seed+1),0);dummy.updateMatrix();grains.setMatrixAt(i,dummy.matrix)
    }
    rig.add(grains)
    const phase=TAU*hash(71,ctx.seed)
    const update=(frame:AssetFrame)=>{
      const active=frame.motion&&Number.isFinite(frame.time)
      const sin=active?Math.sin(TAU*frame.time/10+phase):0
      tray.position.z=-.04+(active?.16*(.5+.5*sin):0)
      stand.rotation.y=active?.19*Math.sin(frame.time*.38+phase):0
      pin.rotation.x=active?.12*Math.sin(frame.time*.65+phase):0
      bakeLight.emissiveIntensity=.30+(active?.08*(.5+.5*sin):0)
    }
    // Physical world extent has a safety margin on all tested card layouts.
    const scale=.89*Math.min(w/4.85,h/1.65)
    group.scale.set(scale,scale,Math.min(scale,.46))
    group.position.set((minX+maxX)/2,(minY+maxY)/2-.80*scale,.54)
    update({time:0,delta:0,motion:false})
    return{group,update}
  }
} satisfies ThemeAsset
export default bakery
