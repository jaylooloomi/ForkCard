import {createFront} from './front.ts'
import * as THREE from 'three'
import type {AssetFrame,ThemeAsset} from '../../contract'
const tau=Math.PI*2
const rnd=(i:number,s:number)=>{let v=Math.sin((i+1)*127.13+(s>>>0)*.01371+41.21)*43758.5453;return v-Math.floor(v)}
type Cell={x:number;y:number;z:number;w:number;h:number;d:number}
function wetPavement(seed:number,n:number){
  const color=new Uint8Array(n*n*4),rough=new Uint8Array(n*n*4),height=new Uint8Array(n*n*4)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,u=x/n*12,v=y/n*8,row=Math.floor(v),a=u+(row%2)*.5,cell=Math.floor(a)+row*13
    const g=Math.min(a-Math.floor(a),1-a+Math.floor(a),v-row,1-v+row),m=THREE.MathUtils.smoothstep(g,.018,.062)
    const noise=rnd(i,seed+41),tile=rnd(cell,seed),wet=THREE.MathUtils.smoothstep(Math.sin(x*.10+Math.sin(y*.12)*1.3)+Math.sin(y*.074),-.4,.9)
    const k=(.67+.25*tile+.08*noise)*(.96-.13*wet)*(.56+.44*m)
    color.set([55*k,67*k,82*k,255],i*4)
    const r=190-118*wet+19*(1-m);rough.set([r,r,r,255],i*4)
    const h=80+108*m+15*noise;height.set([h,h,h,255],i*4)
  }
  function map(data:Uint8Array,name:string,srgb=false){const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat); t.name=name;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
  return {map:map(color,'cyberpunk:wet-paver-color',true),roughnessMap:map(rough,'cyberpunk:wet-paver-roughness'),bumpMap:map(height,'cyberpunk:wet-paver-relief')}
}
/** Faceted tapered slab exposes wet pavement to the near-frontal card camera. */
function pavementGeometry(){
 const p=[-2.65,.15,.88,2.65,.15,.88,-2.65,.43,-.85,2.65,.43,-.85,-2.65,.04,.88,2.65,.04,.88,-2.65,.13,-.85,2.65,.13,-.85]
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,0,1,1,1,0,0,1,0,0,1,1,1],2));g.setIndex([0,1,2,1,3,2,4,6,5,5,6,7,0,4,1,1,4,5,2,3,6,3,7,6,0,2,4,2,6,4,1,5,3,3,5,7]);g.computeVertexNormals();return g
}
const asset={
 kind:'theme',id:'cyberpunk',title:'Cyberpunk',
 create(ctx){
 if(ctx.mode==='front')return createFront(ctx)
  const group=new THREE.Group();group.name='theme:cyberpunk'
  const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
  if(!(w>0&&h>0&&[minX,maxX,minY,maxY,w,h].every(Number.isFinite)))return{group,update(){}}
  const rig=new THREE.Group();rig.name='cyberpunk:street';group.add(rig)
  const mat=(color:number,roughness=.65,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
  const base=mat(0x26333c,.66,.32),wall=mat(0x485460,.74,.2),steel=mat(0x1c3038,.42,.46),trim=mat(0x80969b,.48,.55),warm=mat(0x786e69,.8),glass=new THREE.MeshPhysicalMaterial({color:0x436577,roughness:.24,metalness:.32,clearcoat:.6})
  const emissive=(color:number,i=.52)=>new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:i,roughness:.36,metalness:.11})
  const cyan=emissive(0x79dbe1),pink=emissive(0xd58da8,.48),amber=emissive(0xffc184,.50),white=emissive(0xd9ecd7,.28)
  const asphalt=new THREE.MeshPhysicalMaterial({color:0xffffff,...wetPavement(ctx.seed,ctx.mobile?96:160),roughness:.89,bumpScale:.024,metalness:.13,clearcoat:.8,clearcoatRoughness:.22})
  const unit=new THREE.BoxGeometry(1,1,1)
  const boxes=new Map<THREE.Material,Cell[]>()
  function block(m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number){let list=boxes.get(m);if(!list){list=[];boxes.set(m,list)}list.push({x,y,z,w,h,d})}
  function mesh(p:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0,n=''){
    const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;if(n)o.name='cyberpunk:'+n;p.add(o);return o
  }
  function box(p:THREE.Object3D,m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number,n=''){const o=mesh(p,unit,m,x,y,z,n);o.scale.set(w,h,d);return o}
  mesh(rig,pavementGeometry(),asphalt,0,0,0,'rain-slick-pavement')
  block(base,0,.065,0,5.4,.13,1.88)
  // Stepped streets: structurally detailed storefront bays, service vents and overhanging roof ledges.
  const buildings=[{x:-1.9,w:1.24,h:2.35,d:.82},{x:-.77,w:.91,h:2.80,d:.65},{x:.18,w:.82,h:1.99,d:.67},{x:1.07,w:.95,h:2.60,d:.7},{x:2.04,w:1.01,h:2.16,d:.82}]
  const windows:Array<Cell & {tone:number}>=[]
  for(let bi=0;bi<buildings.length;bi++){
    const b=buildings[bi],z=-.60,front=z+b.d/2
    block(bi%2?wall:steel,b.x,.39+b.h/2,z,b.w,b.h,b.d)
    block(base,b.x,b.h+.44,z,b.w+.08,.13,b.d+.12)
    block(trim,b.x,b.h+.53,z,b.w*.88,.07,b.d*.7)
    const tiers=Math.floor((b.h-.77)/.38),cols=bi%2?2:3
    for(let row=0;row<tiers;row++){
      const y=1.24+row*.38
      block(base,b.x,y-.14,front+.017,b.w*.95,.053,.09)
      for(let j=0;j<cols;j++){
        const x=b.x-b.w*.5+(j+.5)*b.w/cols
        block(steel,x,y,front+.015,b.w/cols*.78,.255,.072)
        windows.push({x,y,z:front+.055,w:b.w/cols*.62,h:.208,d:.018,tone:rnd((bi+1)*100+row*11+j,ctx.seed)})
      }
      if(row%2===0)block(trim,b.x+b.w*.45,y,front+.068,.038,.31,.05)
    }
    block(base,b.x,.78,front+.04,b.w*.91,.66,.12)
    block(glass,b.x-b.w*.16,.78,front+.112,b.w*.49,.47,.025)
    block(glass,b.x+b.w*.29,.78,front+.112,b.w*.25,.47,.025)
    block(trim,b.x+b.w*.12,.80,front+.14,.025,.49,.04)
    block(warm,b.x,.48,front+.14,b.w*.94,.063,.29)
    block(steel,b.x,1.10,front+.13,b.w*.96,.10,.28)
    // Functional-looking AC louver arrays and utility conduit.
    block(base,b.x+b.w*.34,1.50,front+.10,.19,.25,.18)
    for(let q=0;q<4;q++)block(trim,b.x+b.w*.34,1.414+q*.047,front+.201,.15,.017,.018)
    block(trim,b.x-b.w*.46,1.29,front+.08,.032,1.7,.035)
    if(bi%2===1){block(base,b.x+.13,b.h+.71,z,.30,.29,.35);block(trim,b.x+.13,b.h+.90,z,.016,.16,.02)}
  }
  // Three abstract, original graphic sign systems instead of lettering or commercial brands.
  const signs=[{x:-1.87,y:1.08,z:.105,m:cyan,code:0},{x:-.70,y:2.27,z:-.18,m:pink,code:1},{x:1.88,y:1.12,z:.105,m:amber,code:2}]
  function sign(s:typeof signs[number]){
    block(base,s.x,s.y,s.z,.77,.29,.12)
    block(s.m,s.x,s.y+.115,s.z+.076,.70,.024,.027);block(s.m,s.x,s.y-.115,s.z+.076,.70,.024,.027)
    for(let i=0;i<4;i++){
      const x=s.x-.255+i*.17
      if((i+s.code)%2===0){block(s.m,x,s.y,s.z+.081,.092,.077,.024);block(base,x,s.y,s.z+.1,.045,.035,.024)}
      else{block(s.m,x-.023,s.y,s.z+.081,.024,.13,.022);block(s.m,x+.031,s.y+.037,s.z+.081,.075,.024,.023)}
    }
  }
  signs.forEach(sign)
  // Rooftop ductwork and edge rails; rain-slick cyan/rose coloured inlaid lane strips read as reflections.
  block(trim,-2.20,2.99,-.65,.82,.045,.39);block(base,-2.20,2.91,-.66,.62,.11,.33)
  block(trim,.99,3.19,-.70,.48,.085,.18)
  for(let i=0;i<8;i++){
    const x=-2.23+i*.63;block(steel,x,.31,.52,.41,.026,.16)
    block(i%3===1?pink:i%3===2?amber:cyan,x,.307,.63,.16,.024,.028)
  }
  for(let i=0;i<3;i++){
    const x=-1.52+i*1.55;block(steel,x,.78,.33,.045,.82,.05);block(trim,x,.38,.33,.13,.05,.13);block(cyan,x,.94,.33,.085,.048,.078)
  }
  const rng=rnd(111,ctx.seed)
  const winSets=[[],[],[]] as Cell[][]
  windows.forEach(c=>winSets[c.tone<.35?0:c.tone<.78?1:2].push(c))
  const dummy=new THREE.Object3D()
  function instances(m:THREE.Material,cells:Cell[],n:string){if(!cells.length)return
    const out=new THREE.InstancedMesh(unit,m,cells.length);out.name='cyberpunk:'+n;rig.add(out);out.castShadow=true;out.receiveShadow=true
    cells.forEach((c,i)=>{dummy.position.set(c.x,c.y,c.z);dummy.scale.set(c.w,c.h,c.d);dummy.rotation.set(0,0,0);dummy.updateMatrix();out.setMatrixAt(i,dummy.matrix)})
    out.instanceMatrix.needsUpdate=true;out.computeBoundingBox();out.computeBoundingSphere()
  }
  let facadeIndex=0;boxes.forEach((list,m)=>instances(m,list,'facade-'+facadeIndex++))
  winSets.forEach((cells,i)=>instances([glass,white,amber][i],cells,'window-bank-'+i))
  // Mini autonomous courier with articulated shoulders, hip joints, optical visor and payload.
  const bot=new THREE.Group();bot.name='cyberpunk:courier';rig.add(bot);bot.scale.setScalar(.87)
  const shell=mat(0xccc7b6,.44,.22),joint=mat(0x273841,.64,.34),pack=mat(0xbd7965,.49,.16)
  const sphere=new THREE.SphereGeometry(1,ctx.mobile?12:20,ctx.mobile?8:14)
  function ell(p:THREE.Object3D,m:THREE.Material,x:number,y:number,z:number,rx:number,ry:number,rz:number,n=''){const o=mesh(p,sphere,m,x,y,z,n);o.scale.set(rx,ry,rz);return o}
  ell(bot,shell,0,.64,0,.19,.20,.13,'courier-torso');box(bot,steel,0,.66,.115,.19,.115,.025,'courier-chest')
  ell(bot,shell,0,.91,0,.155,.14,.136,'courier-head');box(bot,base,0,.91,.129,.195,.10,.024,'courier-visor')
  box(bot,cyan,-.055,.916,.149,.055,.025,.015);box(bot,cyan,.055,.916,.149,.055,.025,.015)
  box(bot,pack,0,.56,-.14,.24,.22,.11,'courier-cargo')
  const pivots:THREE.Group[]=[]
  for(const side of [-1,1]){
    const arm=new THREE.Group();arm.name='cyberpunk:arm-'+side;arm.position.set(side*.20,.72,0);bot.add(arm)
    ell(arm,joint,0,0,0,.063,.063,.065);ell(arm,shell,0,-.11,0,.053,.12,.055);ell(arm,joint,0,-.23,.012,.051,.056,.049)
    const leg=new THREE.Group();leg.name='cyberpunk:leg-'+side;leg.position.set(side*.10,.43,0);bot.add(leg)
    ell(leg,joint,0,0,0,.07,.07,.063);ell(leg,shell,0,-.14,0,.063,.139,.065)
    box(leg,steel,0,-.30,.049,.13,.085,.19,'courier-foot')
    pivots.push(arm,leg)
  }
  // Short narrow atmospheric raindrop streaks tucked entirely behind the buildings' silhouette.
  const rainCount=ctx.mobile?20:32,dropGeom=new THREE.BoxGeometry(.012,.105,.010),dropM=new THREE.MeshStandardMaterial({color:0xa2d6ee,transparent:true,opacity:.26,depthWrite:false,roughness:.6})
  const rain=new THREE.InstancedMesh(dropGeom,dropM,rainCount);rain.name='cyberpunk:fine-rain';rig.add(rain);rain.frustumCulled=false
  const s=.88*Math.min(w/5.64,h/3.79);group.scale.set(s,s,Math.min(s,.43));group.position.set((minX+maxX)/2,(minY+maxY)/2-1.74*s,.58)
  function update(f:AssetFrame){
    const t=f.motion&&Number.isFinite(f.time)?f.time:0,phase=t*2.8+rng*tau
    bot.position.set(.88*Math.sin(t*.43+rng*tau),.214+.022*Math.abs(Math.sin(phase)),.78)
    bot.rotation.y=.18*Math.cos(t*.43+rng*tau)
    for(let j=0;j<2;j++){const p=phase+j*Math.PI;pivots[j*2].rotation.x=.29*Math.sin(p);pivots[j*2+1].rotation.x=-.30*Math.sin(p)}
    for(let i=0;i<rainCount;i++){
      const lane=rnd(i+901,ctx.seed),q=rnd(i+1001,ctx.seed),k=(q-(.18+lane*.19)*t)%1,phase=k<0?k+1:k
      dummy.position.set((lane-.5)*5.02, .45+phase*2.78,-.92-rnd(i+501,ctx.seed)*.08)
      dummy.rotation.set(0,0,.15);dummy.scale.set(1,.65+.47*rnd(i+700,ctx.seed),1);dummy.updateMatrix();rain.setMatrixAt(i,dummy.matrix)
    }
    rain.instanceMatrix.needsUpdate=true;rain.computeBoundingBox();rain.computeBoundingSphere()
  }
  update({time:0,delta:0,motion:false});return{group,update}
 }
} satisfies ThemeAsset
export default asset
