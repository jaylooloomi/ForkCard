import {createFront} from './front.ts'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { AssetFrame, ThemeAsset } from '../../contract'

/** An original miniature sailing yacht, modelled entirely in Three.js. */
const asset = {
  kind:'theme', id:'sailing', title:'Sailing',
  create(ctx){
 if(ctx.mode==='front')return createFront(ctx)
    const group=new THREE.Group();group.name='theme:sailing'
    const w=ctx.bounds.maxX-ctx.bounds.minX,h=ctx.bounds.maxY-ctx.bounds.minY
    if(!(w>0&&h>0&&Number.isFinite(w+h)))return {group,update(){}}
    const scene=new THREE.Group();group.add(scene)
    const n=ctx.mobile?12:24,steps=ctx.mobile?24:44,rings=ctx.mobile?10:16
    const mat=(c:number,r=.6,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m})
    const wood=mat(0x946743,.71), teak=mat(0xc49a64,.77), plank=mat(0x91663e,.84)
    const cream=mat(0xf0e0c4,.62), navy=mat(0x17384d,.35), brass=mat(0xb79055,.29,.72)
    const nickel=mat(0xc6cbc8,.31,.8), line=mat(0xc4aa83,.85), dark=mat(0x314f57,.83)
    const canvas=new THREE.MeshPhysicalMaterial({color:0xfff3dc,roughness:.85,sheen:0.52,
      sheenColor:new THREE.Color(0xe5dbcb),sheenRoughness:.8,vertexColors:true,side:THREE.DoubleSide})
    const seam=0xc6b89c, foam=mat(0xb9d8ce,.62)
    const waterBody=new THREE.MeshPhysicalMaterial({color:0x123f51,roughness:.31,clearcoat:.5,clearcoatRoughness:.35})
    const waterSurface=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.31,clearcoat:.45,clearcoatRoughness:.34})
    const make=(p:THREE.Object3D,g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{
      const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;p.add(o);return o
    }
    const box=(p:THREE.Object3D,x:number,y:number,z:number,a:number,b:number,c:number,r:number,m:THREE.Material)=>
      make(p,new RoundedBoxGeometry(a,b,c,ctx.mobile?1:2,r),m,x,y,z)
    const pipe=(p:THREE.Object3D,a:THREE.Vector3,b:THREE.Vector3,r:number,m:THREE.Material)=>{
      const diff=b.clone().sub(a),o=make(p,new THREE.CylinderGeometry(r,r,diff.length(),ctx.mobile?7:10),m)
      o.position.copy(a).addScaledVector(diff,.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),diff.normalize());return o
    }
    const tube=(p:THREE.Object3D,points:THREE.Vector3[],r:number,m:THREE.Material)=>
      make(p,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),ctx.mobile?16:28,r,ctx.mobile?5:8,false),m)
    const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z)
    // The sculptural ocean is a solid, elliptical display base with rolled edge.
    let cylinder=make(scene,new THREE.CylinderGeometry(2.63,2.50,.17,steps*2),wood,0,.085,0)
    cylinder.scale.z=.4
    cylinder=make(scene,new THREE.CylinderGeometry(2.59,2.63,.19,steps*2),waterBody,0,.23,0)
    cylinder.scale.z=.4
    // True curved water top with independently colored crest and trough geometry.
    const waterP:number[]=[],waterC:number[]=[],waterI:number[]=[]
    const deep=new THREE.Color(0x1d5267),crest=new THREE.Color(0x498a91)
    const wave=(x:number,z:number)=>.033*Math.sin(x*3.6+z*4.3)+.019*Math.cos(x*6.1-z*6.3)
    for(let i=0;i<=rings;i++)for(let j=0;j<=steps*2;j++){
      const r=i/rings,a=j/(steps*2)*Math.PI*2,x=2.58*r*Math.cos(a),z=1.01*r*Math.sin(a)
      const y=.337+wave(x,z)*Math.min(1,4*Math.max(0,1-r))
      waterP.push(x,y,z);const c=deep.clone().lerp(crest,THREE.MathUtils.clamp(.40+wave(x,z)*7+.09*Math.sin(a*4),0,1));waterC.push(c.r,c.g,c.b)
      if(i<rings&&j<steps*2){const q=i*(steps*2+1)+j,s=q+steps*2+1;waterI.push(q,q+1,s,q+1,s+1,s)}
    }
    const waterGeo=new THREE.BufferGeometry();waterGeo.setAttribute('position',new THREE.Float32BufferAttribute(waterP,3))
    waterGeo.setAttribute('color',new THREE.Float32BufferAttribute(waterC,3));waterGeo.setIndex(waterI);waterGeo.computeVertexNormals()
    make(scene,waterGeo,waterSurface)
    // Two quiet wake crests, sculpted as curved lines rather than flat decals.
    for(const s of [-1,1]){
      tube(scene,Array.from({length:9},(_,i)=>{const t=i/8,x=-2.35+t*1.72,z=s*(.48+.43*Math.pow(1-t,1.5));return V(x,.35+wave(x,z),z)}),.022,foam)
      tube(scene,Array.from({length:9},(_,i)=>{const t=i/8,x=-1.95+t*.94,z=s*(.63+.24*(1-t));return V(x,.35+wave(x,z),z)}),.012,foam)
    }
    const boat=new THREE.Group();boat.name='sailing:boat';boat.position.set(.08,.038,0);scene.add(boat)
    // Longitudinal stations and curved transverse sections form a closed,
    // variable-beam hull: broad transom, tapered raked bow, deep keel.
    const maxX=2.19,minX=-2.22
    const prof=(t:number)=>{
      const x=minX+(maxX-minX)*t
      const beam=(.60*Math.pow(Math.sin(Math.PI*Math.pow(t,.82)),.68))+.015
      const deck=.805+.085*Math.pow((t-.45)*1.78,2)
      const keel=.20+.25*Math.pow(Math.abs((t-.52)*2),1.7)
      return {x,beam,deck,keel}
    }
    const sections=ctx.mobile?12:24,hullP:number[]=[],hullI:number[]=[]
    for(let i=0;i<=steps;i++){
      const {x,beam,deck,keel}=prof(i/steps)
      for(let j=0;j<=sections;j++){
        const a=Math.PI*j/sections,z=Math.cos(a)*beam,y=deck-(deck-keel)*Math.pow(Math.sin(a),.78)
        hullP.push(x,y,z)
        if(i<steps&&j<sections){const q=i*(sections+1)+j,p=q+sections+1;hullI.push(q,q+1,p,q+1,p+1,p)}
      }
    }
    const hullGeo=new THREE.BufferGeometry();hullGeo.setAttribute('position',new THREE.Float32BufferAttribute(hullP,3));hullGeo.setIndex(hullI);hullGeo.computeVertexNormals()
    make(boat,hullGeo,navy).name='sailing:hull'
    const rimPoints=[...Array.from({length:steps+1},(_,i)=>{const p=prof(i/steps);return V(p.x,p.deck,p.beam)}),
      ...Array.from({length:steps+1},(_,i)=>{const p=prof(1-i/steps);return V(p.x,p.deck,-p.beam)})]
    const deckP=[0,.81,0],deckI:number[]=[]
    for(const p of rimPoints)deckP.push(p.x,p.y,p.z)
    for(let i=0;i<rimPoints.length;i++)deckI.push(0,1+i,1+(i+1)%rimPoints.length)
    const deckGeo=new THREE.BufferGeometry();deckGeo.setAttribute('position',new THREE.Float32BufferAttribute(deckP,3));deckGeo.setIndex(deckI);deckGeo.computeVertexNormals()
    make(boat,deckGeo,teak).name='sailing:deck'
    make(boat,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPoints,true),steps*3,.029,ctx.mobile?5:8,true),cream)
    // Golden inlaid rubbing strakes along each curved hull side.
    for(const s of [-1,1])tube(boat,Array.from({length:steps+1},(_,i)=>{const p=prof(i/steps);return V(p.x,p.deck-.135,s*(p.beam*.969+.006))}),.014,brass)
    // Narrow seams are individual geometric strips following varying beam.
    for(const z of [-.35,-.18,0,.18,.35]){
      const pts:Array<THREE.Vector3>=[]
      for(let i=0;i<=steps;i++){const p=prof(i/steps);if(p.beam>Math.abs(z)+.05)pts.push(V(p.x,.829,z))}
      if(pts.length>2)tube(boat,pts,.008,plank)
    }
    // The teak cockpit has raised coamings, ivory seats and an actual helm.
    box(boat,-1.08,.89,0,1.04,.21,.69,.045,cream)
    box(boat,-1.08,1.025,0,.87,.083,.48,.028,dark)
    for(const z of [-.245,.245])box(boat,-1.10,1.075,z,.76,.105,.15,.028,wood)
    box(boat,-.68,1.07,0,.20,.23,.20,.035,cream)
    make(boat,new THREE.TorusGeometry(.19,.022,ctx.mobile?5:8,n*2),brass,-.68,1.24,0).name='sailing:helm'
    for(let i=0;i<6;i++){const a=i*Math.PI/3;pipe(boat,V(-.68,1.24,0),V(-.68+.18*Math.cos(a),1.24+.18*Math.sin(a),0),.012,brass)}
    // Low raised foredeck hatch, twin winches, brass cleats, tightly wound rope.
    box(boat,1.18,.94,0,.66,.19,.51,.045,cream)
    box(boat,1.17,1.047,0,.48,.027,.36,.021,dark)
    for(const z of [-.40,.40]){
      pipe(boat,V(-.42,.84,z),V(-.42,1.04,z),.095,nickel)
      pipe(boat,V(-.54,1.04,z),V(-.30,1.04,z),.026,brass)
    }
    for(const xx of [-1.94,1.78]){pipe(boat,V(xx,.90,0),V(xx,1.03,0),.034,nickel);pipe(boat,V(xx-.13,1.03,0),V(xx+.13,1.03,0),.023,nickel)}
    const coil=Array.from({length:61},(_,i)=>{const t=i/60,a=t*Math.PI*8,r=.025+t*.15;return V(-1.43+r*Math.cos(a),1.08,.09+r*Math.sin(a))})
    tube(boat,coil,.011,line)
    // Mast standing rigging and boom.
    const mx=.25, mastTop=3.12, mastFoot=.84
    pipe(boat,V(mx,mastFoot,0),V(mx,mastTop,0),.036,nickel).name='sailing:mast'
    pipe(boat,V(mx,1.13,0),V(-1.76,1.13,0),.028,nickel).name='sailing:boom'
    pipe(boat,V(mx,mastTop,0),V(2.12,.91,0),.009,line)
    pipe(boat,V(mx,mastTop,0),V(-2.08,.91,0),.009,line)
    for(const z of [-.57,.57])pipe(boat,V(mx,2.78,0),V(.16,.88,z),.009,line)
    // Each sail is a triangular tessellation of a wind-filled curved sheet.
    // Its three corners stay fixed to the rig; the belly responds to a slow
    // periodic wind while seams and mesh normals follow its physical shape.
    const sailCount=ctx.mobile?14:24
    function buildSail(name:string,A:THREE.Vector3,B:THREE.Vector3,C:THREE.Vector3,base:number){
      const verts:number[]=[],indices:number[]=[],params:[number,number,number][]=[],cols:number[]=[]
      const rows:number[][]=[]
      for(let i=0;i<=sailCount;i++){const row:number[]=[];rows.push(row)
        for(let j=0;j<=sailCount-i;j++){const u=i/sailCount,v=j/sailCount,q=1-u-v
          row.push(params.length);params.push([q,u,v]);verts.push(0,0,0)
          const light=.94+.05*Math.sin(v*9)*Math.sin(u*13);cols.push(light,light*.972,light*.91)
        }
      }
      for(let i=0;i<sailCount;i++)for(let j=0;j<sailCount-i;j++){
        indices.push(rows[i][j],rows[i+1][j],rows[i][j+1])
        if(j<sailCount-i-1)indices.push(rows[i+1][j],rows[i+1][j+1],rows[i][j+1])
      }
      const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3))
      geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));geo.setIndex(indices)
      const sail=make(boat,geo,canvas);sail.name=name
      function val(q:number,u:number,v:number,wind:number){
        const x=A.x*q+B.x*u+C.x*v,y=A.y*q+B.y*u+C.y*v
        // Vanishing belly along all three rigged edges, with true cloth volume.
        const belly=27*q*u*v, twist=0.16*Math.sin(v*Math.PI*2)
        return V(x,y,A.z*q+B.z*u+C.z*v+belly*(base+wind+twist*.10))
      }
      const seamLines:THREE.Line[]=[]
      for(let j=1;j<=3;j++){
        const ck=new THREE.BufferGeometry();ck.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array((sailCount+1)*3),3))
        const seg=new THREE.Line(ck,new THREE.LineBasicMaterial({color:seam,transparent:true,opacity:.62}));seg.name=name+':seam:'+j;boat.add(seg);seamLines.push(seg)
      }
      return (wind:number)=>{
        const p=geo.attributes.position as THREE.BufferAttribute
        for(let k=0;k<params.length;k++){const v=val(...params[k],wind);p.setXYZ(k,v.x,v.y,v.z)}
        p.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere()
        for(let j=0;j<seamLines.length;j++){
          const sp=seamLines[j].geometry.attributes.position as THREE.BufferAttribute,r=(j+1)*.22
          for(let k=0;k<=sailCount;k++){const u=(1-r)*k/sailCount,q=1-r-u,v=val(q,u,r,wind);sp.setXYZ(k,v.x,v.y,v.z+.006)}
          sp.needsUpdate=true;seamLines[j].geometry.computeBoundingBox();seamLines[j].geometry.computeBoundingSphere()
        }
      }
    }
    const main=buildSail('sailing:main-sail',V(mx-.03,1.15,.025),V(-1.75,1.15,.02),V(mx-.03,3.03,.021),.23)
    const jib=buildSail('sailing:jib',V(mx+.10,1.17,.025),V(1.98,1.0,.02),V(mx+.075,2.93,.02),.17)
    // Small tapered pennant at masthead.
    const pennant=make(boat,new THREE.ConeGeometry(.085,.34,3),mat(0xbb6543,.8),.42,3.10,0)
    pennant.rotation.z=-Math.PI/2
    const phase=(ctx.seed>>>0)%997/997*Math.PI*2
    const scale=.91*Math.min(w/5.42,h/3.62)
    group.scale.set(scale,scale,Math.min(scale,.53))
    group.position.set((ctx.bounds.minX+ctx.bounds.maxX)/2,(ctx.bounds.minY+ctx.bounds.maxY)/2-1.69*scale,.56)
    function update({time,motion}:AssetFrame){
      const t=motion&&Number.isFinite(time)?time:0
      boat.position.y=.035+.022*Math.sin(t*.7+phase)
      boat.rotation.x=.047*Math.sin(t*.81+phase)
      boat.rotation.z=.025*Math.sin(t*.67+phase+.4)
      boat.rotation.y=.026*Math.cos(t*.54+phase)
      main(.045*Math.sin(t*.9+phase));jib(.035*Math.sin(t*.92+phase+.75))
    }
    update({time:0,delta:0,motion:false})
    return {group,update}
  }
} satisfies ThemeAsset
export default asset
