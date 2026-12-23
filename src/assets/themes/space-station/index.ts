import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

/** Original civilian micro-observatory: no agency insignia, weaponry, or external imagery. */
const spaceStation = {
  kind: 'theme', id: 'space-station', title: 'Space Station',
  create(ctx) {
 if(ctx.mode==='front')return createFront(ctx)
    const group=new THREE.Group(); group.name='theme:space-station'
    const w=ctx.bounds.maxX-ctx.bounds.minX, h=ctx.bounds.maxY-ctx.bounds.minY
    if(!(w>0&&h>0&&Number.isFinite(w+h))) return {group,update(){}}
    const n=ctx.mobile?12:24, bevel=ctx.mobile?1:2
    const scene=new THREE.Group(); scene.rotation.x=.26; group.add(scene)
    const m=(color:number,roughness=.7,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
    const titanium=m(0xb4bcc3,.39,.78), ivory=m(0xf2eee2,.7,.08), deep=m(0x384451,.46,.58), black=m(0x212d38,.84)
    const bronze=m(0xc1a568,.39,.7), insulation=m(0xdbc695,.67,.15), slate=m(0x566876,.8)
    const glass=new THREE.MeshPhysicalMaterial({color:0x203d58,roughness:.16,metalness:.22,clearcoat:1,clearcoatRoughness:.1})
    const blue=m(0x173b69,.37,.16), grid=m(0x477aac,.42,.31), silver=m(0x95c2db,.4,.48)
    const cabinLight=new THREE.MeshStandardMaterial({color:0xbce6ea,emissive:0x79b4bb,emissiveIntensity:.28,roughness:.33})
    const earthOcean=m(0x236e9e,.62)
    earthOcean.vertexColors=true
    earthOcean.color.set(0xffffff)
    const mesh=(p:THREE.Group,g:THREE.BufferGeometry,ma:THREE.Material,x=0,y=0,z=0,name?:string)=>{
      const o=new THREE.Mesh(g,ma);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;if(name)o.name=name;p.add(o);return o
    }
    const box=(p:THREE.Group,x:number,y:number,z:number,a:number,b:number,c:number,r:number,ma:THREE.Material,name?:string)=>
      mesh(p,new RoundedBoxGeometry(a,b,c,bevel,r),ma,x,y,z,name)
    const cyl=(p:THREE.Group,x:number,y:number,z:number,r1:number,r2:number,length:number,ma:THREE.Material,axis:'x'|'y'|'z',name?:string)=>{
      const o=mesh(p,new THREE.CylinderGeometry(r1,r2,length,n),ma,x,y,z,name)
      if(axis==='x')o.rotation.z=-Math.PI/2
      if(axis==='z')o.rotation.x=Math.PI/2
      return o
    }
    const torus=(p:THREE.Group,x:number,y:number,z:number,r:number,t:number,ma:THREE.Material,axis:'x'|'y'|'z')=>{
      const o=mesh(p,new THREE.TorusGeometry(r,t,ctx.mobile?5:9,n),ma,x,y,z)
      if(axis==='x')o.rotation.y=Math.PI/2
      if(axis==='y')o.rotation.x=Math.PI/2
      return o
    }
    const instance=(p:THREE.Group,g:THREE.BufferGeometry,ma:THREE.Material,poses:Array<[number,number,number,number?,number?,number?]>,name:string)=>{
      const o=new THREE.InstancedMesh(g,ma,poses.length);o.name=name;const q=new THREE.Object3D()
      poses.forEach(([x,y,z,rx=0,ry=0,rz=0],i)=>{q.position.set(x,y,z);q.rotation.set(rx,ry,rz);q.updateMatrix();o.setMatrixAt(i,q.matrix)})
      o.castShadow=true;o.receiveShadow=true;p.add(o);return o
    }
    const tubes=(p:THREE.Group,links:Array<[THREE.Vector3,THREE.Vector3]>,radius:number,ma:THREE.Material,name:string)=>{
      const o=new THREE.InstancedMesh(new THREE.CylinderGeometry(radius,radius,1,ctx.mobile?5:8),ma,links.length);o.name=name
      const q=new THREE.Object3D(),up=new THREE.Vector3(0,1,0)
      links.forEach(([a,b],i)=>{const d=b.clone().sub(a);q.position.copy(a).add(b).multiplyScalar(.5);q.scale.set(1,d.length(),1);q.quaternion.setFromUnitVectors(up,d.normalize());q.updateMatrix();o.setMatrixAt(i,q.matrix)})
      o.castShadow=true;o.receiveShadow=true;p.add(o);return o
    }
    // A floating science museum exhibit on a rounded plinth.
    box(scene,0,-1.14,0,5.55,.16,1.75,.075,slate,'space-station:exhibit-plinth')
    box(scene,0,-1.035,0,5.42,.055,1.61,.022,ivory)
    box(scene,0,-.998,0,5.17,.02,1.36,.008,deep)
    const earthStand=new THREE.Group();earthStand.position.set(-.13,-.91,.09);scene.add(earthStand)
    cyl(earthStand,0,.025,0,.48,.55,.08,bronze,'y')
    cyl(earthStand,0,.12,0,.086,.12,.19,titanium,'y')
    const globePivot=new THREE.Group();globePivot.name='space-station:earth-pivot';globePivot.position.y=.55;earthStand.add(globePivot)
    // Procedural spherical pigments approximate clouds, open ocean and continents,
    // without a flat image or a real atlas. Actual vertex colors wrap across the seam.
    const globeGeo=new THREE.SphereGeometry(.40,ctx.mobile?24:40,ctx.mobile?16:28)
    const positions=globeGeo.attributes.position, colors:number[]=[]
    const water=new THREE.Color(0x185d8d), forest=new THREE.Color(0x498c74), land=new THREE.Color(0xc2b57c), cloud=new THREE.Color(0xe4f0ec),ice=new THREE.Color(0xcddfe2)
    const phase=((ctx.seed>>>0)%997)/997*Math.PI*2
    for(let k=0;k<positions.count;k++){
      const x=positions.getX(k)/.40,y=positions.getY(k)/.40,z=positions.getZ(k)/.40
      const field=Math.sin(6*x+2*z)*Math.cos(5*z-2*y)+.46*Math.sin(10*y+4*x-3*z)+.28*Math.cos(17*x-11*z+5*y)
      const c=water.clone()
      if(field>.43)c.copy(forest).lerp(land,THREE.MathUtils.clamp((field-.43)*.45,0,.52))
      const clouds=Math.sin(15*x+12*z+4*y)*Math.cos(9*z-18*y+3*x)
      if(clouds>.8)c.lerp(cloud,.23+(.2*(clouds-.8)/.2))
      if(Math.abs(y)>.91)c.lerp(ice,THREE.MathUtils.smoothstep(Math.abs(y),.91,1))
      colors.push(c.r,c.g,c.b)
    }
    globeGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
    mesh(globePivot,globeGeo,earthOcean,0,0,0,'space-station:earth-globe')
    // Clear display rod supports the miniature station above the planet without crossing the card text.
    const standMat=new THREE.MeshPhysicalMaterial({color:0xd5e1df,roughness:.38,transparent:true,opacity:.36,depthWrite:false})
    const displayRod=cyl(scene,0,-.28,-.44,.06,.06,1.30,standMat,'y');displayRod.castShadow=false
    const station=new THREE.Group();station.name='space-station:civil-orbital-laboratory';station.position.set(0,.58,0);scene.add(station)
    // Central rectangular truss with genuine diagonal lattice beams.
    const links:Array<[THREE.Vector3,THREE.Vector3]>=[]
    const p=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
    const corners=[[-.14,-.14],[-.14,.14],[.14,.14],[.14,-.14]]
    for(const [y,z] of corners) links.push([p(-2.43,y,z),p(2.43,y,z)])
    for(let i=0;i<=8;i++){
      const x=-2.43+i*4.86/8
      for(let j=0;j<4;j++){
        const [y,z]=corners[j],[yy,zz]=corners[(j+1)%4]
        links.push([p(x,y,z),p(x,yy,zz)])
        if(i<8)links.push([p(x,y,z),p(x+4.86/8,yy,zz)])
      }
    }
    tubes(station,links,.024,titanium,'space-station:diagonal-truss')
    const habitation=new THREE.Group(); habitation.name='space-station:habitation'; station.add(habitation)
    cyl(habitation,0,0,.18,.36,.36,1.48,ivory,'x','space-station:main-module')
    // Annular end rings, docked science capsules and ribbed insulation jackets.
    for(const sign of [-1,1]){
      cyl(habitation,sign*.79,0,.18,.29,.35,.16,titanium,'x')
      cyl(habitation,sign*.95,0,.18,.25,.25,.21,insulation,'x')
      torus(habitation,sign*1.065,0,.18,.235,.038,titanium,'x')
      cyl(habitation,sign*1.065,0,.18,.19,.19,.044,deep,'x')
    }
    const collars:Array<[number,number,number,number?,number?,number?]>=[]
    for(const x of [-.64,-.40,.4,.64])collars.push([x,0,.18,0,Math.PI/2,0])
    instance(habitation,new THREE.TorusGeometry(.36,.014,ctx.mobile?5:8,n),titanium,collars,'space-station:habitation-collars')
    const ports:Array<[number,number,number]> = []
    for(const x of [-.51,-.26,0,.26,.51])ports.push([x,.10,.53])
    instance(habitation,new RoundedBoxGeometry(.125,.102,.024,bevel,.020),glass,ports,'space-station:observation-windows')
    const lamps:Array<[number,number,number]> = [[-.52,.10,.546],[.52,.10,.546]]
    instance(habitation,new THREE.SphereGeometry(.022,8,6),cabinLight,lamps,'space-station:window-glints')
    // Radial docking node with three genuine ports and a conical observation cupola.
    cyl(habitation,0,-.1,.18,.24,.24,.55,ivory,'y','space-station:radial-dock')
    cyl(habitation,0,-.40,.18,.205,.245,.14,titanium,'y')
    torus(habitation,0,-.49,.18,.20,.027,deep,'y')
    const cup=mesh(habitation,new THREE.CylinderGeometry(.24,.31,.18,6),ivory,0,.39,.18,'space-station:cupola')
    const cupWindows:Array<[number,number,number,number?,number?,number?]>=[]
    for(let k=0;k<6;k++){const a=k*Math.PI/3;cupWindows.push([.247*Math.sin(a),.408,.18+.247*Math.cos(a),-.12,a,0])}
    instance(habitation,new RoundedBoxGeometry(.155,.117,.024,bevel,.013),glass,cupWindows,'space-station:cupola-windows')
    cyl(habitation,0,.50,.18,.16,.24,.07,titanium,'y')
    cyl(habitation,0,0,.58,.25,.30,.23,ivory,'z')
    torus(habitation,0,0,.715,.215,.032,titanium,'z')
    cyl(habitation,0,0,.723,.18,.18,.025,deep,'z')
    // Radiator with the visible bank of conductive louvres.
    box(station,0,.61,-.27,1.37,.43,.055,.023,ivory,'space-station:radiator')
    instance(station,new THREE.BoxGeometry(.032,.36,.017),silver,Array.from({length:22},(_,k)=>[-.60+k*.057,.61,-.236]),'space-station:radiator-louvres')
    // Solar arrays articulate around their actual root hinge along the horizontal truss.
    const hinges:THREE.Group[]=[]
    const cells=ctx.mobile?6:10
    for(const sign of [-1,1]){
      const root=new THREE.Group();root.name='space-station:solar-hinge';root.position.set(sign*1.63,0,0);station.add(root);hinges.push(root)
      cyl(station,sign*1.63,0,0,.19,.19,.17,bronze,'x')
      for(const q of [-1,1]){
        const y=q*.56
        box(root,0,y,0,1.22,.96,.048,.026,deep)
        box(root,0,y,.031,1.14,.87,.026,.012,blue,'space-station:solar-panel')
        const blocks:Array<[number,number,number]>=[]
        for(let r=0;r<cells;r++)for(let c=0;c<5;c++)blocks.push([-.454+c*.227,y-.377+r*.754/(cells-1),.047])
        instance(root,new THREE.BoxGeometry(.211,.70/cells,.006),grid,blocks,'space-station:photovoltaic-cells')
        const lines:Array<[number,number,number]>=[]
        for(let c=0;c<6;c++)lines.push([-.57+c*.228,y,.053])
        instance(root,new THREE.BoxGeometry(.008,.858,.008),silver,lines,'space-station:panel-busbars')
      }
    }
    // A real miniature antenna bowl and probe (communications equipment, not a weapon).
    const dishPoints=[new THREE.Vector2(0,0),new THREE.Vector2(.07,.012),new THREE.Vector2(.17,.045),new THREE.Vector2(.25,.108),new THREE.Vector2(.285,.145)]
    const dishMaterial=ivory.clone();dishMaterial.side=THREE.DoubleSide
    const dish=mesh(station,new THREE.LatheGeometry(dishPoints,n),dishMaterial,1.01,-.22,.0,'space-station:communications-dish');dish.rotation.x=-Math.PI*.76
    cyl(station,1.01,-.314,.02,.025,.025,.28,titanium,'y')
    // Conservative host envelope; depth is flattened with the same convention as other miniature themes.
    const scale=.92*Math.min(w/5.8,h/3.18)
    group.scale.set(scale,scale,Math.min(scale,.53))
    group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2,.56)
    function update({time,motion}:AssetFrame){
      const t=motion&&Number.isFinite(time)?time:0
      station.rotation.y=.12*Math.sin(t*.24+phase)
      station.rotation.z=.032*Math.sin(t*.18+phase*.8)
      hinges.forEach((g,k)=>{g.rotation.x=.08+.24*Math.sin(t*.28+phase+k*1.7);g.rotation.z=(k===0?1:-1)*.05})
      globePivot.rotation.set(.16,t*.06+phase,.16)
      cabinLight.emissiveIntensity=.25+.018*Math.sin(t*.32+phase)
    }
    update({time:0,delta:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset
export default spaceStation

