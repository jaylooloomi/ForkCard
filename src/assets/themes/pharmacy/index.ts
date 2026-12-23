import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

/** Original miniature pharmacy dispensing and packaging station, no product or medical information. */
const pharmacy = {
  kind:'theme', id:'pharmacy', title:'Pharmacy',
  create(ctx) {
    if(ctx.mode==='front')return createFront(ctx)
    const group = new THREE.Group();group.name='theme:pharmacy'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const w=maxX-minX,h=maxY-minY
    if(!(w>0&&h>0&&Number.isFinite(w+h)))return {group,update(){}}
    const rig=new THREE.Group();group.add(rig)
    const seg=ctx.mobile?12:24,rad=ctx.mobile?1:2
    const basic=(color:number,roughness:number,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
    const porcelain=new THREE.MeshPhysicalMaterial({color:0xf3f2e7,roughness:.36,clearcoat:.45})
    const mint=basic(0x568e80,.52,.08),deep=basic(0x274c49,.65)
    const steel=basic(0xbdc5c0,.31,.7),foil=basic(0xd8d9d2,.35,.68)
    const ivory=basic(0xefe9d9,.88),paper=basic(0xf9f3e8,.92),copper=basic(0xc49c62,.29,.72)
    const ink=basic(0x668176,.84),shadow=basic(0x394943,.53)
    const labelColor=basic(0xe4d5ba,.8),amberCap=basic(0xe9e4d7,.64)
    const amber=new THREE.MeshPhysicalMaterial({color:0xa54f15,roughness:.23,metalness:0,ior:1.5,clearcoat:.72,clearcoatRoughness:.1,transparent:true,opacity:.91,depthWrite:true})
    const goldenGlass=new THREE.MeshPhysicalMaterial({color:0xcb7833,roughness:.22,metalness:0,ior:1.5,clearcoat:.68,transparent:true,opacity:.93,depthWrite:true})
    const clear=new THREE.MeshPhysicalMaterial({color:0xdcebea,roughness:.18,transparent:true,opacity:.48,clearcoat:.65,depthWrite:false})
    const pillWhite=basic(0xe9e4d6,.53),pillGreen=basic(0x7eaaa1,.53)
    const lamp=new THREE.MeshStandardMaterial({color:0xc1ead6,emissive:0x79cda3,emissiveIntensity:.35,roughness:.45})
    const mesh=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=!m.transparent;o.receiveShadow=true;p.add(o);return o
    }
    const box=(p:THREE.Group,x:number,y:number,z:number,a:number,b:number,c:number,r:number,m:THREE.Material)=>mesh(p,new RoundedBoxGeometry(a,b,c,rad,r),m,x,y,z)
    const cyl=(p:THREE.Group,x:number,y:number,z:number,r:number,height:number,m:THREE.Material,r2=r)=>mesh(p,new THREE.CylinderGeometry(r,r2,height,seg),m,x,y,z)
    const groupAt=(p:THREE.Group,x:number,y:number,z:number)=>{const q=new THREE.Group();q.position.set(x,y,z);p.add(q);return q}
    // Porcelain worktop, spruce-toned trim and rear instrument shelf.
    box(rig,0,.12,0,5.08,.24,1.49,.09,mint)
    box(rig,0,.25,.01,5.14,.075,1.52,.035,porcelain)
    box(rig,0,.16,.77,4.72,.042,.027,.013,copper)
    box(rig,-1.48,.43,-.30,1.93,.27,.65,.064,deep)
    box(rig,-1.48,.585,-.30,1.93,.055,.65,.026,porcelain)
    // Three different apothecary bottle proportions, lathed real shoulders and threaded-cap silhouettes.
    const bottle=(x:number,r:number,height:number,glass:THREE.Material)=>{
      const q=groupAt(rig,x,.615,-.26)
      const profile=[new THREE.Vector2(.02,0),new THREE.Vector2(r*.88,.015),new THREE.Vector2(r,.05),
        new THREE.Vector2(r,height*.67),new THREE.Vector2(r*.96,height*.76),
        new THREE.Vector2(r*.61,height*.85),new THREE.Vector2(r*.58,height),new THREE.Vector2(0,height)]
      mesh(q,new THREE.LatheGeometry(profile,seg),glass)
      cyl(q,0,height+.045,0,r*.69,.13,amberCap)
      // Machined ribbing, actual radial narrow strips, batched in one draw.
      const rib=new THREE.InstancedMesh(new THREE.BoxGeometry(.035,.105,.026),steel,seg)
      const t=new THREE.Object3D()
      for(let k=0;k<seg;k++){const a=k*2*Math.PI/seg;t.position.set(Math.sin(a)*r*.68,height+.05,Math.cos(a)*r*.68);t.rotation.y=a;t.updateMatrix();rib.setMatrixAt(k,t.matrix)}
      q.add(rib)
      // Curved clean generic label strip with nonlinguistic embossed geometric band.
      const sticker=new THREE.CylinderGeometry(r*1.005,r*1.005,height*.32,seg,1,true,-.8,1.6)
      mesh(q,sticker,labelColor,0,height*.45,0)
      box(q,0,height*.47,r+.010,r*.90,.036,.012,.006,mint)
      box(q,0,height*.39,r+.010,r*.57,.026,.012,.004,ink)
    }
    bottle(-2.02,.23,.85,amber);bottle(-1.43,.26,1.29,goldenGlass);bottle(-.79,.205,1.04,amber)
    // Center: presentation-quality blister pack on a small packaging rack.
    const rack=groupAt(rig,.04,.31,.03)
    box(rack,0,.08,-.06,1.30,.16,.97,.06,deep)
    box(rack,0,.24,-.35,1.12,.32,.20,.06,steel)
    const pack=groupAt(rack,0,.79,.09);pack.name='pharmacy:blister-pack'
    pack.rotation.x=-.16;pack.rotation.z=.09
    box(pack,0,0,0,1.04,1.11,.07,.07,foil)
    box(pack,0,.49,.045,.73,.07,.017,.018,ivory)
    const domeGeo=new THREE.SphereGeometry(.12,seg,ctx.mobile?7:11,0,Math.PI*2,0,Math.PI/2)
    const dome=new THREE.InstancedMesh(domeGeo,clear,6)
    const cap=new THREE.InstancedMesh(new THREE.CapsuleGeometry(.078,.115,ctx.mobile?3:5,seg),pillWhite,6)
    const t=new THREE.Object3D(); let n=0
    for(let j=0;j<3;j++)for(let i=0;i<2;i++){
      t.position.set(-.225+.45*i,.27-.29*j,.043);t.rotation.set(Math.PI/2,0,0);t.scale.set(1.3,1,1.07);t.updateMatrix();dome.setMatrixAt(n,t.matrix)
      t.position.z=.073;t.rotation.set(0,0,Math.PI/2);t.scale.set(1,1,.65);t.updateMatrix();cap.setMatrixAt(n,t.matrix)
      cap.setColorAt(n,new THREE.Color(j%2?0x91b7a6:0xf2e4cd));n++
    }
    pack.add(cap,dome)
    // Right: a compact mechanical pharmacy scale with brushed metal weighing pan,
    // small illuminated status indicator and shallow packaging drawer.
    const scale=groupAt(rig,1.72,.30,.13)
    box(scale,0,.15,0,1.51,.30,1.01,.065,porcelain)
    box(scale,0,.17,.504,1.22,.19,.035,.028,deep)
    box(scale,-.13,.17,.528,.69,.1,.015,.012,shadow)
    const level=box(scale,-.18,.17,.541,.27,.023,.012,.005,lamp);level.name='pharmacy:status'
    box(scale,.41,.17,.53,.1,.073,.025,.024,mint)
    const pan=groupAt(scale,0,.32,0)
    cyl(pan,0,.025,0,.38,.05,steel)
    mesh(pan,new THREE.TorusGeometry(.342,.022,ctx.mobile?5:8,seg),steel,0,.055,0).rotation.x=Math.PI/2
    const tray=groupAt(scale,0,.65,.05);tray.name='pharmacy:sample'
    box(tray,0,0,0,.52,.08,.40,.045,ivory)
    for(let i=0;i<3;i++){
      const p=mesh(tray,new THREE.CapsuleGeometry(.055,.14,ctx.mobile?3:5,seg),i===1?pillGreen:pillWhite,-.155+i*.155,.068,.02)
      p.rotation.z=Math.PI/2+.21*(i-1)
    }
    // A blank folded paper packet sits behind the scale, avoiding real drug markings.
    const packet=groupAt(rig,2.08,.32,-.41);packet.rotation.z=-.09
    box(packet,0,.60,0,.51,1.16,.15,.045,paper)
    box(packet,0,1.04,.09,.47,.11,.022,.012,ivory)
    box(packet,0,.72,.081,.30,.056,.011,.01,mint)
    box(packet,0,.58,.081,.22,.026,.011,.006,ink)

    // Exact safe-area fit, generous motion slack for vertical and wide cards.
    const s=Math.min(w/5.72,h/2.35)
    group.scale.set(s,s,Math.min(s,.52))
    group.position.set((minX+maxX)/2,(minY+maxY)/2-.99*s,.55)
    const phase=(ctx.seed>>>0)%1009/1009*2*Math.PI
    const update=({time,motion}:AssetFrame)=>{
      const t=motion&&Number.isFinite(time)?time:0
      // Quiet, repeatable cycle: pack tilts as if about to be sealed, tray
      // settles onto the scale and normalised status changes with the tray.
      const wave=(1+Math.sin(t*1.4+phase))/2
      pack.rotation.z=.09+.075*wave
      pack.position.y=.79+.045*wave
      tray.position.y=.39+.18*wave
      level.scale.x=.72+.28*wave
      lamp.emissiveIntensity=.24+.3*(1-wave)
    }
    update({time:0,delta:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset
export default pharmacy
