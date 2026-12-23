import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

/** Original unbranded drafting-grid ink texture: even grid and thicker measure rules. */
function gridMap(mobile:boolean, seed:number){
  const w=mobile?256:512,h=mobile?192:384,data=new Uint8Array(w*h*4)
  const phase=(seed>>>0)%1009/1009*6.283
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const gx=Math.min(x% (w/16),w/16-x%(w/16)),gy=Math.min(y%(h/12),h/12-y%(h/12))
    const major=x%(w/4)<1.1||y%(h/3)<1.1
    const fine=gx<1.1||gy<1.1
    const grain=2.1*Math.sin(x*15.13+y*35.79+phase)+1.5*Math.cos(x*.027+y*.04+phase)
    const base=major?[155,173,169]:fine?[205,215,206]:[244,239,221]
    const i=(y*w+x)*4
    for(let c=0;c<3;c++)data[i+c]=Math.round(THREE.MathUtils.clamp(base[c]+grain,0,255))
    data[i+3]=255
  }
  const map=new THREE.DataTexture(data,w,h,THREE.RGBAFormat)
  map.colorSpace=THREE.SRGBColorSpace;map.minFilter=THREE.LinearFilter;map.magFilter=THREE.LinearFilter;map.needsUpdate=true;map.name='graphic-design:precision-grid'
  return map
}
function pulse(n:number){return n*n*(3-2*n)}
const graphicDesign={
  kind:'theme',id:'graphic-design',title:'Graphic Design',
  create(ctx){
    if(ctx.mode==='front')return createFront(ctx)
    const group=new THREE.Group();group.name='theme:graphic-design'
    const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
    if(!(w>0&&h>0&&Number.isFinite(w+h)))return {group,update(){}}
    const rig=new THREE.Group();group.add(rig)
    const seg=ctx.mobile?16:32, bevel=ctx.mobile?1:2
    const mat=(c:number,roughness=.72,metalness=0)=>new THREE.MeshStandardMaterial({color:c,roughness,metalness})
    const wood=mat(0xb69a73,.78),charcoal=mat(0x303b42,.72),cream=mat(0xf3e8cf,.82),ivory=mat(0xfaf1dd,.90),edge=mat(0xd4c6a9,.94)
    const cobalt=mat(0x23529a,.49),coral=mat(0xe66a39,.55),mint=mat(0x287e78,.53),gold=mat(0xd0a347,.65),alum=mat(0xadbec0,.42,.66)
    const mesh=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o
    }
    const box=(p:THREE.Group,x:number,y:number,z:number,a:number,b:number,c:number,r:number,m:THREE.Material)=>mesh(p,new RoundedBoxGeometry(a,b,c,bevel,r),m,x,y,z)
    const plane=(p:THREE.Group,x:number,y:number,z:number,a:number,b:number,m:THREE.Material)=>mesh(p,new THREE.PlaneGeometry(a,b),m,x,y,z)
    const inst=(p:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,coords:number[][])=>{
      const o=new THREE.InstancedMesh(g,m,coords.length),dummy=new THREE.Object3D()
      coords.forEach(([x,y,z,sx,sy,sz],i)=>{dummy.position.set(x,y,z);dummy.scale.set(sx??1,sy??1,sz??1);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)})
      o.instanceMatrix.needsUpdate=true;o.computeBoundingBox();o.receiveShadow=true;p.add(o);return o
    }
    const extrude=(s:THREE.Shape,depth=.12)=>new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.024,bevelThickness:.018,bevelSegments:bevel,curveSegments:seg})
    // Low profile designer table with a beveled graphite inset and a light edge.
    box(rig,0,.09,0,5.26,.18,1.55,.047,wood)
    box(rig,0,.20,0,5.18,.11,1.47,.035,charcoal)
    box(rig,0,.12,.767,5.04,.028,.018,.007,alum)
    // Drafting board uses a generated measured grid, raised aluminum frame and
    // corner clamps; separate typography specimens slide and snap into alignment.
    const board=new THREE.Group();board.position.set(-.92,.31,-.32);rig.add(board)
    box(board,0,.96,-.055,2.85,1.95,.20,.045,alum)
    box(board,0,.96,.065,2.76,1.86,.06,.018,cream)
    const page=new THREE.MeshStandardMaterial({color:0xffffff,map:gridMap(ctx.mobile,ctx.seed),roughness:.88})
    plane(board,0,.96,.098,2.60,1.70,page)
    const clamps: number[][]=[[-1.25,1.73,.123,1,1,1],[1.25,1.73,.123,1,1,1],[-1.25,.19,.123,1,1,1],[1.25,.19,.123,1,1,1]]
    inst(board,new THREE.BoxGeometry(.12,.19,.055),charcoal,clamps)
    // Modular geometric type specimen A: beveled triangular shape with real opening.
    const a=new THREE.Group();a.name='graphic-design:glyph-a';board.add(a)
    const ash=new THREE.Shape()
    ash.moveTo(-.37,0);ash.lineTo(-.10,.84);ash.lineTo(.10,.84);ash.lineTo(.37,0);ash.lineTo(.17,0);ash.lineTo(.11,.21);ash.lineTo(-.11,.21);ash.lineTo(-.17,0);ash.closePath()
    const ah=new THREE.Path();ah.moveTo(-.065,.40);ah.lineTo(.065,.40);ah.lineTo(0,.66);ah.closePath();ash.holes.push(ah)
    mesh(a,extrude(ash,.11),cobalt)
    // C specimen: open arc and geometric crossbar, not sourced from a font/logo.
    const c=new THREE.Group();c.name='graphic-design:glyph-c';board.add(c)
    const csh=new THREE.Shape(),outer=.39,inner=.22,lo=.30,hi=Math.PI*2-.30
    csh.absarc(0,.40,outer,lo,hi,false)
    csh.lineTo(inner*Math.cos(hi),.40+inner*Math.sin(hi))
    csh.absarc(0,.40,inner,hi,lo,true);csh.closePath()
    mesh(c,extrude(csh,.11),coral)
    const crossbar=box(c,.24,.40,.035,.30,.125,.14,.018,coral)
    // Independent mint modular dash/circle chip completes a geometric typeset.
    const dot=new THREE.Group();dot.name='graphic-design:glyph-chip';board.add(dot)
    box(dot,0,0,0,.44,.15,.14,.027,mint)
    mesh(dot,new THREE.CylinderGeometry(.10,.10,.11,seg),gold,.31,0,.023).rotation.x=Math.PI/2
    // Metallic calibrated composing ruler and carefully raised registration marks.
    box(board,0,.24,.138,2.20,.105,.07,.009,alum)
    const ticks:number[][]=[]
    for(let i=0;i<25;i++)ticks.push([-1.01+i*.084,.249+(i%5===0?0:.019),.18,.008,i%5===0?.064:.028,.01])
    inst(board,new THREE.BoxGeometry(1,1,1),charcoal,ticks)
    // Offset-printed abstract layout proof: stacked matte print stock and blocks.
    const proof=new THREE.Group();proof.position.set(1.52,.30,-.26);rig.add(proof)
    box(proof,0,.71,-.04,1.72,1.46,.15,.035,edge)
    box(proof,-.025,.74,.053,1.70,1.44,.045,.020,ivory)
    box(proof,-.015,.74,.083,1.58,1.32,.024,.006,cream)
    // Original asymmetrical layout: graphic bars, circles, a half-tone-like grid
    // of printed microdots and anonymous thin placeholder rule-lines.
    box(proof,-.44,1.05,.103,.48,.64,.024,.008,cobalt)
    mesh(proof,new THREE.CircleGeometry(.315,seg),new THREE.MeshStandardMaterial({color:0xe66a39,roughness:.88}),.25,.98,.115)
    box(proof,.43,.63,.105,.51,.17,.024,.007,mint)
    const rules:number[][]=[]
    for(let i=0;i<4;i++)rules.push([-.34,.48-i*.066,.104,.65-.08*(i%2),.018,.02])
    inst(proof,new THREE.BoxGeometry(1,1,1),charcoal,rules)
    const reg:number[][]=[]
    for(let y=0;y<3;y++)for(let x=0;x<4;x++)reg.push([.33+x*.07,.37+y*.07,.104,1,1,1])
    inst(proof,new THREE.CircleGeometry(.021,8),gold,reg)
    // Fan of chunky print-swatch samples, each with its own raised pigment chip.
    const swatches=new THREE.Group();swatches.name='graphic-design:swatches';swatches.position.set(1.50,.31,.47);rig.add(swatches)
    const swatchMats=[charcoal,cobalt,coral,mint,gold]
    for(let i=0;i<5;i++){
      const chip=new THREE.Group();chip.position.set(-.62+i*.29,.035+i*.017,.045*Math.sin(i));chip.rotation.z=(i-2)*.07;swatches.add(chip)
      box(chip,0,.07,0,.35,.12,.59,.017,ivory)
      box(chip,0,.142,-.035,.29,.035,.38,.007,swatchMats[i])
      box(chip,0,.137,.216,.21,.016,.04,.003,edge)
    }
    // Tiny stylus with anodized barrel and nib near tabletop foreground.
    const stylus=new THREE.Group();stylus.position.set(-1.17,.31,.56);stylus.rotation.z=Math.PI/2-.12;rig.add(stylus)
    mesh(stylus,new THREE.CylinderGeometry(.041,.041,.94,10),charcoal)
    mesh(stylus,new THREE.ConeGeometry(.041,.12,10),alum,0,.53,0)
    mesh(stylus,new THREE.CylinderGeometry(.047,.047,.11,10),mint,0,-.45,0)
    // Fit the whole scene safely to the caller's reserved artwork bounds.
    const scale=Math.min(w/5.65,h/2.88)
    group.scale.set(scale,scale,Math.min(scale,.53))
    group.position.set((minX+maxX)/2,(minY+maxY)/2-1.31*scale,.55)
    const phase=((ctx.seed>>>0)%1009)/1009
    function update({time,motion}:AssetFrame){
      const active=motion&&Number.isFinite(time)
      const cycle=active?((time/7.6+phase)%1+1)%1:.68
      // Deliberate eased snap, dwell on alignment, then gentle return.
      let snap=cycle<.26?pulse(cycle/.26):cycle<.77?1:1-pulse((cycle-.77)/.23)
      if(!active)snap=1
      a.position.set(-.73-.16*(1-snap),.68+.16*(1-snap),.13+.04*(1-snap))
      a.rotation.z=-.08*(1-snap)
      c.position.set(.24+.20*(1-snap),.68-.10*(1-snap),.13+.03*(1-snap))
      c.rotation.z=.10*(1-snap)
      dot.position.set(-.18,.49+.11*(1-snap),.15)
      swatches.rotation.y=active?.08*Math.sin(2*Math.PI*cycle):0
      crossbar.visible=true
    }
    update({time:0,delta:0,motion:false});return {group,update}
  }
} satisfies ThemeAsset
export default graphicDesign
