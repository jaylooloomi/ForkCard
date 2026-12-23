import { frontC } from "../front-c.ts"
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

/** Original seeded fine-grain pressed leather and warm wood finishing texture. */
function grainMap(seed:number, mobile:boolean, wood=false) {
  const n=mobile?128:256,data=new Uint8Array(n*n*4)
  let rng=(seed>>>0)^0x5f047b2a
  const rnd=()=>{rng=(Math.imul(1664525,rng)+1013904223)>>>0;return rng/4294967296}
  const phase=rnd()*Math.PI*2,phase2=rnd()*Math.PI*2
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n
    const wave=wood?4.5*Math.sin(u*13+v*105+Math.sin(u*8+phase)*2.4)+2*Math.sin(v*208+Math.cos(u*4+phase2))
      :2.6*Math.sin(x*1.46+y*.72+phase)*Math.cos(y*.93-x*.68+phase2)+1.7*Math.sin(x*.22+y*.61)
    const fleck=1.7*(rnd()-.5),i=(y*n+x)*4
    const c=wood?[185,145,104]:[170,94,58]
    for(let k=0;k<3;k++)data[i+k]=THREE.MathUtils.clamp(Math.round(c[k]+wave+fleck),0,255)
    data[i+3]=255
  }
  const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat)
  t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter
  t.generateMipmaps=true;t.needsUpdate=true;t.name=wood?'craft:oak-grain':'craft:leather-grain'
  return t
}
const craft={
  kind:'theme',id:'craft',title:'Craft Workshop',
  create(ctx){
    if(ctx.mode==="front")return frontC("craft",ctx)
    const group=new THREE.Group();group.name='theme:craft'
    const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
    if(!(w>0&&h>0&&Number.isFinite(w+h)))return {group,update(){}}
    const rig=new THREE.Group();group.add(rig)
    const seg=ctx.mobile?14:26,bevel=ctx.mobile?1:2
    const mat=(c:number,r=.66,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m})
    const wood=new THREE.MeshStandardMaterial({color:0xffffff,map:grainMap(ctx.seed,ctx.mobile,true),roughness:.76})
    const leather=new THREE.MeshStandardMaterial({color:0xffffff,map:grainMap(ctx.seed,ctx.mobile),roughness:.62})
    const lining=mat(0xdab58c,.86),tan=mat(0xd0a06d,.64),dark=mat(0x59392a,.77),edge=mat(0x8b4c2e,.68)
    const cream=mat(0xf1dfbb,.85),graphite=mat(0x34423e,.57),teal=mat(0x617e73,.81),wine=mat(0x8c4948,.81)
    const brass=mat(0xc8a266,.34,.78),metal=mat(0xadb7b3,.42,.74),rubber=mat(0x454240,.88)
    const mesh=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o
    }
    const box=(p:THREE.Group,x:number,y:number,z:number,a:number,b:number,c:number,r:number,m:THREE.Material)=>
      mesh(p,new RoundedBoxGeometry(a,b,c,bevel,r),m,x,y,z)
    const cyl=(p:THREE.Group,x:number,y:number,z:number,r:number,l:number,m:THREE.Material,r2=r)=>
      mesh(p,new THREE.CylinderGeometry(r,r2,l,seg),m,x,y,z)
    const inst=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,coords:number[][])=>{
      const o=new THREE.InstancedMesh(g,m,coords.length),dummy=new THREE.Object3D()
      coords.forEach(([x,y,z,sx,sy,sz,rz],i)=>{
        dummy.position.set(x,y,z);dummy.scale.set(sx??1,sy??1,sz??1);dummy.rotation.set(0,0,rz??0)
        dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)
      });o.instanceMatrix.needsUpdate=true;o.computeBoundingBox();o.castShadow=true;o.receiveShadow=true;p.add(o);return o
    }
    // Workbench with substantial timber top, a recessed self-healing cutting mat and drawer hardware.
    box(rig,0,.15,0,5.35,.30,1.55,.055,wood)
    box(rig,0,.375,0,5.30,.15,1.50,.03,wood)
    box(rig,-.65,.47,.04,2.93,.061,1.17,.025,graphite)
    box(rig,.04,.16,.795,1.43,.19,.035,.025,dark)
    box(rig,.04,.16,.824,.52,.046,.07,.018,brass)
    // Brass measurement grid etched into the front of the cutting mat.
    const marks:number[][]=[];for(let i=0;i<20;i++)marks.push([-1.95+i*.14,.507,.58,.006,.007,i%5===0?.085:.044,0])
    inst(rig,new THREE.BoxGeometry(1,1,1),cream,marks)
    // Hero specimen: genuine three-layer leather card wallet with flap, cavity lip and hand-laced seam.
    const wallet=new THREE.Group();wallet.name='craft:stitched-wallet';wallet.position.set(-.72,.48,-.17);rig.add(wallet)
    box(wallet,0,.76,0,2.16,1.51,.18,.16,edge)
    box(wallet,0,.78,-.066,2.09,1.48,.10,.15,leather)
    box(wallet,0,.77,.045,1.97,1.39,.08,.14,lining)
    const pocket=new THREE.Shape()
    pocket.moveTo(-.99,.085);pocket.quadraticCurveTo(-1.04,.085,-1.04,.22)
    pocket.lineTo(-1.04,.71);pocket.quadraticCurveTo(-1.04,.86,-.91,.92)
    pocket.quadraticCurveTo(0,.58,.91,.92);pocket.quadraticCurveTo(1.04,.86,1.04,.71)
    pocket.lineTo(1.04,.22);pocket.quadraticCurveTo(1.04,.085,.99,.085);pocket.closePath()
    mesh(wallet,new THREE.ExtrudeGeometry(pocket,{depth:.082,bevelEnabled:true,bevelSize:.024,bevelThickness:.015,bevelSegments:bevel,curveSegments:seg}),leather,0,.06,.095)
    // Hand stitches sit proud from the pocket surface, with darker stitch holes below.
    const stitches:number[][]=[],holes:number[][]=[]
    for(let i=0;i<17;i++){const x=-.87+i*.109;stitches.push([x,.227,.205,.075,.026,.025,.29]);holes.push([x,.227,.197,.063,.049,.017,0])}
    for(let i=1;i<=6;i++)for(const s of [-1,1]){const x=s*.905,y=.24+i*.100;stitches.push([x,y,.205,.070,.025,.025,s*.97]);holes.push([x,y,.197,.043,.058,.017,0])}
    inst(wallet,new THREE.BoxGeometry(1,1,1),dark,holes)
    inst(wallet,new RoundedBoxGeometry(1,1,1,1,.24),cream,stitches)
    box(wallet,-.10,1.25,.036,1.4,.46,.046,.06,tan) // tucked swatch protruding from the pocket
    box(wallet,-.10,1.43,.065,1.02,.023,.011,.006,brass)
    // Mini wooden screw clamp, with a real threaded helix and opposing rounded jaws.
    const clamp=new THREE.Group();clamp.position.set(-2.20,.48,-.12);rig.add(clamp)
    const clampShape=new THREE.Shape();clampShape.moveTo(-.22,0);clampShape.lineTo(-.22,1.24);clampShape.quadraticCurveTo(-.23,1.38,-.08,1.38);clampShape.lineTo(.41,1.38);clampShape.lineTo(.41,1.19);clampShape.lineTo(-.01,1.19);clampShape.lineTo(-.01,.15);clampShape.lineTo(.41,.15);clampShape.lineTo(.41,0);clampShape.closePath()
    mesh(clamp,new THREE.ExtrudeGeometry(clampShape,{depth:.16,bevelEnabled:true,bevelThickness:.018,bevelSize:.018,bevelSegments:bevel,curveSegments:8}),metal,0,0,-.08)
    box(clamp,.36,.19,0,.24,.07,.27,.02,rubber);box(clamp,.36,.89,0,.24,.08,.27,.02,rubber)
    const screw=cyl(clamp,.36,1.12,0,.046,.49,brass)
    const helixPts:THREE.Vector3[]=[]
    for(let j=0;j<=64;j++){const q=j/64,angle=q*12*Math.PI;helixPts.push(new THREE.Vector3(.36+.058*Math.cos(angle),.885+q*.48,.058*Math.sin(angle)))}
    mesh(clamp,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts),ctx.mobile?48:80,.012,5,false),metal)
    cyl(clamp,.36,1.39,0,.073,.105,brass)
    cyl(clamp,.36,1.45,0,.036,.38,brass).rotation.z=Math.PI/2
    // Spool stand and actual wound thread barrel, with separate moving supply reel.
    const spindle=new THREE.Group();spindle.name='craft:spindle';spindle.position.set(1.15,.48,-.24);rig.add(spindle)
    box(spindle,0,.07,0,.76,.14,.51,.045,wood)
    cyl(spindle,0,.33,0,.048,.55,metal)
    const spool=new THREE.Group();spool.name='craft:spool';spool.position.y=.40;spindle.add(spool)
    cyl(spool,0,0,0,.237,.36,cream)
    cyl(spool,0,-.207,0,.30,.064,wood);cyl(spool,0,.207,0,.30,.064,wood)
    const woundPts:THREE.Vector3[]=[]
    for(let j=0;j<=144;j++){const q=j/144,angle=q*32*Math.PI;woundPts.push(new THREE.Vector3(.245*Math.cos(angle),-.168+q*.336,.245*Math.sin(angle)))}
    mesh(spool,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(woundPts),ctx.mobile?96:160,.014,5,false),dark)
    box(spool,0,.00,.25,.14,.15,.024,.017,tan)
    // A rounded wooden burnisher with annular grooves, a calibrated metal rule, and stacked leather samples.
    const burnisher=new THREE.Group();burnisher.position.set(.72,.52,.58);burnisher.rotation.z=Math.PI/2;rig.add(burnisher)
    mesh(burnisher,new THREE.LatheGeometry([new THREE.Vector2(0,-.49),new THREE.Vector2(.07,-.45),new THREE.Vector2(.10,-.30),new THREE.Vector2(.095,-.19),new THREE.Vector2(.055,-.15),new THREE.Vector2(.105,-.09),new THREE.Vector2(.058,-.025),new THREE.Vector2(.11,.04),new THREE.Vector2(.075,.12),new THREE.Vector2(.095,.30),new THREE.Vector2(.07,.45),new THREE.Vector2(0,.51)],seg),wood)
    box(rig,1.74,.52,.62,1.05,.036,.19,.015,brass)
    const ticks:number[][]=[];for(let i=0;i<14;i++)ticks.push([1.27+i*.071,.545,.62,.009,.007,i%5===0?.115:.06,0])
    inst(rig,new THREE.BoxGeometry(1,1,1),dark,ticks)
    const samples=new THREE.Group();samples.position.set(2.00,.48,-.27);rig.add(samples)
    const colors=[tan,teal,wine,dark]
    for(let i=0;i<4;i++){
      const patch=new THREE.Group();patch.position.set(0,.06+i*.048,.025*i);patch.rotation.z=(i-1.5)*.12;samples.add(patch)
      box(patch,0,.05,0,.65,.085,.57,.026,colors[i])
      box(patch,0,.095,.16,.46,.012,.024,.005,cream)
    }
    // Moving thread guide gives the reel a convincing winding purpose without sharp action.
    const guide=new THREE.Group();guide.name='craft:thread-guide';spindle.add(guide)
    mesh(guide,new THREE.TorusGeometry(.068,.018,6,seg),brass,0,0,0)
    box(guide,.10,0,-.02,.18,.045,.045,.012,wood)
    const scale=Math.min(w/5.85,h/2.55)
    group.scale.set(scale,scale,Math.min(scale,.57))
    group.position.set((minX+maxX)/2,(minY+maxY)/2-1.16*scale,.53)
    const phase=(ctx.seed>>>0)%4093/4093
    function update({time,motion}:AssetFrame){
      const active=motion&&Number.isFinite(time)
      const cycle=active?((time/7.8+phase)%1+1)%1:.25
      const theta=cycle*Math.PI*2
      spool.rotation.y=active?theta*2:Math.PI
      guide.position.set(Math.cos(theta)*.10+.34,.4+Math.sin(theta)*.14,.27)
      screw.rotation.y=active?theta:0
      samples.rotation.y=active?.06*Math.sin(theta):0
    }
    update({time:0,delta:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset
export default craft

