import { frontC } from "../front-c.ts"
import * as THREE from 'three'
import type { ThemeAsset } from '../../contract'

/** Original mini "Nocturne Pavilion": geometric architecture, not a recreation of a landmark. */
const theme:ThemeAsset={
  kind:'theme',id:'art-deco',title:'Art Deco',
  create(ctx){
    if(ctx.mode==="front")return frontC("art-deco",ctx)
    const group=new THREE.Group(), stage=new THREE.Group()
    group.name='art-deco'
    const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
    if(!(w>0&&h>0))return {group,update(){}}
    stage.scale.setScalar(Math.min(w/7.1,h/3.65))
    stage.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2,.26)
    group.add(stage)
    const mat=(c:number,metalness=0,roughness=.5)=>new THREE.MeshStandardMaterial({color:c,metalness,roughness})
    const brass=mat(0xcb9c55,.86,.31), gold=mat(0xf1d296,.8,.23), dark=new THREE.MeshPhysicalMaterial({color:0x1d2a2a,metalness:.06,roughness:.23,clearcoat:.65,clearcoatRoughness:.2})
    const cream=mat(0xe3d3b2,0,.39), black=mat(0x202625,.2,.44), bronze=mat(0x895e38,.77,.4)
    const warmLamp=new THREE.MeshStandardMaterial({color:0xffdbad,emissive:0xe8b778,emissiveIntensity:.25,roughness:.5})
    const boxGeo=new THREE.BoxGeometry(1,1,1), n=(name:string)=>'art-deco:'+name
    function mesh(p:THREE.Group,name:string,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0){const a=new THREE.Mesh(g,m);a.name=n(name);a.position.set(x,y,z);a.castShadow=true;a.receiveShadow=true;p.add(a);return a}
    function box(p:THREE.Group,name:string,m:THREE.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number){const a=mesh(p,name,boxGeo,m,x,y,z);a.scale.set(sx,sy,sz);return a}
    function section(name:string,x=0,y=0,z=0,p=stage){const g=new THREE.Group();g.name=n(name);g.position.set(x,y,z);p.add(g);return g}
    function poly(pts:ReadonlyArray<readonly[number,number]>,depth:number,bevel=.012){const s=new THREE.Shape();s.moveTo(...pts[0]!);for(const p of pts.slice(1))s.lineTo(...p);s.closePath();return new THREE.ExtrudeGeometry(s,{depth,steps:1,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel*.8,bevelSegments:ctx.mobile?1:2,curveSegments:ctx.mobile?6:12})}
    // Terrazzo pedestal, procedural dark stone with fine ivory aggregate and anti-aliasing.
    const side=ctx.mobile?64:128, bytes=new Uint8Array(side*side*4), seed=ctx.seed>>>0
    function hash(x:number,y:number){let z=(Math.imul(x+29,374761393)^Math.imul(y+47,668265263)^seed)>>>0;z=Math.imul(z^(z>>>13),1274126177);return((z^(z>>>16))>>>0)/4294967295}
    for(let y=0;y<side;y++)for(let x=0;x<side;x++){
      const i=(y*side+x)*4,q=hash(x,y),v=hash(Math.floor(x/2),Math.floor(y/2))
      const c=v>.85?[114,105,88]:v<.09?[178,159,126]:[31,39,37]
      const d=(q-.5)*15;bytes[i]=c[0]!+d;bytes[i+1]=c[1]!+d;bytes[i+2]=c[2]!+d;bytes[i+3]=255
    }
    const terrazzoMap=new THREE.DataTexture(bytes,side,side,THREE.RGBAFormat)
    terrazzoMap.name=n('seeded-terrazzo');terrazzoMap.colorSpace=THREE.SRGBColorSpace;terrazzoMap.magFilter=THREE.LinearFilter;terrazzoMap.minFilter=THREE.LinearFilter;terrazzoMap.needsUpdate=true
    const terrazzo=new THREE.MeshStandardMaterial({map:terrazzoMap,roughness:.38,metalness:.04})
    box(stage,'base-onyx',black,0,-1.59,.12,6.55,.18,1.28)
    box(stage,'inlaid-base-brass',brass,0,-1.48,.16,6.35,.045,1.2)
    box(stage,'terrazzo-platform',terrazzo,0,-1.39,.16,6.28,.15,1.15)
    box(stage,'stage-step-cream',cream,0,-1.255,.33,3.62,.12,.79)
    box(stage,'stage-step-brass',gold,0,-1.18,.39,3.31,.035,.65)
    // Symmetrical stepped parapet, central portal and layered headpiece.
    const stepped=poly([[-1.46,-1.12],[1.46,-1.12],[1.46,.86],[1.19,.86],[1.19,1.13],[.84,1.13],[.84,1.4],[-.84,1.4],[-.84,1.13],[-1.19,1.13],[-1.19,.86],[-1.46,.86]],.27,.025)
    mesh(stage,'stepped-main-facade',stepped,dark,0,.03,-.12)
    const border=poly([[-1.24,-1.15],[1.24,-1.15],[1.24,.75],[.98,.75],[.98,1.04],[.63,1.04],[.63,1.26],[-.63,1.26],[-.63,1.04],[-.98,1.04],[-.98,.75],[-1.24,.75]],.035,.014)
    mesh(stage,'stepped-brass-parapet',border,brass,0,0,.16)
    const inner=poly([[-1.14,-1.15],[1.14,-1.15],[1.14,.65],[.88,.65],[.88,.94],[.53,.94],[.53,1.16],[-.53,1.16],[-.53,.94],[-.88,.94],[-.88,.65],[-1.14,.65]],.04,.009)
    mesh(stage,'lacquer-inner-parapet',inner,dark,0,0,.22)
    box(stage,'portal-bronze-frame',brass,0,-.5,.3,1.68,1.18,.095)
    box(stage,'portal-shadow-recess',black,0,-.5,.36,1.51,1.04,.065)
    for(const sign of [-1,1]){
      box(stage,'ivory-panel-'+sign,cream,sign*.37,-.52,.41,.65,.91,.065)
      box(stage,'door-inlay-'+sign,dark,sign*.37,-.52,.454,.52,.77,.029)
      box(stage,'door-brass-handle-'+sign,gold,sign*.12,-.57,.49,.035,.22,.065)
    }
    // Mirrored towers with sculpted stepped silhouettes and actual protruding brass flutes.
    const wingGeo=poly([[-.62,-1.1],[.62,-1.1],[.62,.51],[.43,.51],[.43,.81],[.23,.81],[.23,1.03],[-.23,1.03],[-.23,.81],[-.43,.81],[-.43,.51],[-.62,.51]],.35,.025)
    const columns=section('columns')
    for(const sign of [-1,1]){
      const c=section('fluted-tower-'+sign,sign*2.21,.045,-.035,columns)
      mesh(c,'stepped-tower-body-'+sign,wingGeo,cream)
      box(c,'black-colonnade-'+sign,dark,0,-.31,.375,1.01,1.38,.07)
      box(c,'gold-foot-'+sign,brass,0,-1.01,.43,1.18,.13,.1)
      box(c,'gold-cap-'+sign,brass,0,.42,.43,1.06,.14,.1)
      box(c,'gold-cap-upper-'+sign,gold,0,.65,.35,.74,.11,.085)
      box(c,'gold-finial-'+sign,brass,0,.9,.33,.34,.11,.08)
      box(c,'lit-window-'+sign,warmLamp,0,-.32,.435,.38,.86,.05)
      box(c,'window-lintel-'+sign,brass,0,.125,.49,.49,.055,.05)
    }
    const flutes=new THREE.InstancedMesh(boxGeo,gold,12);flutes.name=n('raised-column-flutes');const o=new THREE.Object3D()
    for(let i=0;i<12;i++){const s=i<6?-1:1,j=i%6;o.position.set(s*2.21+(j-2.5)*.144,-.26,.445);o.rotation.set(0,0,0);o.scale.set(.035,1.22,.082);o.updateMatrix();flutes.setMatrixAt(i,o.matrix)}
    flutes.castShadow=true;flutes.receiveShadow=true;stage.add(flutes)
    // A genuinely extruded fan of nine relief petals, spaced by lacquer joints.
    const fan=section('sunburst-fan',0,.095,.34)
    const fanCount=9
    for(let j=0;j<fanCount;j++){
      const a=Math.PI*.08+j*Math.PI*.84/fanCount,b=a+Math.PI*.84/fanCount*.8,r1=.17,r2=.87
      const mid=(a+b)/2, pts:[[number,number],[number,number],[number,number],[number,number],[number,number]]=[
        [Math.cos(a)*r1,Math.sin(a)*r1],[Math.cos(a)*r2*.97,Math.sin(a)*r2*.97],
        [Math.cos(mid)*r2,Math.sin(mid)*r2],[Math.cos(b)*r2*.97,Math.sin(b)*r2*.97],[Math.cos(b)*r1,Math.sin(b)*r1]]
      mesh(fan,'sunburst-relief-'+j,poly(pts,.035,.008),j%2?brass:gold)
    }
    const rosette=section('rosette-rotor',0,.24,.47)
    const disc=new THREE.CylinderGeometry(.185,.185,.054,ctx.mobile?16:32);disc.rotateX(Math.PI/2);mesh(rosette,'rosette-solid-medallion',disc,bronze)
    const spokes=new THREE.InstancedMesh(boxGeo,gold,8);spokes.name=n('rosette-spokes')
    for(let j=0;j<8;j++){const a=j*Math.PI/4;o.rotation.set(0,0,a);o.position.set(Math.cos(a)*.101,Math.sin(a)*.101,.034);o.scale.set(.13,.025,.018);o.updateMatrix();spokes.setMatrixAt(j,o.matrix)}
    spokes.castShadow=true;rosette.add(spokes)
    // Symmetrical brass chevrons, carved separately in relief rather than a decal.
    const chevronGeo=poly([[-.26,0],[0,-.14],[.26,0],[.26,.1],[0,-.04],[-.26,.1]],.035,.008)
    for(const s of [-1,1]){const p=section('chevron-column-'+s,s*1.17,-.62,.32);for(let j=0;j<4;j++)mesh(p,'relief-chevron-'+s+'-'+j,chevronGeo,j%2?brass:gold,0,.17*j)}
    let phase=(seed%1009)/1009*Math.PI*2
    function update({time,motion}:{time:number;motion:boolean}){if(!motion||!Number.isFinite(time))return;rosette.rotation.z=phase+time*.075;warmLamp.emissiveIntensity=.23+.065*(.5+.5*Math.sin(time*.42+phase))}
    update({time:0,motion:true})
    return {group,update}
  }
}
export default theme
