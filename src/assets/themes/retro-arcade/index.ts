import {createFront} from './front.ts'
import * as THREE from 'three'
import type { ThemeAsset } from '../../contract'

/** Original "Orbit Loom" machine: a tiny e-sports museum diorama, not a
 * replica of any game or commercial arcade machine. */
const theme:ThemeAsset={
  kind:'theme',id:'retro-arcade',title:'Retro Arcade',
  create(ctx){
 if(ctx.mode==='front')return createFront(ctx)
    const group=new THREE.Group(), stage=new THREE.Group()
    group.name='retro-arcade'
    const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
    if(!(w>0&&h>0))return {group,update(){}}
    stage.scale.setScalar(Math.min(w/6.5,h/3.15))
    stage.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2,.28)
    group.add(stage)
    const mat=(color:number,metalness=0,roughness=.5)=>new THREE.MeshStandardMaterial({color,metalness,roughness})
    const burgundy=mat(0x703d62,.08,.44),dark=mat(0x243041,.12,.52),trim=mat(0xa5b1ad,.69,.26),mint=mat(0x69cabe,.1,.43),cream=mat(0xead4ad,.02,.53)
    const rubber=mat(0x20232f,.04,.82),rose=mat(0xdb6685,.15,.34),gold=mat(0xcfa86c,.66,.32)
    const glowing=new THREE.MeshStandardMaterial({color:0x6ccebe,emissive:0x398d89,emissiveIntensity:.55,roughness:.5})
    const unit=new THREE.BoxGeometry(1,1,1)
    const n=(name:string)=>'retro-arcade:'+name
    function mesh(parent:THREE.Group,name:string,geo:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0){
      const a=new THREE.Mesh(geo,m);a.name=n(name);a.position.set(x,y,z);a.castShadow=true;a.receiveShadow=true;parent.add(a);return a
    }
    function box(parent:THREE.Group,name:string,m:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number){
      const a=mesh(parent,name,unit,m,x,y,z);a.scale.set(sx,sy,sz);return a
    }
    function disk(parent:THREE.Group,name:string,m:THREE.Material,x:number,y:number,z:number,r:number,d:number){
      return mesh(parent,name,new THREE.CylinderGeometry(r,r,d,ctx.mobile?12:24),m,x,y,z)
    }
    function section(name:string,x=0,y=0,z=0,parent=stage){const g=new THREE.Group();g.name=n(name);g.position.set(x,y,z);parent.add(g);return g}
    // Carpet woven with original abstract repeated angular flecks.
    const size=ctx.mobile?64:128, carpetBytes=new Uint8Array(size*size*4),seed=ctx.seed>>>0
    function hash(x:number,y:number){let z=(Math.imul(x+1,374761393)^Math.imul(y+7,668265263)^seed)>>>0;z=Math.imul(z^(z>>>13),1274126177);return ((z^(z>>>16))>>>0)/4294967295}
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=(y*size+x)*4,u=x/size,v=y/size
      const dx=((u*5+Math.floor(v*4)*.5)%1)-.5,dy=(v*4%1)-.5
      const diamond=Math.abs(dx)+Math.abs(dy)*.9<.15
      const fleck=Math.abs(dx+dy*.8)<.025&&Math.abs(dy)<.24
      const noise=(hash(x,y)-.5)*12
      const c=diamond?[130,88,112]:fleck?[93,144,139]:[48,51,68]
      carpetBytes[i]=c[0]!+noise;carpetBytes[i+1]=c[1]!+noise;carpetBytes[i+2]=c[2]!+noise;carpetBytes[i+3]=255
    }
    const carpetMap=new THREE.DataTexture(carpetBytes,size,size,THREE.RGBAFormat)
    carpetMap.name=n('procedural-carpet');carpetMap.colorSpace=THREE.SRGBColorSpace;carpetMap.magFilter=THREE.LinearFilter;carpetMap.minFilter=THREE.LinearFilter;carpetMap.needsUpdate=true
    const carpet=new THREE.MeshStandardMaterial({map:carpetMap,roughness:.98})
    box(stage,'stage-rim',dark,0,-1.47,.14,6.1,.11,1.25)
    box(stage,'carpet',carpet,0,-1.39,.19,5.99,.09,1.19)
    // Genuine shaped sides, not stacked rectangle silhouette. Shape x is depth,
    // y is height; rotate extrusion to place its depth across cabinet width.
    const cabinet=section('cabinet',.06,-.04,.1);cabinet.rotation.y=-.13
    const sideShape=new THREE.Shape()
    const profile=[[-.44,-1.30],[.46,-1.30],[.46,-.15],[.78,-.04],[.78,.14],[.39,.22],[.32,1.07],[.47,1.14],[.47,1.36],[-.44,1.36],[-.48,1.22],[-.48,-1.17]]
    sideShape.moveTo(profile[0]![0]!,profile[0]![1]!)
    for(const p of profile.slice(1))sideShape.lineTo(p[0]!,p[1]!)
    sideShape.closePath()
    function cabinetGeo(width:number,bevel:number){
      const g=new THREE.ExtrudeGeometry(sideShape,{depth:width,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:ctx.mobile?1:2,curveSegments:3,steps:1})
      g.translate(0,0,-width/2);g.rotateY(-Math.PI/2);return g
    }
    mesh(cabinet,'cabinet-shaped-case',cabinetGeo(1.86,.036),dark)
    mesh(cabinet,'left-side-cladding',cabinetGeo(.065,.027),burgundy,-.93,0,0)
    mesh(cabinet,'right-side-cladding',cabinetGeo(.065,.027),burgundy,.93,0,0)
    box(cabinet,'header-trim',trim,0,1.335,.49,1.76,.07,.07)
    box(cabinet,'marquee',cream,0,1.18,.485,1.72,.21,.07)
    // Marquee wordmark deliberately abstract and original: three diagonal
    // staggered mint lozenges and a coral orbit glyph, no commercial name.
    const marqueeMarks=new THREE.InstancedMesh(unit,glowing,3)
    marqueeMarks.name=n('marquee-marks');cabinet.add(marqueeMarks)
    const tmp=new THREE.Object3D()
    for(let i=0;i<3;i++){tmp.position.set(-.41+i*.29,1.18,.53);tmp.rotation.set(0,0,-.38);tmp.scale.set(.19,.09,.023);tmp.updateMatrix();marqueeMarks.setMatrixAt(i,tmp.matrix)}
    marqueeMarks.instanceMatrix.needsUpdate=true
    const orbit=mesh(cabinet,'marquee-orbit',new THREE.TorusGeometry(.071,.017,6,ctx.mobile?16:24),rose,.48,1.18,.54);orbit.scale.x=1.55;orbit.rotation.z=.45
    // Sloped actual CRT front assembly with sculpted glass and bezel.
    const crt=section('crt-assembly',0,.69,.394,cabinet)
    crt.rotation.x=-.081
    box(crt,'crt-bezel',rubber,0,0,0,1.73,1.02,.09)
    box(crt,'bezel-lip',trim,0,0,.058,1.61,.91,.035)
    const sw=80,sh=52,screenBytes=new Uint8Array(sw*sh*4)
    const screenMap=new THREE.DataTexture(screenBytes,sw,sh,THREE.RGBAFormat)
    screenMap.name=n('orbit-loom-pixels');screenMap.colorSpace=THREE.SRGBColorSpace
    screenMap.magFilter=THREE.NearestFilter;screenMap.minFilter=THREE.NearestFilter;screenMap.needsUpdate=true
    // Mesh physical front has rounded-off corners, real convex curvature and
    // grazing material reflections, with emissive low-brightness pixels.
    const sx=ctx.mobile?18:30,sy=ctx.mobile?12:20,positions:number[]=[],uv:number[]=[],indices:number[]=[]
    for(let j=0;j<=sy;j++)for(let i=0;i<=sx;i++){
      const u=i/sx,v=j/sy,px=2*u-1,py=2*v-1
      const xx=px*.745*(1-.06*Math.pow(Math.abs(py),8)),yy=py*.405*(1-.09*Math.pow(Math.abs(px),8))
      const zz=.087+.061*(1-px*px)*(1-py*py)
      positions.push(xx,yy,zz);uv.push(u,v)
    }
    for(let j=0;j<sy;j++)for(let i=0;i<sx;i++){
      const a=j*(sx+1)+i,b=a+1,c=a+sx+1,d=c+1
      indices.push(a,b,d,a,d,c)
    }
    const glassGeo=new THREE.BufferGeometry();glassGeo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));glassGeo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));glassGeo.setIndex(indices);glassGeo.computeVertexNormals()
    const crtMaterial=new THREE.MeshPhysicalMaterial({map:screenMap,emissiveMap:screenMap,emissive:0xffffff,emissiveIntensity:.47,roughness:.27,metalness:0,clearcoat:.58,clearcoatRoughness:.16})
    const screen=mesh(crt,'curved-crt-glass',glassGeo,crtMaterial);screen.castShadow=false
    // Original pixel puzzle "Orbit Loom": a little coral shuttle follows a
    // stepped diamond route among minted circuit tiles, no classic game IP.
    function pixel(x:number,y:number,color:readonly number[]){
      if(x<0||x>=sw||y<0||y>=sh)return
      const i=(y*sw+x)*4;screenBytes[i]=color[0]!;screenBytes[i+1]=color[1]!;screenBytes[i+2]=color[2]!;screenBytes[i+3]=255
    }
    function rect(x:number,y:number,ww:number,hh:number,c:readonly number[]){for(let dy=0;dy<hh;dy++)for(let dx=0;dx<ww;dx++)pixel(x+dx,y+dy,c)}
    let lastStep=-1
    const path=[[12,13],[20,13],[28,13],[36,13],[36,21],[44,21],[52,21],[52,29],[60,29],[60,37],[52,37],[44,37],[44,29],[36,29],[28,29],[28,21],[20,21],[12,21]]
    function draw(step:number){
      if(step===lastStep)return;lastStep=step
      for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){
        const grid=x%8===4||y%8===5
        const line=y%2===0?0:3
        pixel(x,y,grid?[40-line,75-line,80-line]:[13-line,32-line,40-line])
      }
      // Dialect of connected circuit paths and quiet status indicators.
      for(let i=0;i<path.length;i++){const [x,y]=path[i]!;rect(x-2,y-2,5,5,i===step?[114,165,148]:[31,88,87]);rect(x-1,y-1,3,3,[65,121,114])}
      for(let x=8;x<72;x+=8)rect(x,46,4,2,[96,162,150])
      for(let k=0;k<3;k++)rect(4+k*5,4,3,3,[204,160,109])
      // Compass-style diamond goal; fixed color, no flashing.
      for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++)if(Math.abs(dx)+Math.abs(dy)===4)pixel(69+dx,10+dy,[189,159,105])
      const [px,py]=path[step]!
      rect(px-2,py,5,2,[226,142,154]);rect(px-1,py-1,3,4,[233,183,165])
      pixel(px,py+1,[255,233,199]);screenMap.needsUpdate=true
    }
    // Controls, visible grille slots and coin mechanism.
    const deck=section('control-deck',0,.02,.63,cabinet);deck.rotation.x=-.11
    box(deck,'deck-shell',burgundy,0,0,0,1.78,.19,.48)
    box(deck,'deck-trim',cream,0,.108,.015,1.65,.028,.424)
    const joystick=section('joystick',-.46,.16,.035,deck)
    disk(joystick,'joystick-boot',rubber,0,-.025,0,.12,.045)
    const stick=section('joystick-pivot',0,0,0,joystick)
    disk(stick,'joystick-shaft',trim,0,.100,0,.028,.20)
    mesh(stick,'joystick-ball',new THREE.SphereGeometry(.086,ctx.mobile?12:24,ctx.mobile?8:16),rose,0,.205,0)
    const buttons:THREE.Mesh[]=[]
    for(let i=0;i<3;i++){
      const x=.13+i*.19
      disk(deck,'button-retainer-'+i,trim,x,.131,-.035,.067,.026)
      buttons.push(disk(deck,'mechanical-button-'+i,i===1?rose:mint,x,.155,-.035,.05,.039))
    }
    box(cabinet,'coin-door',rubber,0,-.54,.491,.68,.47,.072)
    box(cabinet,'coin-door-trim',trim,0,-.54,.536,.54,.35,.016)
    box(cabinet,'coin-door-recess',dark,0,-.54,.55,.48,.29,.02)
    box(cabinet,'coin-slot',gold,-.08,-.455,.571,.16,.029,.023)
    box(cabinet,'coin-return',rubber,.11,-.605,.571,.17,.085,.026)
    const slots=new THREE.InstancedMesh(unit,rubber,6);slots.name=n('speaker-grille');cabinet.add(slots)
    for(let i=0;i<6;i++){tmp.position.set((i-2.5)*.19,-.205,.50);tmp.rotation.set(0,0,0);tmp.scale.set(.12,.038,.030);tmp.updateMatrix();slots.setMatrixAt(i,tmp.matrix)}slots.instanceMatrix.needsUpdate=true
    box(cabinet,'toe-kick',rubber,0,-1.215,.495,1.70,.13,.06)
    box(cabinet,'side-edge-neon',glowing,-.84,-.93,.519,.026,.46,.028)
    box(cabinet,'side-edge-neon2',glowing,.84,-.93,.519,.026,.46,.028)
    // Tiny matching stool and a sculpted coin token on a short pedestal.
    const stool=section('stool',-1.91,-1.35,.4)
    disk(stool,'stool-base',trim,0,.055,0,.32,.11)
    disk(stool,'stool-stem',trim,0,.34,0,.052,.55)
    disk(stool,'stool-cushion',rose,0,.67,0,.31,.17)
    const tokenStand=section('token-display',1.95,-1.34,.37)
    disk(tokenStand,'token-base',dark,0,.08,0,.34,.15)
    disk(tokenStand,'token-post',trim,0,.35,0,.037,.49)
    const token=mesh(tokenStand,'original-token',new THREE.CylinderGeometry(.25,.25,.055,ctx.mobile?20:36),gold,0,.78,0);token.rotation.x=Math.PI/2
    const rim=mesh(tokenStand,'token-rim',new THREE.TorusGeometry(.207,.013,6,ctx.mobile?16:32),cream,0,.78,.036);rim.rotation.y=.0
    box(tokenStand,'token-emblem',burgundy,0,.78,.046,.10,.12,.014).rotation.z=Math.PI/4
    let last=0
    const phase=(seed%599)*.01
    function update(frame:{time:number;delta:number;motion:boolean}){
      if(!frame.motion||!Number.isFinite(frame.time))return
      last=frame.time
      const step=((Math.floor((last+phase)*1.9)%path.length)+path.length)%path.length
      draw(step)
      stick.rotation.z=.19*Math.sin(.78*(last+phase));stick.rotation.x=.10*Math.cos(.78*(last+phase))
      buttons.forEach((b,i)=>{b.position.y=.155-.012*(.5+.5*Math.sin((last+phase)*1.4+i*1.2))})
    }
    update({time:0,delta:0,motion:true})
    return {group,update}
  }
}
export default theme
