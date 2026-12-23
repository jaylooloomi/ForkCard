import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset } from '../../contract'

const TAU = Math.PI * 2
const fract = (x:number) => x - Math.floor(x)

// Fine, directional machining striations. The texel field stays seeded and low resolution.
function millingTexture(seed:number, size:number) {
  const bytes = new Uint8Array(size * size * 4)
  const s = seed >>> 0
  const rand = (n:number) => fract(Math.sin(n * 12.9898 + s * .0127) * 43758.5453123)
  for (let y=0;y<size;y++){
    const pass = 3 * Math.sin(y*TAU/6.4) + 5 * (rand(y*1621+53)-.5)
    for(let x=0;x<size;x++){
      const lum = Math.max(0,Math.min(255,205+pass+2.8*Math.cos(x*.045+y*.11)+(rand(y*size+x)-.5)*6))
      const p=(y*size+x)*4
      bytes[p]=Math.round(lum*.97); bytes[p+1]=Math.round(lum); bytes[p+2]=Math.round(lum*1.025); bytes[p+3]=255
    }
  }
  const t = new THREE.DataTexture(bytes,size,size,THREE.RGBAFormat)
  t.colorSpace = THREE.SRGBColorSpace
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter
  t.anisotropy = 2; t.needsUpdate = true; t.name = 'seeded brushed milling surface'
  return t
}

