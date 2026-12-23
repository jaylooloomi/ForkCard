import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

type Point = [number, number]
/** Intentionally stylized classroom atlas silhouettes, drawn from scratch. */
const continents:Point[][]=[
  [[-164,62],[-139,70],[-118,72],[-92,74],[-72,60],[-55,50],[-68,40],[-89,20],[-106,23],[-117,33],[-129,47],[-151,55]],
  [[-82,12],[-70,13],[-48,3],[-35,-10],[-43,-24],[-60,-40],[-69,-55],[-76,-37],[-78,-16]],
  [[-18,34],[0,38],[22,35],[38,29],[50,11],[39,-15],[21,-35],[5,-34],[-9,-16],[-16,7]],
  [[-10,36],[-10,58],[22,72],[45,68],[52,56],[78,63],[104,70],[143,68],[172,58],[143,42],[125,24],[114,12],[101,4],[86,14],[77,8],[63,32],[49,38],[31,42],[15,37]],
  [[111,-12],[126,-11],[146,-18],[153,-34],[138,-43],[118,-34]],
  [[-71,60],[-49,81],[-20,75],[-37,60]],
  [[129,31],[145,45],[144,32],[134,33]]
]
function inPoly(x:number,y:number,poly:Point[]){
  let inside=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [xi,yi]=poly[i], [xj,yj]=poly[j]
    if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside
  }
  return inside
}
function globeMap(mobile:boolean,seed:number){
  const w=mobile?256:512,h=w/2, data=new Uint8Array(w*h*4)
  const phase=(seed>>>0)%4093/4093*6.283
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const lon=360*(x+.5)/w-180,lat=180*(y+.5)/h-90
    const wav=Math.sin(lon*.31+Math.sin(lat*.43)*1.3+phase)+.5*Math.cos(lat*.71-lon*.57)
    const land=continents.some(p=>inPoly(lon+.75*wav,lat+.48*wav,p))||lat<-72+2*Math.sin(lon*.08)
    const ice=Math.abs(lat)>67&&land,grid=Math.min(Math.abs((lon+195)%30-15),Math.abs((lat+105)%30-15))<.56
    const grain=Math.sin(x*19.19+y*47.31+phase)*2+wav*1.7
    const equator=1-Math.abs(lat)/90
    const color=ice?[234,232,199]:land?[153+grain*2,174+equator*17+grain,118+grain]:[72+equator*12+grain,139+equator*13+grain,151+equator*9+grain]
    const i=(y*w+x)*4
    for(let c=0;c<3;c++)data[i+c]=Math.round(THREE.MathUtils.clamp(color[c]+(grid?9:0),0,255))
    data[i+3]=255
  }
  const tex=new THREE.DataTexture(data,w,h,THREE.RGBAFormat)
  tex.colorSpace=THREE.SRGBColorSpace;tex.minFilter=THREE.LinearFilter;tex.magFilter=THREE.LinearFilter;tex.wrapS=THREE.RepeatWrapping;tex.needsUpdate=true;tex.name='education:atlas-pigment'
  return tex
}
const education={
  kind:'theme',id:'education',title:'Education',
  create(ctx){
    if(ctx.mode==='front')return createFront(ctx)
    const group=new THREE.Group();group.name='theme:education'
    const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
    if(!(w>0&&h>0&&Number.isFinite(w+h)))return {group,update(){}}
    const rig=new THREE.Group();group.add(rig)
    const seg=ctx.mobile?16:32,bevel=ctx.mobile?1:2
    const mat=(c:number,roughness=.75,metalness=0)=>new THREE.MeshStandardMaterial({color:c,roughness,metalness})
    const maple=mat(0xd2ac78,.79),darkwood=mat(0x96754d,.82),sage=mat(0x5d796d,.83),navy=mat(0x334d66,.79)
    const terracotta=mat(0xb96445,.79),cream=mat(0xf1e7cc,.92),pages=mat(0xd0bf9f,.9),graphite=mat(0x45484d,.79)
    const chalkboard=mat(0x324e46,.94),chalk=mat(0xf4e5c9,.88),brass=mat(0xc0a16b,.40,.76),steel=mat(0x8eaaab,.47,.56)
    const mesh=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o
    }
    const box=(p:THREE.Group,x:number,y:number,z:number,a:number,b:number,c:number,r:number,m:THREE.Material)=>mesh(p,new RoundedBoxGeometry(a,b,c,bevel,r),m,x,y,z)
    const cyl=(p:THREE.Group,x:number,y:number,z:number,r:number,len:number,m:THREE.Material,r2=r)=>mesh(p,new THREE.CylinderGeometry(r,r2,len,seg),m,x,y,z)
    const line=(p:THREE.Group,points:number[],color:number)=>{
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));const o=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color}));p.add(o);return o
    }
    const inst=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,coords:number[][])=>{
      const o=new THREE.InstancedMesh(g,m,coords.length),dummy=new THREE.Object3D()
      coords.forEach(([x,y,z,sx,sy,sz],i)=>{dummy.position.set(x,y,z);dummy.scale.set(sx??1,sy??1,sz??1);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)})
      o.instanceMatrix.needsUpdate=true;o.computeBoundingBox();o.receiveShadow=true;p.add(o);return o
    }
    // School-model tabletop with maple edge and inset end-grain marks.
    box(rig,0,.085,0,5.20,.17,1.64,.048,darkwood)
    box(rig,0,.215,0,5.24,.13,1.68,.047,maple)
    const woodlines:number[][]=[]
    for(let i=0;i<12;i++)woodlines.push([-2.36+.43*i,.115+(i%3)*.019,.823,.24+.12*(i%2),.009,.01])
    inst(rig,new THREE.BoxGeometry(1,1,1),maple,woodlines)
    // Deep green classroom slate, in a pale timber frame, with chalk tray.
    const board=new THREE.Group();board.position.set(-.88,.28,-.43);rig.add(board)
    box(board,0,.90,0,2.72,1.64,.17,.055,darkwood)
    box(board,0,.90,.094,2.53,1.44,.055,.027,maple)
    box(board,0,.90,.13,2.38,1.30,.045,.017,chalkboard)
    box(board,0,.135,.16,2.69,.105,.24,.023,maple)
    box(board,-.87,.20,.20,.20,.09,.10,.020,cream)
    box(board,.92,.20,.20,.21,.09,.10,.020,terracotta)
    // Original geometry lesson: a chalk construction of a right triangle, its
    // right-angle square, dotted altitude, then a small circular arc and dots.
    const z=.157
    const strokes:number[]=[]
    const segment=(a:Point,b:Point)=>strokes.push(a[0],a[1],z,b[0],b[1],z)
    const A:Point=[-.93,.48],B:Point=[.72,.48],C:Point=[-.93,1.42]
    segment(A,B);segment(B,C);segment(C,A)
    segment([-.76,.48],[-.76,.65]);segment([-.76,.65],[-.93,.65])
    for(let i=0;i<5;i++)segment([-.75+.11*i,.59+.059*i],[-.69+.11*i,.622+.059*i])
    for(let i=0;i<12;i++){const a=i*Math.PI/2/12,b=(i+1)*Math.PI/2/12;segment([-.93+.29*Math.cos(a),.48+.29*Math.sin(a)],[-.93+.29*Math.cos(b),.48+.29*Math.sin(b)])}
    const diagram=line(board,strokes,0xf1e2bc);diagram.name='education:chalk-diagram'
    const accents=line(board,[.73,1.25,z,1.02,1.25,z,.73,1.10,z,.93,1.10,z,.73,.95,z,1.07,.95,z],0xa0c5a7)
    const chalkPointer=box(board,0,0,.205,.045,.16,.045,.009,chalk);chalkPointer.name='education:chalk-pointer';chalkPointer.rotation.z=.9
    // Globe with tilt, antique meridian, actual painted sphere and ivory axis.
    const actualGlobe=new THREE.Group();actualGlobe.position.set(1.65,.28,.04);rig.add(actualGlobe)
    cyl(actualGlobe,0,.035,0,.53,.07,darkwood)
    cyl(actualGlobe,0,.09,0,.46,.055,brass)
    cyl(actualGlobe,0,.26,0,.077,.31,brass,.14)
    const stem=cyl(actualGlobe,0,.40,0,.138,.09,brass);stem.rotation.z=-.03
    const tilt=new THREE.Group();tilt.position.set(0,1.18,0);tilt.rotation.z=-.39;actualGlobe.add(tilt)
    const meridian=mesh(tilt,new THREE.TorusGeometry(.80,.026,8,ctx.mobile?32:56),brass)
    const baseMeridian=mesh(tilt,new THREE.TorusGeometry(.775,.012,6,ctx.mobile?32:56),darkwood);baseMeridian.position.z=.023
    for(const s of [-1,1])cyl(tilt,0,s*.758,0,.055,.11,brass)
    const pivot=new THREE.Group();pivot.name='education:atlas';tilt.add(pivot)
    const atlasMat=new THREE.MeshStandardMaterial({map:globeMap(ctx.mobile,ctx.seed),roughness:.63,metalness:0})
    mesh(pivot,new THREE.SphereGeometry(.72,ctx.mobile?24:48,ctx.mobile?16:32),atlasMat)
    // Foreground workbook, gently bowed paper leaves and original practice lines.
    const book=new THREE.Group();book.position.set(-1.42,.28,.64);book.rotation.z=-.075;rig.add(book)
    box(book,0,.415,-.115,1.79,.88,.12,.034,navy)
    box(book,0,.415,-.04,1.68,.78,.08,.023,pages)
    const curve=(x:number)=>.026+.088*Math.pow(Math.abs(x)/.82,2)+.043*Math.exp(-Math.abs(x)*18)
    for(const side of [-1,1]){
      const cols=ctx.mobile?8:14,rows=4,pos:number[]=[],inds:number[]=[]
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
        const x=side*(.009+.801*i/cols),y=.071+j*.66/rows;pos.push(x,y,curve(x))
      }
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;side===1?inds.push(a,b,d,a,d,c):inds.push(a,d,b,a,c,d)}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(inds);g.computeVertexNormals();mesh(book,g,cream)
      const rules:number[]=[],heading:number[]=[]
      function rule(out:number[],s:number,e:number,y:number){for(let i=0;i<5;i++){const a=s+(e-s)*i/5,b=s+(e-s)*(i+1)/5;out.push(a,y,curve(a)+.013,b,y,curve(b)+.013)}}
      rule(heading,side*.13,side*.52,.644)
      for(let j=0;j<5;j++)rule(rules,side*.12,side*(.73-.065*((j+side+4)%3)),.527-j*.083)
      line(book,rules,0x8f9181);line(book,heading,0xb06c4d)
    }
    box(book,0,.404,.099,.035,.69,.025,.009,pages)
    // Two closed exercise books with neatly striped page edges and elastic strap.
    const stack=new THREE.Group();stack.position.set(.25,.29,.64);rig.add(stack)
    function closed(y:number,width:number,material:THREE.Material,tilt=0){
      const b=new THREE.Group();b.position.y=y;b.rotation.z=tilt;stack.add(b)
      box(b,0,.11,0,width,.23,.62,.026,material)
      box(b,.025,.10,.045,width-.09,.15,.54,.012,pages)
      box(b,0,.214,0,width+.025,.045,.65,.012,material)
      box(b,0,-.005,0,width+.025,.045,.65,.012,material)
      box(b,-width/2+.026,.105,0,.093,.245,.66,.023,material)
      inst(b,new THREE.BoxGeometry(1,.006,.009),cream,[.04,.09,.14].map((_,i)=>[.05,.047+i*.051,.318,width-.20,1,1]))
      return b
    }
    closed(0,1.03,sage,.035);const upper=closed(.248,.94,terracotta,-.041)
    box(upper,.22,.22,0,.052,.018,.63,.006,navy)
    // Hexagonal yellow pencil, silver ferrule, graphite point and pink eraser.
    const pencil=new THREE.Group();pencil.position.set(-.42,.34,.765);pencil.rotation.z=-Math.PI/2+.035;rig.add(pencil)
    const ochre=mat(0xdca74f,.72),pink=mat(0xd89286,.85)
    mesh(pencil,new THREE.CylinderGeometry(.036,.036,.88,6),ochre)
    mesh(pencil,new THREE.ConeGeometry(.036,.16,6),maple,0,.52,0)
    mesh(pencil,new THREE.ConeGeometry(.012,.065,6),graphite,0,.624,0)
    mesh(pencil,new THREE.CylinderGeometry(.042,.042,.10,10),steel,0,-.47,0)
    mesh(pencil,new THREE.CylinderGeometry(.039,.039,.092,10),pink,0,-.565,0)
    // Safe margin includes all lesson poses; group depth is deliberately shallow
    // so contact shadows remain compact on the printed card surface.
    const scale=Math.min(w/5.62,h/2.70)
    group.scale.set(scale,scale,Math.min(scale,.58))
    group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2-1.28*scale,.54)
    const phase=(ctx.seed>>>0)%4093/4093*Math.PI*2
    const update=({time,motion}:AssetFrame)=>{
      const active=motion&&Number.isFinite(time)
      pivot.rotation.y=active?phase+time*.35:phase
      const cycle=active?((time*.24+phase/6.283)%1+1)%1:1
      const n=strokes.length/6
      const shown=active?Math.max(3,Math.min(n,Math.floor(cycle*1.36*n))):n
      diagram.geometry.setDrawRange(0,shown*2)
      const k=(shown-1)*6
      chalkPointer.position.x=strokes[k+3]+.058;chalkPointer.position.y=strokes[k+4]+.055
      chalkPointer.visible=active&&shown<n
      accents.visible=true
    }
    update({time:0,delta:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset
export default education
