import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

type Point = [number, number]
function paperMap(seed:number, mobile:boolean){
  const n=mobile?128:256, data=new Uint8Array(n*n*4)
  let state=(seed>>>0)||1
  const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
  const fibres:Array<{x:number;y:number;angle:number;length:number}>=[]
  for(let i=0;i<n;i++) fibres.push({x:random()*n,y:random()*n,angle:random()*Math.PI,length:2+random()*6})
  for(let i=0;i<n*n;i++){
    const g=Math.round((random()-.5)*10+Math.sin((i%n)*.12+i/n*.19)*2)
    data.set([248+g,239+g,218+g,255],i*4)
  }
  for(const f of fibres)for(let t=0;t<f.length;t++){
    const x=(Math.round(f.x+Math.cos(f.angle)*t)+n)%n,y=(Math.round(f.y+Math.sin(f.angle)*t)+n)%n,p=(y*n+x)*4
    for(let c=0;c<3;c++)data[p+c]=Math.max(0,data[p+c]-7)
  }
  const tex=new THREE.DataTexture(data,n,n,THREE.RGBAFormat)
  tex.colorSpace=THREE.SRGBColorSpace;tex.minFilter=THREE.LinearFilter;tex.magFilter=THREE.LinearFilter
  tex.needsUpdate=true;tex.name='illustration:paper-fibre';return tex
}
const illustration={
  kind:'theme',id:'illustration',title:'Illustration',
  create(ctx){
    if(ctx.mode==='front')return createFront(ctx)
    const group=new THREE.Group();group.name='theme:illustration'
    const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
    if(!(w>0&&h>0&&Number.isFinite(w+h)))return {group,update(){}}
    const rig=new THREE.Group();group.add(rig)
    const seg=ctx.mobile?12:24,bevel=ctx.mobile?1:2
    const mat=(color:number,roughness=.75,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
    const oak=mat(0xb98856,.82),darkwood=mat(0x69482d,.86),paperEdge=mat(0xd4c5a8,.96)
    const sage=mat(0x729284,.87),teal=mat(0x405f5d,.9),rose=mat(0xc56d54,.89),ochre=mat(0xe3a45e,.9)
    const graphite=mat(0x3f4140,.82),cream=mat(0xf0dfba,.89),metal=mat(0xc5ab75,.35,.7),ceramic=mat(0xfff3da,.38)
    const mesh=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o
    }
    const box=(p:THREE.Group,x:number,y:number,z:number,a:number,b:number,c:number,r:number,m:THREE.Material)=>mesh(p,new RoundedBoxGeometry(a,b,c,bevel,r),m,x,y,z)
    const cyl=(p:THREE.Group,x:number,y:number,z:number,r:number,len:number,m:THREE.Material,r2=r,segments=seg)=>mesh(p,new THREE.CylinderGeometry(r,r2,len,segments),m,x,y,z)
    const torus=(p:THREE.Group,x:number,y:number,z:number,r:number,t:number,m:THREE.Material)=>mesh(p,new THREE.TorusGeometry(r,t,6,seg*2),m,x,y,z)
    const polygon=(p:THREE.Group,pts:Point[],color:THREE.Material,z:number)=>{
      const s=new THREE.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath()
      return mesh(p,new THREE.ShapeGeometry(s),color,0,0,z)
    }
    const line=(p:THREE.Group,pts:number[],color:number)=>{
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3))
      const o=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color}));p.add(o);return o
    }
    // Artist's warm wood tabletop and tall miniature sketchbook on a slanted easel.
    box(rig,0,.08,0,5.22,.15,1.55,.04,darkwood);box(rig,0,.20,0,5.28,.12,1.59,.04,oak)
    const easel=new THREE.Group();easel.position.set(-.83,.28,-.09);rig.add(easel)
    for(const x of [-.92,.92]){
      const leg=box(easel,x,1.00,-.13,.13,2.03,.18,.028,darkwood);leg.rotation.z=x>0?.12:-.12
    }
    const cross=box(easel,0,.78,-.12,2.10,.105,.17,.02,oak);cross.rotation.z=.012
    box(easel,0,1.86,-.09,2.09,.12,.16,.025,darkwood)
    box(easel,0,.44,.20,2.77,.125,.38,.025,oak)
    const book=new THREE.Group();book.position.set(0,.48,.10);book.rotation.x=-.085;easel.add(book)
    box(book,0,1,0,2.82,2.02,.15,.035,sage)
    box(book,0,1,.10,2.69,1.91,.09,.018,paperEdge)
    const pageMat=new THREE.MeshStandardMaterial({map:paperMap(ctx.seed,ctx.mobile),roughness:.98,metalness:0})
    box(book,0,1,.16,2.65,1.87,.055,.015,pageMat)
    // Spiral binding, physical metal loops across the sketchbook's left edge.
    for(let k=0;k<6;k++){const ring=torus(book,-1.31,.23+k*.30,.18,.091,.017,metal);ring.rotation.y=.7}
    // Original geometric gouache illustration: sunrise over warm ridgelines and
    // reflected water. Each colored paper-pigment shape is independent geometry.
    const inkz=.194
    const sun=mesh(book,new THREE.CircleGeometry(.286,ctx.mobile?20:40),ochre,.51,1.49,inkz)
    sun.castShadow=false
    polygon(book,[[-1.10,.77],[-.70,1.27],[-.32,.96],[-.01,1.40],[.40,.90],[.70,1.04],[1.11,.74],[1.11,.52],[-1.10,.52]],sage,inkz+.001)
    polygon(book,[[-1.10,.78],[-.46,1.02],[-.08,.72],[.38,1.06],[.90,.74],[1.12,.71],[1.12,.38],[-1.10,.38]],rose,inkz+.003)
    polygon(book,[[-1.10,.57],[-.76,.68],[-.31,.53],[.05,.65],[.31,.42],[.69,.64],[1.12,.52],[1.12,.21],[-1.10,.21]],teal,inkz+.005)
    const water:number[]=[]
    for(let i=0;i<7;i++){const x=-.96+(i%3)*.22,y=.27+.040*i;water.push(x,y,inkz+.009,x+.21+.035*(i%2),y,inkz+.009)}
    line(book,water,0xe8d2ae)
    // The final pencil-drawn contour traces an original abstract botanical sprig
    // across the right margin of the artwork. Reveal actual ribbon triangles.
    const curve=new THREE.CatmullRomCurve3([
      new THREE.Vector3(.72,.48,inkz+.013),new THREE.Vector3(.83,.78,inkz+.013),
      new THREE.Vector3(.89,1.06,inkz+.013),new THREE.Vector3(.96,1.37,inkz+.013),
      new THREE.Vector3(1.06,1.73,inkz+.013)])
    const samples=ctx.mobile?38:64, pts=curve.getPoints(samples), pos:number[]=[],idx:number[]=[]
    for(let j=0;j<=samples;j++){
      const p=pts[j],d=curve.getTangent(j/samples)
      const width=.010*(.5+.5*Math.sin(Math.PI*j/samples))+.004
      pos.push(p.x-d.y*width,p.y+d.x*width,p.z,p.x+d.y*width,p.y-d.x*width,p.z)
      if(j<samples){const a=j*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
    }
    const ribbon=new THREE.BufferGeometry();ribbon.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));ribbon.setIndex(idx);ribbon.computeVertexNormals()
    const contour=mesh(book,ribbon,graphite);contour.name='illustration:ink-contour';contour.castShadow=false
    for(let k=0;k<3;k++){
      const p=pts[Math.floor(samples*(.30+k*.21))],s=k%2===0?-1:1
      polygon(book,[[p.x,p.y],[p.x+.14*s,p.y+.05],[p.x+.22*s,p.y+.19],[p.x+.07*s,p.y+.13]],graphite,inkz+.011)
    }
    // Drawing pencil: real hex wooden barrel, graphite point, brass band,
    // and rubber end. The point is exactly at the end of the revealed stroke.
    const pencil=new THREE.Group();pencil.name='illustration:drawing-pencil';book.add(pencil)
    const yellow=mat(0xca8744,.7),rubber=mat(0xb97767,.88)
    cyl(pencil,0,.24,0,.037,.44,yellow,.037,6)
    const tip=mesh(pencil,new THREE.ConeGeometry(.037,.078,6),cream,0,.018,0);tip.rotation.z=Math.PI
    const lead=mesh(pencil,new THREE.ConeGeometry(.013,.047,6),graphite,0,-.035,0);lead.rotation.z=Math.PI
    cyl(pencil,0,.46,0,.040,.084,metal);cyl(pencil,0,.518,0,.036,.082,rubber)
    // Painter's palette, six inset pigment cakes, brush, marker cup, and swatches.
    const palette=new THREE.Group();palette.position.set(1.48,.29,.41);palette.rotation.z=-.07;rig.add(palette)
    box(palette,0,.13,0,1.57,.27,.90,.07,ceramic)
    const pigments=[ochre,rose,sage,teal,cream,graphite]
    for(let i=0;i<6;i++){
      const x=-.51+(i%3)*.51,z=-.25+Math.floor(i/3)*.47
      cyl(palette,x,.277,z,.168,.04,paperEdge)
      cyl(palette,x,.304,z,.143,.031,pigments[i])
    }
    // Jar with two brushes and a fine marker, fitted to an opaque ceramic cup.
    const cup=new THREE.Group();cup.position.set(1.79,.29,-.46);rig.add(cup)
    cyl(cup,0,.34,0,.28,.68,teal,.25)
    const rim=torus(cup,0,.675,0,.255,.024,metal);rim.rotation.x=Math.PI/2
    cyl(cup,0,.665,0,.228,.015,darkwood)
    for(let i=0;i<3;i++){
      const tool=new THREE.Group();tool.position.set((i-1)*.11,.71,0);tool.rotation.z=(i-1)*.15;cup.add(tool)
      cyl(tool,0,.28,0,.027,.55,i===2?graphite:oak,.027,8)
      cyl(tool,0,.60,0,.039,.13,metal)
      mesh(tool,new THREE.ConeGeometry(.039,.17,8),i===2?graphite:rose,0,.76,0)
    }
    const looseBrush=new THREE.Group();looseBrush.position.set(-.17,.30,.72);looseBrush.rotation.z=-1.27;rig.add(looseBrush)
    cyl(looseBrush,0,.10,0,.034,.65,oak,.034,8);cyl(looseBrush,0,.47,0,.052,.13,metal)
    mesh(looseBrush,new THREE.ConeGeometry(.052,.16,8),rose,0,.61,0)
    const swatch=new THREE.Group();swatch.position.set(.2,.30,.61);swatch.rotation.z=.06;rig.add(swatch)
    box(swatch,0,.09,0,.61,.16,.34,.014,cream)
    for(let i=0;i<3;i++)box(swatch,-.18+i*.18,.183,.07,.135,.022,.17,.006,pigments[i])
    const scale=Math.min(w/5.75,h/3.30)
    group.scale.set(scale,scale,Math.min(scale,.58))
    group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2-1.52*scale,.54)
    const phase=(ctx.seed>>>0)%4093/4093
    const update=({time,motion}:AssetFrame)=>{
      const active=motion&&Number.isFinite(time)
      const cycle=active?((time*.115+phase)%1+1)%1:1
      const progress=active?THREE.MathUtils.clamp(cycle*1.65,0,1):1
      const count=Math.max(1,Math.ceil(progress*samples))
      ribbon.setDrawRange(0,count*6)
      const p=pts[count],t=curve.getTangent(count/samples)
      pencil.position.set(p.x+.015,p.y+.056,p.z+.065)
      pencil.rotation.z=-.70+t.x*.3
      pencil.visible=active&&progress<.995
    }
    update({time:0,delta:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset
export default illustration
