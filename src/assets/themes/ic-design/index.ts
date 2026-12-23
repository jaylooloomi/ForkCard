import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset } from '../../contract'

const TAU = 2 * Math.PI
const fract = (x:number) => x - Math.floor(x)

// Real procedural lithography artwork. The disk uses anisotropic layers of copper,
// navy silicon and oxide interference, with die streets and repeat micro-routing.
function waferTexture(seed:number, size:number) {
  const data = new Uint8Array(size*size*4)
  const rand=(n:number)=>fract(Math.sin(n*12.9898+seed*.078+7)*43758.5453)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=(x+.5)/size*2-1,v=(y+.5)/size*2-1
    const r=Math.hypot(u,v), a=Math.atan2(v,u)
    const dx=(u+1)*6.4,dy=(v+1)*6.4
    const i=Math.floor(dx),j=Math.floor(dy),fu=fract(dx),fv=fract(dy)
    const die=rand(93*i+367*j)
    // Repeatable lithography blocks, bus rails, contact island, and scribe lanes.
    const store=fu>.15&&fu<.52&&fv>.20&&fv<.79
    const cell=fu>.58&&fu<.87&&fv>.17&&fv<.84
    const buses=store&&(fract(fu*34)<.18||fract(fv*16)<.09)
    const contacts=cell&&(Math.hypot(fract(fu*13)-.5,fract(fv*13)-.5)<.24)
    const frame=Math.min(fu,fv,1-fu,1-fv)<.045
    const rails=Math.abs(fu-.55)<.018||Math.abs(fv-.89)<.015
    const ring = r>.96
    const hue=.5+.5*Math.cos(5.5*r+3*a+die*.15)
    const noise=(rand(y*size+x)-.5)*10
    let rr=30+44*hue+die*10,gg=77+die*52,bb=112+45*(1-hue)
    if(store){rr+=22;gg+=14;bb+=2}
    if(cell){rr+=15;gg+=30;bb-=15}
    if(buses||rails||contacts){rr=193+die*34;gg=140+die*27;bb=84+die*20}
    if(frame){rr=17;gg=35;bb=52}
    if(ring){rr=153+50*hue;gg=167+30*hue;bb=188+24*(1-hue)}
    const p=(x+y*size)*4
    data[p]=Math.max(0,Math.min(255,rr+noise))
    data[p+1]=Math.max(0,Math.min(255,gg+noise))
    data[p+2]=Math.max(0,Math.min(255,bb+noise))
    data[p+3]=255
  }
  const tex = new THREE.DataTexture(data,size,size,THREE.RGBAFormat)
  tex.colorSpace=THREE.SRGBColorSpace;tex.generateMipmaps=true
  tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter
  tex.anisotropy=2;tex.needsUpdate=true
  tex.name='original IC etch mask and reflected oxide'
  return tex
}