const mechanicalCad = {
  id:'mechanical-cad',
  kind:'theme',
  title:'Mechanical CAD',
  create(ctx){
 if(ctx.mode==='front')return createFront(ctx)
    const group = new THREE.Group(); group.name='theme:mechanical-cad'
    const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
    if(!(w>0&&h>0&&Number.isFinite(w+h)))return {group,update(){}}
    const rig=new THREE.Group(); group.add(rig)
    const mobile=ctx.mobile, seg=mobile?16:28
    const mat=(color:number,metalness:number,roughness:number)=>new THREE.MeshStandardMaterial({color,metalness,roughness})
    const desk=mat(0x192b38,.22,.57), rim=mat(0x71919b,.62,.34)
    const blueprint=mat(0x264f65,.10,.66), steel=mat(0xa2b2ba,.78,.31), iron=mat(0x30424b,.76,.34)
    const brass=mat(0xd6a357,.78,.25), teal=mat(0x608b92,.50,.33), rubber=mat(0x202e32,.05,.71)
    const alloy=new THREE.MeshStandardMaterial({color:0xeef3f3,map:millingTexture(ctx.seed,mobile?128:256),metalness:.76,roughness:.27})
    const ink=new THREE.LineBasicMaterial({color:0x8ac2c9,opacity:.74,transparent:true})
    const thinInk=new THREE.LineBasicMaterial({color:0x77acb2,opacity:.34,transparent:true})
    const lamp=new THREE.MeshStandardMaterial({color:0xffd98b,emissive:0x90651d,emissiveIntensity:.39,roughness:.39})
    const mesh=(p:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
      const ob=new THREE.Mesh(g,m);ob.position.set(x,y,z);ob.castShadow=true;ob.receiveShadow=true;p.add(ob);return ob
    }
    const box=(p:THREE.Object3D,ww:number,hh:number,dd:number,r:number,m:THREE.Material,x=0,y=0,z=0)=>
      mesh(p,new RoundedBoxGeometry(ww,hh,dd,mobile?1:2,r),m,x,y,z)
    const rod=(p:THREE.Object3D,r:number,len:number,m:THREE.Material,x=0,y=0,z=0,n=seg)=>{
      const ob=mesh(p,new THREE.CylinderGeometry(r,r,len,n),m,x,y,z);ob.rotation.x=Math.PI/2;return ob
    }
    const lines=(p:THREE.Object3D,positions:number[],m:THREE.LineBasicMaterial,name:string)=>{
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
      const l=new THREE.LineSegments(g,m);l.name=name;p.add(l);return l
    }
    // Dark tooling tray and a technical drawing board with real segmented grid and projection contours.
    box(rig,4.88,2.50,.18,.08,desk,0,0,-.23)
    box(rig,4.73,2.34,.053,.036,blueprint,0,0,-.11)
    box(rig,4.58,.048,.065,.015,rim,0,-1.136,-.066)
    const grid:number[]=[], detail:number[]=[]
    for(let x=-2.24;x<=2.24;x+=.20)grid.push(x,-1.08,-.076,x,1.08,-.076)
    for(let y=-1.08;y<=1.08;y+=.20)grid.push(-2.24,y,-.076,2.24,y,-.076)
    lines(rig,grid,thinInk,'engineering-blueprint-grid')
    const line=(a:number,b:number,c:number,d:number)=>detail.push(a,b,-.073,c,d,-.073)
    const circle=(cx:number,cy:number,r:number)=>{for(let i=0;i<seg*2;i++){const a=i*TAU/(seg*2),b=(i+1)*TAU/(seg*2);line(cx+r*Math.cos(a),cy+r*Math.sin(a),cx+r*Math.cos(b),cy+r*Math.sin(b))}}
    // A second orthographic projection, centerlines, reference dimension arrows, and little revision block.
    const polygon=[[-2.08,.89],[-.75,.89],[-.75,.55],[-1.51,.55],[-1.51,.05],[-2.08,.05]]
    for(let i=0;i<polygon.length;i++){const a=polygon[i],b=polygon[(i+1)%polygon.length];line(a[0],a[1],b[0],b[1])}
    circle(-1.80,.71,.10);circle(-1.80,.28,.10);circle(-1.05,.71,.10)
    line(-2.16,.97,-.67,.97);line(-2.16,.89,-2.16,1.03);line(-.67,.89,-.67,1.03)
    line(-2.16,.97,-2.09,1.02);line(-2.16,.97,-2.09,.92);line(-.67,.97,-.74,1.02);line(-.67,.97,-.74,.92)
    line(-2.16,.71,-.67,.71);line(-1.8,.96,-1.8,.01)
    for(const y of [-.74,-.91])line(1.14,y,2.12,y)
    for(const x of [1.14,1.81,2.12])line(x,-.91,x,-.74)
    for(let i=0;i<7;i++)line(1.20+i*.075,-.84,1.20+i*.075,-.78)
    lines(rig,detail,ink,'orthographic-drawing-and-dimension-lines')

    // A physical machined angle bracket. Holes are actual subtractive contours,
    // not black decals; beveled lips catch highlights as the model turns.
    const assembly=new THREE.Group(); assembly.name='cad-assembly'; assembly.position.set(-.24,-.16,.20); rig.add(assembly)
    const shape=new THREE.Shape()
    const outline=[[-1.05,-.72],[.97,-.72],[.97,-.08],[-.23,-.08],[-.23,.82],[-1.05,.82]]
    shape.moveTo(...outline[0] as [number,number]);for(const p of outline.slice(1))shape.lineTo(p[0],p[1]);shape.closePath()
    const holes:[number,number][]=[[-.65,.42],[-.65,-.40],[.57,-.40]]
    for(const [x,y] of holes){
      const path=new THREE.Path();path.absarc(x,y,.14,0,TAU,true);shape.holes.push(path)
    }
    const geo=new THREE.ExtrudeGeometry(shape,{depth:.15,bevelEnabled:true,bevelThickness:.032,bevelSize:.035,bevelSegments:mobile?1:2,steps:1,curveSegments:seg})
    mesh(assembly,geo,alloy,0,0,0)
    // Stiffening gusset rises above the inside corner; its cross-section is a real triangle.
    const gussetShape=new THREE.Shape().moveTo(-.23,-.08).lineTo(.12,-.08).lineTo(-.23,.38).closePath()
    mesh(assembly,new THREE.ExtrudeGeometry(gussetShape,{depth:.17,bevelEnabled:true,bevelThickness:.018,bevelSize:.018,bevelSegments:1,steps:1}),steel,0,0,.14)
    const fasteners:THREE.Group[]=[]
    const axes:number[]=[]
    for(let i=0;i<holes.length;i++){
      const [x,y]=holes[i]
      const o=new THREE.Group();o.name='exploded-fastener-'+i;o.position.set(x,y,.26);assembly.add(o);fasteners.push(o)
      const washer=mesh(o,new THREE.RingGeometry(.144,.205,seg),brass,0,0,.015)
      washer.material.side=THREE.DoubleSide
      rod(o,.100,.28,iron,0,0,.08)
      rod(o,.167,.10,steel,0,0,.23,6)
      rod(o,.094,.035,rubber,0,0,.294,6)
      // Repeating cylindrical thread rings run down the exposed shaft.
      for(let j=0;j<3;j++)rod(o,.116,.026,steel,0,0,-.01+j*.068,seg)
      // Dashed center/assembly axis, visible beside the lifted bolts from the front.
      axes.push(x-.023,y-.27,.23,x-.023,y-.15,.23,x-.023,y+.15,.23,x-.023,y+.27,.23)
    }
    lines(assembly,axes,ink,'fastener-center-lines')

    // Precision caliper to the right: solid steel rule, fixed jaw, actual moving slider, moving jaw.
    const caliper=new THREE.Group();caliper.position.set(1.35,.29,.09);caliper.rotation.z=-Math.PI*.39;rig.add(caliper)
    box(caliper,1.63,.14,.084,.023,steel,0,0,0)
    box(caliper,.15,.46,.12,.018,steel,-.745,-.18,.022)
    box(caliper,.22,.13,.11,.018,steel,-.67,-.36,.035)
    const ticks:number[]=[]
    for(let i=0;i<27;i++){const x=-.72+i*.054;ticks.push(x,.067,.052,x,.067-(i%5===0?.068:.035),.052)}
    const graduations=new THREE.LineBasicMaterial({color:0x24343a})
    lines(caliper,ticks,graduations,'graduated-steel-rule')
    const slider=new THREE.Group();slider.name='vernier-slider';caliper.add(slider)
    box(slider,.40,.24,.12,.025,teal,0,0,.025)
    box(slider,.14,.47,.12,.018,steel,.105,-.195,.021)
    box(slider,.22,.13,.11,.018,steel,.03,-.36,.036)
    box(slider,.32,.075,.034,.014,iron,0,.025,.094)
    box(slider,.21,.026,.012,.007,lamp,0,.025,.119)
    const vernier:number[]=[]
    for(let i=0;i<8;i++){const x=-.135+i*.033;vernier.push(x,-.07,.096,x,-.10,.096)}
    lines(slider,vernier,ink,'vernier-index-lines')
    const thumb=rod(slider,.074,.06,brass,.14,.133,.09)
    thumb.name='vernier-thumbwheel'
    const phase=fract((ctx.seed>>>0)*.61803398875)*TAU
    // The bounded exploded cycle keeps bolts visibly aligned with the same holes.
    function update({time,motion}:{time:number;motion:boolean}){
      const t=motion&&Number.isFinite(time)?time:0
      const lift=motion?.5-.5*Math.cos(t*.86+phase):0.15
      assembly.rotation.set(.13+.045*Math.sin(t*.5),-.18+.11*Math.sin(t*.49+phase),-.13)
      for(let i=0;i<fasteners.length;i++){
        const bolt=fasteners[i], [x,y]=holes[i]
        bolt.position.set(x+.19*lift,y+.26*lift,.24+.40*lift)
        bolt.rotation.z=.34*lift
      }
      slider.position.x=-.09+.35*lift
      thumb.rotation.z=.45*lift
    }
    // Stage footprint encloses animation extremes; scale uniformly in-plane for every reserved rectangle.
    const scale=.95*Math.min(w/4.98,h/2.59)
    group.scale.set(scale,scale,Math.min(scale,.46));group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2,.55)
    update({time:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset
export default mechanicalCad
