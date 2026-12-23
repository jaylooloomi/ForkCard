import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { ThemeAsset, AssetFrame } from '../../contract'

/** Original, miniature legal study: leather folios, mechanical balance, and open law volume. */
const law = {
  kind:'theme', id:'law', title:'Law',
  create(ctx) {
    if(ctx.mode==='front')return createFront(ctx)
    const group=new THREE.Group(); group.name='theme:law'
    const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
    if(!(w>0&&h>0&&Number.isFinite(w+h)))return {group,update(){}}
    const rig=new THREE.Group();group.add(rig)
    const seg=ctx.mobile?14:28,bevel=ctx.mobile?1:2
    const mat=(color:number,roughness:number,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness})
    const walnut=mat(0x785136,.77),endgrain=mat(0x4e3428,.83),ivory=mat(0xf0e2c5,.96),paperEdges=mat(0xbca98a,.9)
    const oxblood=mat(0x742f35,.77),navy=mat(0x273c43,.74),olive=mat(0x59644d,.78)
    const gilt=mat(0xdbb05c,.32,.78),bronze=mat(0x9b7540,.48,.72),black=mat(0x292d28,.66)
    const print=mat(0x938878,.92),rubric=mat(0x935f54,.78),silk=mat(0x973b42,.77)
    const mesh=(p:THREE.Group,geometry:THREE.BufferGeometry,material:THREE.Material,x=0,y=0,z=0)=>{
      const o=new THREE.Mesh(geometry,material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o
    }
    const box=(p:THREE.Group,x:number,y:number,z:number,a:number,b:number,c:number,r:number,m:THREE.Material)=>
      mesh(p,new RoundedBoxGeometry(a,b,c,bevel,r),m,x,y,z)
    const cyl=(p:THREE.Group,x:number,y:number,z:number,r:number,height:number,m:THREE.Material,r2=r)=>
      mesh(p,new THREE.CylinderGeometry(r,r2,height,seg),m,x,y,z)
    const sphere=(p:THREE.Group,x:number,y:number,z:number,r:number,m:THREE.Material)=>
      mesh(p,new THREE.SphereGeometry(r,seg,8),m,x,y,z)
    const rod=(p:THREE.Group,a:THREE.Vector3,b:THREE.Vector3,r:number,m:THREE.Material)=>{
      const d=b.clone().sub(a),o=mesh(p,new THREE.CylinderGeometry(r,r,d.length(),ctx.mobile?6:10),m)
      o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o
    }
    const instances=(p:THREE.Group,geometry:THREE.BufferGeometry,material:THREE.Material,positions:Array<{x:number;y:number;z:number;sx?:number;sy?:number;sz?:number}>)=>{
      const o=new THREE.InstancedMesh(geometry,material,positions.length),dummy=new THREE.Object3D()
      positions.forEach((v,i)=>{dummy.position.set(v.x,v.y,v.z);dummy.scale.set(v.sx??1,v.sy??1,v.sz??1);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)})
      o.instanceMatrix.needsUpdate=true;o.computeBoundingBox();o.receiveShadow=true;p.add(o);return o
    }
    // Warm beveled walnut base, front grain formed by fine recessed strokes.
    box(rig,0,.08,0,5.20,.16,1.48,.044,endgrain)
    box(rig,0,.213,.012,5.24,.13,1.52,.057,walnut)
    box(rig,0,.225,.775,4.88,.025,.023,.009,gilt)
    const grain:Array<{x:number;y:number;z:number;sx:number}>=[]
    for(let i=0;i<10;i++)grain.push({x:-2.24+.48*i,y:.115+(i%3)*.019,z:.745,sx:.24+.14*(i%2)})
    instances(rig,new THREE.BoxGeometry(1,.007,.009),walnut,grain)
    // Three substantial law folios. Page blocks sit between leather covers and
    // rounded spines; gilt raised bands and page-edge rulings are actual geometry.
    const library=new THREE.Group();library.position.set(-1.79,.28,0);rig.add(library)
    function book(parent:THREE.Group,x:number,y:number,z:number,bw:number,bh:number,depth:number,m:THREE.Material,tilt=0){
      const b=new THREE.Group();b.position.set(x,y,z);b.rotation.z=tilt;parent.add(b)
      box(b,0,0,-depth*.15,bw,bh,depth,.037,m)
      box(b,.052,0,.025,bw-.105,bh-.105,depth-.055,.014,paperEdges)
      box(b,0,0,depth*.51,bw+.03,bh+.026,.055,.021,m)
      box(b,0,0,-depth*.59,bw+.03,bh+.026,.055,.021,m)
      box(b,-bw/2+.045,0,0,.126,bh+.03,depth+.08,.036,m)
      // Spine panel and four raised gilt bands wrap A4-style boards.
      box(b,-bw/2+.045,.15*bh,depth*.58,.092,bh*.31,.018,.007,bronze)
      instances(b,new RoundedBoxGeometry(.13,.023,.027,bevel,.008),gilt,[-.40,-.17,.17,.40].map(yy=>({x:-bw/2+.046,y:bh*yy,z:depth*.58})))
      const edges:Array<{x:number;y:number;z:number;sx:number}>=[]
      for(let j=0;j<7;j++)edges.push({x:.075,y:-bh*.405+j*bh*.129,z:depth*.50,sx:(bw-.24)*(1-.035*(j%3))})
      instances(b,new THREE.BoxGeometry(1,.007,.008),ivory,edges)
      return b
    }
    const upright=book(library,-.19,.87,-.43,.91,1.67,.33,navy,-.045)
    // Stacked covers face forward with the panel of raised gilded rules.
    book(library,.22,.22,.26,1.31,.36,.64,oxblood,.023)
    book(library,.17,.61,.19,1.19,.36,.61,olive,-.02)
    // Tall volume ribbon marker: attached near the top, fabric tip follows a
    // slow seeded bend rather than floating independently of its book.
    const ribbonPivot=new THREE.Group();ribbonPivot.name='law:bookmark';ribbonPivot.position.set(.19,-.72,.22);upright.add(ribbonPivot)
    box(ribbonPivot,0,-.12,.055,.075,.26,.019,.007,silk)
    // Central antique justice scale: patinated machined pedestal, pivot collar,
    // symmetric balance arm, counter-rotating pans and physically attached hangers.
    const scales=new THREE.Group();scales.position.set(-.15,.28,.16);rig.add(scales)
    cyl(scales,0,.05,0,.52,.10,bronze)
    cyl(scales,0,.125,0,.46,.058,gilt)
    cyl(scales,0,.20,0,.34,.105,bronze,.42)
    cyl(scales,0,.28,0,.19,.068,gilt)
    cyl(scales,0,.94,0,.063,1.28,bronze,.092)
    cyl(scales,0,1.49,0,.106,.09,gilt)
    cyl(scales,0,1.55,0,.07,.06,gilt)
    sphere(scales,0,1.79,0,.092,gilt)
    cyl(scales,0,1.61,0,.053,.29,bronze)
    const bearing=mesh(scales,new THREE.CylinderGeometry(.12,.12,.12,seg),gilt,0,1.62,.025);bearing.rotation.x=Math.PI/2
    const pointer=mesh(scales,new THREE.ConeGeometry(.042,.27,seg),gilt,0,1.45,.13);pointer.rotation.z=Math.PI
    const beam=new THREE.Group();beam.position.set(0,1.62,.13);beam.name='law:balance-beam';scales.add(beam)
    box(beam,0,0,0,1.66,.066,.085,.028,gilt)
    box(beam,0,.066,0,.36,.03,.065,.012,bronze)
    sphere(beam,0,0,.072,.078,gilt)
    const pans:THREE.Group[]=[]
    const profile=[new THREE.Vector2(0,0),new THREE.Vector2(.09,0),new THREE.Vector2(.13,.012),new THREE.Vector2(.24,.055),new THREE.Vector2(.325,.09),new THREE.Vector2(.33,.108),new THREE.Vector2(.312,.115),new THREE.Vector2(.28,.087),new THREE.Vector2(.14,.035),new THREE.Vector2(0,.027)]
    for(const side of [-1,1]){
      sphere(beam,side*.79,0,0,.057,bronze)
      const hanging=new THREE.Group();hanging.position.set(side*.79,-.015,.005);hanging.name='law:pan:'+side;beam.add(hanging);pans.push(hanging)
      const panY=-.74
      mesh(hanging,new THREE.LatheGeometry(profile,seg),gilt,0,panY,0)
      const rim=mesh(hanging,new THREE.TorusGeometry(.318,.016,6,seg),bronze,0,panY+.105,0);rim.rotation.x=Math.PI/2
      // Three suspension rods from central apex to a circular brass pan rim.
      for(let j=0;j<3;j++){
        const a=2*Math.PI*j/3+Math.PI/6
        const end=new THREE.Vector3(Math.cos(a)*.292,panY+.105,Math.sin(a)*.292)
        rod(hanging,new THREE.Vector3(0,-.056,0),end,.009,bronze)
        sphere(hanging,end.x,end.y,end.z,.022,gilt)
      }
    }
    // Right: an open legal folio displayed upward with subtle curved pages.
    const folio=new THREE.Group();folio.position.set(1.78,.29,-.02);rig.add(folio);folio.rotation.z=-.07
    box(folio,0,.64,-.14,1.62,1.34,.15,.054,oxblood)
    box(folio,0,.62,-.035,1.55,1.25,.08,.025,paperEdges)
    function pageHeight(x:number){return .07+.095*Math.pow(Math.abs(x)/.75,2)+.045*Math.exp(-Math.abs(x)*13)}
    function leaf(side:number){
      const cols=ctx.mobile?8:16,rows=4,pos:number[]=[],uv:number[]=[],index:number[]=[]
      for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++) {
        const t=i/cols,x=side*(.012+.728*t),y=.095+j*1.10/rows
        pos.push(x,y,pageHeight(x));uv.push(t,j/rows)
      }
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;side===1?index.push(a,b,d,a,d,c):index.push(a,d,b,a,c,d)}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals()
      mesh(folio,g,ivory)
      // Faux rules and headings follow page curvature; no meaningful legal text.
      const lines:number[]=[],headings:number[]=[]
      function rule(dst:number[],x0:number,x1:number,y:number){
        for(let k=0;k<5;k++){const a=x0+(x1-x0)*k/5,b=x0+(x1-x0)*(k+1)/5;dst.push(a,y,pageHeight(a)+.014,b,y,pageHeight(b)+.014)}
      }
      rule(headings,side*.16,side*.60,1.04)
      for(let n=0;n<9;n++){const len=.48-.045*((n+side+10)%3);rule(lines,side*.14,side*(.14+len),.93-.085*n)}
      const lineSet=(p:number[],color:number)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));const o=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color}));folio.add(o)}
      lineSet(lines,0x9b8e77);lineSet(headings,0x91584e)
    }
    leaf(-1);leaf(1)
    box(folio,0,.64,.137,.035,1.17,.025,.008,paperEdges)
    // A small pen lying along the lower outside edge.
    const pen=new THREE.Group();pen.position.set(.60,.29,.20);pen.rotation.z=-.20;folio.add(pen)
    cyl(pen,0,.00,0,.033,.52,black)
    cyl(pen,0,.24,0,.043,.07,gilt)
    cyl(pen,0,-.30,0,.007,.10,gilt,.031)
    // XY bounds include all swing angles and bookmark travel; Z stays shallow
    // to preserve the card artwork composition and layered contact shadows.
    const scale=Math.min(w/5.65,h/2.45)
    group.scale.set(scale,scale,Math.min(scale,.58))
    group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2-1.13*scale,.54)
    const phase=((ctx.seed>>>0)%4093)/4093*Math.PI*2
    const update=({time,motion}:AssetFrame)=>{
      const t=motion&&Number.isFinite(time)?time:0
      const angle=motion&&Number.isFinite(time)?Math.sin(t*1.45+phase)*.032+Math.sin(t*3.10+phase*.61)*.009:0
      beam.rotation.z=angle
      for(const p of pans)p.rotation.z=-angle
      ribbonPivot.rotation.x=motion&&Number.isFinite(time)?Math.sin(t*1.63+phase)*.12:0
      ribbonPivot.rotation.z=motion&&Number.isFinite(time)?Math.sin(t*.97+phase)*.08:0
    }
    update({time:0,delta:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset
export default law