const icDesign = {
  kind:'theme',
  id:'ic-design',
  title:'IC design',
  create(ctx) {
 if(ctx.mode==='front')return createFront(ctx)
    const group=new THREE.Group(); group.name='theme:ic-design'
    const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
    if(!(w>0&&h>0&&Number.isFinite(w+h))) return {group,update(){}}
    const rig=new THREE.Group(); group.add(rig)
    const mobile=ctx.mobile, seg=mobile?24:48
    const mat=(color:number,metalness:number,roughness:number)=>new THREE.MeshStandardMaterial({color,metalness,roughness})
    const shell=mat(0xbdc8cc,.68,.31),dark=mat(0x162733,.26,.48),blue=mat(0x254852,.31,.38)
    const graphite=mat(0x202329,.18,.42),ceramic=mat(0xe9e7dc,.1,.38),rubber=mat(0x17282f,0,.83)
    const brass=mat(0xca9250,.82,.25),silver=mat(0xc6d4dd,.88,.19),copper=mat(0xdda55e,.8,.26)
    const silicon=new THREE.MeshPhysicalMaterial({color:0x6cacbb,metalness:.58,roughness:.23,iridescence:mobile?.18:.48,iridescenceIOR:1.45,clearcoat:.78,clearcoatRoughness:.14})
    const oxide=new THREE.MeshPhysicalMaterial({color:0xffffff,map:waferTexture(ctx.seed,mobile?256:512),metalness:.38,roughness:.32,clearcoat:.95,clearcoatRoughness:.14,iridescence:mobile?.12:.24})
    // API in Three r188; installed @types package still exposes the old deprecated tuple.
    Object.assign(silicon,{iridescenceThicknessMinimum:120,iridescenceThicknessMaximum:360})
    Object.assign(oxide,{iridescenceThicknessMinimum:125,iridescenceThicknessMaximum:300})
    const cyan=new THREE.MeshStandardMaterial({color:0x9af1dc,emissive:0x43cdb6,emissiveIntensity:.8,roughness:.34})
    const blueGlass=new THREE.MeshPhysicalMaterial({color:0x8fdef5,opacity:.27,transparent:true,depthWrite:false,roughness:.07,metalness:.03,clearcoat:.85})
    const add=(parent:THREE.Object3D,geo:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
      const ob=new THREE.Mesh(geo,m);ob.position.set(x,y,z);ob.castShadow=!m.transparent;ob.receiveShadow=true;parent.add(ob);return ob
    }
    const box=(parent:THREE.Object3D,ww:number,hh:number,dd:number,rad:number,m:THREE.Material,x=0,y=0,z=0)=>
      add(parent,new RoundedBoxGeometry(ww,hh,dd,mobile?1:2,rad),m,x,y,z)
    const cylinder=(parent:THREE.Object3D,r:number,r2:number,height:number,m:THREE.Material,x=0,y=0,z=0)=>
      add(parent,new THREE.CylinderGeometry(r,r2,height,seg),m,x,y,z)
    function disk(parent:THREE.Object3D,r:number,depth:number,m:THREE.Material,x=0,y=0,z=0){
      const ob=cylinder(parent,r,r,depth,m,x,y,z);ob.rotation.x=Math.PI/2;return ob
    }
    function instanced(parent:THREE.Object3D,geo:THREE.BufferGeometry,m:THREE.Material,poses:{x:number;y:number;z:number;sx?:number;sy?:number;sz?:number;rz?:number}[],name:string){
      const batch=new THREE.InstancedMesh(geo,m,poses.length);batch.name=name
      const d=new THREE.Object3D()
      for(let i=0;i<poses.length;i++){const p=poses[i];d.position.set(p.x,p.y,p.z);d.scale.set(p.sx??1,p.sy??1,p.sz??1);d.rotation.set(0,0,p.rz??0);d.updateMatrix();batch.setMatrixAt(i,d.matrix)}
      batch.castShadow=true;batch.receiveShadow=true;batch.instanceMatrix.needsUpdate=true;batch.computeBoundingBox();parent.add(batch);return batch
    }
    // Anodized mini fab inspection deck; the entire miniature has its own bounded stage.
    box(rig,4.92,.2,1.64,.07,dark,0,.1,-.15)
    box(rig,4.83,.065,1.55,.027,shell,0,.235,-.15)
    box(rig,4.58,.038,.075,.014,silver,0,.096,.67)
    box(rig,.30,.038,.075,.014,cyan,1.94,.112,.68)
    // Left: full circular wafer held at a slight angle by a keyed vacuum chuck.
    const chuck=new THREE.Group();chuck.position.set(-1.23,1.34,-.1);chuck.rotation.set(-.09,.12,-.08);rig.add(chuck)
    box(rig,.53,.78,.83,.055,dark,-1.23,.68,-.35)
    disk(chuck,1.08,.12,rubber,0,0,-.08)
    disk(chuck,1.025,.078,shell,0,0,.03)
    const wafer=new THREE.Group();wafer.position.z=.094;chuck.add(wafer)
    disk(wafer,.95,.046,silicon)
    add(wafer,new THREE.CircleGeometry(.946,seg*2),oxide,0,0,.027)
    // Metallic fiducials on real wafer rim to indicate angular location and rotation.
    const fiducials=[]
    for(let i=0;i<12;i++){const a=i*TAU/12;fiducials.push({x:.92*Math.cos(a),y:.92*Math.sin(a),z:.034,sx:i%3===0?1.1:.65,rz:a})}
    instanced(wafer,new THREE.BoxGeometry(.045,.013,.009),silver,fiducials,'wafer-alignment-fiducials')
    // Right: flip-chip package under a horizontal miniature metrology bridge.
    const chip=new THREE.Group();chip.position.set(.88,.98,.09);chip.rotation.set(.03,-.13,.06);rig.add(chip)
    box(rig,1.7,.32,1.24,.05,blue,.92,.45,.04)
    box(rig,1.47,.065,1.0,.027,shell,.92,.645,.04)
    box(chip,1.49,1.16,.20,.052,graphite,0,0,0)
    box(chip,1.18,.86,.036,.012,ceramic,0,0,.12)
    box(chip,.73,.56,.072,.02,silicon,0,0,.162)
    // Lead frame physically modeled as a repeated metal lead around the ceramic package.
    const pins=[]
    for(let i=0;i<8;i++){
      const a=(i-3.5)*.151
      pins.push({x:a,y:.649,z:.011,rz:0},{x:a,y:-.649,z:.011,rz:0})
    }
    for(let i=0;i<6;i++){
      const a=(i-2.5)*.159
      pins.push({x:.822,y:a,z:.011,rz:Math.PI/2},{x:-.822,y:a,z:.011,rz:Math.PI/2})
    }
    instanced(chip,new THREE.BoxGeometry(.075,.184,.062),brass,pins,'package-leads')
    const dies=[]
    for(let y=0;y<4;y++)for(let x=0;x<5;x++){
      dies.push({x:(x-2)*.128,y:(y-1.5)*.123,z:.203,sx:.88,sy:.85})
    }
    instanced(chip,new THREE.BoxGeometry(.111,.109,.012),oxide,dies,'micro-die-cells')
    // Gold traces with two elbows radiate out from the opened die to contact pads.
    const traces:{x:number;y:number;z:number;sx?:number;sy?:number;rz?:number}[]=[]
    const wire=(a:THREE.Vector2,b:THREE.Vector2)=>{
      const d=b.clone().sub(a);traces.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:.151,sx:d.length(),rz:Math.atan2(d.y,d.x)})
    }
    for(let i=0;i<4;i++)for(const sign of [-1,1]){
      const offset=(i-1.5)*.14
      wire(new THREE.Vector2(.37*sign,offset),new THREE.Vector2(.47*sign,offset))
      wire(new THREE.Vector2(.47*sign,offset),new THREE.Vector2(.55*sign,offset+.028*(i-1.5)))
      wire(new THREE.Vector2(offset,.29*sign),new THREE.Vector2(offset,.40*sign))
    }
    instanced(chip,new THREE.BoxGeometry(1,.019,.010),copper,traces,'gold-trace-leadout')
    // Metrology column, rail, and small objective head. Optical sled actually moves
    // across the sample and indicates progress; there is no text or branding.
    box(rig,.32,1.75,.73,.065,shell,2.01,1.15,-.38)
    box(rig,1.8,.26,.64,.07,ceramic,1.20,2.025,-.35)
    box(rig,1.5,.082,.055,.03,silver,1.17,1.905,.03)
    const scan=new THREE.Group();scan.position.set(1.04,1.77,.16);rig.add(scan);scan.name='inspection-sled'
    box(scan,.49,.31,.43,.045,blue)
    cylinder(scan,.189,.169,.20,shell,0,-.23,.027)
    cylinder(scan,.128,.128,.10,graphite,0,-.37,.027)
    cylinder(scan,.109,.109,.022,blueGlass,0,-.43,.027)
    box(scan,.116,.053,.026,.012,cyan,0,.03,.228)
    // Modestly emissive scan stripe within the die, held below the optics.
    const stripe=box(chip,.016,.52,.014,.003,cyan,0,0,.225);stripe.name='die-inspection-stripe'
    const margin=.04, scale=(1-margin)*Math.min(w/5.22,h/2.73)
    group.scale.set(scale,scale,Math.min(scale,.46))
    group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2-1.28*scale,.54)
    const phase=fract((ctx.seed>>>0)*.61803398875)*TAU
    function update({time,motion}:{time:number;motion:boolean}){
      const t=motion&&Number.isFinite(time)?time:0
      const v=Math.sin(t*.72+phase)
      scan.position.x=.91+.39*v
      stripe.position.x=.235*v
      wafer.rotation.z=.065*Math.sin(t*.35+phase)
      stripe.scale.y=.96+.04*Math.cos(t*2.2)
    }
    update({time:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset
export default icDesign
