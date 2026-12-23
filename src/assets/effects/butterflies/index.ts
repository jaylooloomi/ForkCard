import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { EffectAsset, AssetFrame } from '../../contract'

// Original forewing (upper lobe) and scalloped hindwing (lower lobe).
// Every butterfly has two independent, physically folded, mirrored wing meshes.
const outline=[
  [0,.12],[.12,.45],[.32,.78],[.65,1.06],[1.08,.96],
  [1.31,.65],[1.28,.43],[1.02,.24],[.79,.12],
  [.88,-.08],[1.03,-.26],[.99,-.47],[.88,-.48],
  [.82,-.69],[.65,-.66],[.55,-.82],[.34,-.75],[.24,-.57],
  [.09,-.35],[0,-.12]
] as const
const uMin=0,uMax=1.32,vMin=-.85,vMax=1.08
const veins=[
  [[.04,.12],[.45,.53],[.65,1.06]],
  [[.04,.12],[.65,.39],[1.08,.96]],
  [[.04,.12],[.74,.23],[1.31,.65]],
  [[.04,.12],[.62,.08],[1.02,.24]],
  [[.04,-.09],[.59,-.13],[1.03,-.26]],
  [[.04,-.09],[.51,-.33],[.88,-.48]],
  [[.04,-.09],[.37,-.42],[.55,-.82]],
  [[.04,-.09],[.22,-.40],[.34,-.75]],
  [[.45,.53],[.65,.63],[.85,.87]],
  [[.74,.23],[.97,.40],[1.17,.58]],
  [[.51,-.33],[.68,-.43],[.82,-.69]]
] as const
const clamp=THREE.MathUtils.clamp
const smooth=THREE.MathUtils.smoothstep
const tau=2*Math.PI
function segment(x:number,y:number,a:readonly number[],b:readonly number[]){
  const dx=b[0]-a[0],dy=b[1]-a[1]
  const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy),0,1)
  return Math.hypot(x-a[0]-dx*t,y-a[1]-dy*t)
}
function wingTexture(mobile:boolean){
  const size=mobile?96:160,data=new Uint8Array(size*size*4)
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=uMin+(uMax-uMin)*i/(size-1),y=vMin+(vMax-vMin)*j/(size-1)
    let edge=10,vein=10
    outline.forEach((a,k)=>{edge=Math.min(edge,segment(x,y,a,outline[(k+1)%outline.length]))})
    for(const lines of veins)for(let k=1;k<lines.length;k++)vein=Math.min(vein,segment(x,y,lines[k-1],lines[k]))
    const root=Math.exp(-10*(x*x+y*y)),edgeBand=1-smooth(edge,.022,.093)
    const thinVein=1-smooth(vein,.006,.024)
    // Small pale crescent tips contrast with the dark outer pigment and veins.
    const spotA=Math.exp(-((x-.98)**2+(y-.74)**2)*135)
    const spotB=Math.exp(-((x-.74)**2+(y+.44)**2)*165)
    const spotC=Math.exp(-((x-.46)**2+(y+.64)**2)*195)
    const shimmer=.03*Math.sin(72*x+13*y)*Math.sin(57*y)
    const lum=clamp(.91-.62*edgeBand-.46*thinVein-.28*root+.12*Math.max(spotA,spotB,spotC)+shimmer,.115,1)
    const k=(j*size+i)*4
    data[k]=Math.round(255*lum);data[k+1]=Math.round(255*lum);data[k+2]=Math.round(255*lum);data[k+3]=255
  }
  const texture=new THREE.DataTexture(data,size,size)
  texture.colorSpace=THREE.SRGBColorSpace
  texture.magFilter=THREE.LinearFilter
  texture.minFilter=THREE.LinearFilter
  texture.generateMipmaps=false
  texture.needsUpdate=true
  return texture
}
function wingGeometry(){
  const shape=new THREE.Shape()
  outline.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath()
  const geometry=new THREE.ShapeGeometry(shape)
  const pos=geometry.getAttribute('position'),uv=geometry.getAttribute('uv')
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i)
    // Shallow cambered wing and rolled trailing edge, not a flat billboard.
    pos.setZ(i,.105*Math.sin(Math.PI*x/1.32)-.058*x*x/1.72+.025*y*x)
    uv.setXY(i,(x-uMin)/(uMax-uMin),(y-vMin)/(vMax-vMin))
  }
  pos.needsUpdate=true;uv.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere()
  return geometry
}
function bodyGeometry(){
  // Fine segmented abdomen, thorax and head, with two tiny antennae.
  const body=new THREE.LatheGeometry([
    new THREE.Vector2(0,-.56),new THREE.Vector2(.036,-.51),
    new THREE.Vector2(.067,-.40),new THREE.Vector2(.076,-.32),
    new THREE.Vector2(.071,-.26),new THREE.Vector2(.079,-.19),
    new THREE.Vector2(.087,-.12),new THREE.Vector2(.082,-.05),
    new THREE.Vector2(.108,.06),new THREE.Vector2(.101,.21),
    new THREE.Vector2(.065,.27),new THREE.Vector2(.085,.34),
    new THREE.Vector2(.078,.41),new THREE.Vector2(0,.46)
  ],7)
  const antennae=[-1,1].map(side=>{
    const a=new THREE.Vector3(side*.032,.39,0),b=new THREE.Vector3(side*.145,.67,.01)
    const g=new THREE.CylinderGeometry(.012,.017,a.distanceTo(b),5,1)
    const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize())
    g.applyQuaternion(q);g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2)
    return g
  })
  const all=[body,...antennae],merged=mergeGeometries(all)!
  all.forEach(g=>g.dispose())
  return merged
}
function rng(seed:number){let n=(seed^0xf8649c1b)>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
type Butterfly={size:number;phase:number;cx:number;cy:number;ax:number;ay:number;wx:number;wy:number;depth:number;fx:number;fy:number}
const palette=['#e4a24d','#81b0c9','#cb7698','#e9c36a','#a2b399','#a48fc7']
export default {
  kind:'effect',id:'butterflies',title:'Butterflies',
  create(ctx){
    const group=new THREE.Group();group.name='butterflies'
    const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||w<.06||h<.06||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const random=rng(ctx.seed^(ctx.mode==='back'?0x33af0d7c:0))
    const count=ctx.mobile?6:10,texture=wingTexture(ctx.mobile)
    const wingMaterial=new THREE.MeshStandardMaterial({
      color:0xffffff,map:texture,roughness:.76,metalness:0,side:THREE.DoubleSide
    })
    const bodyMaterial=new THREE.MeshStandardMaterial({color:'#3b2b28',roughness:.86,metalness:0})
    const wings=new THREE.InstancedMesh(wingGeometry(),wingMaterial,count*2)
    const bodies=new THREE.InstancedMesh(bodyGeometry(),bodyMaterial,count)
    wings.name='paired-butterfly-wings';bodies.name='segmented-butterfly-bodies'
    for(const m of [wings,bodies]){m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(m)}
    const butterflies:Butterfly[]=[]
    const broad=w>6,maxSize=Math.min(w*.17,h*.13,ctx.width*(broad?.035:.021))
    for(let i=0;i<count;i++){
      const ax=(broad?.14:.11)+.10*random(),ay=(broad?.18:.14)+.11*random(),depth=random()
      const col=(i+.25+.5*random())/count,row=((i*7)%count+.3+.4*random())/count
      butterflies.push({size:maxSize*(.64+.36*depth),phase:tau*random(),cx:broad?col:ax+(1-2*ax)*random(),cy:broad?row:ay+(1-2*ay)*random(),ax,ay,
        wx:(.24+.19*random())*(broad?1.45:1),wy:(.19+.17*random())*(broad?1.4:1),depth,fx:tau*random(),fy:tau*random()})
      const color=new THREE.Color(palette[(i+Math.floor(random()*palette.length))%palette.length])
      wings.setColorAt(2*i,color);wings.setColorAt(2*i+1,color)
    }
    const obj=new THREE.Object3D(),headingQ=new THREE.Quaternion(),flapQ=new THREE.Quaternion()
    const yAxis=new THREE.Vector3(0,1,0),zAxis=new THREE.Vector3(0,0,1)
    let last=0
    function update(frame:AssetFrame){
      if(frame.motion&&Number.isFinite(frame.time))last=frame.time
      const t=last
      for(let i=0;i<count;i++){
        const f=butterflies[i],a=f.wx*t+f.fx,b=f.wy*t+f.fy
        const nx=f.cx+f.ax*(.7*Math.sin(a)+.3*Math.sin(.57*a+f.fy))
        const ny=f.cy+f.ay*(.74*Math.cos(b)+.26*Math.sin(.66*b+f.fx))
        const dx=f.ax*f.wx*(.7*Math.cos(a)+.171*Math.cos(.57*a+f.fy))
        const dy=f.ay*f.wy*(-.74*Math.sin(b)+.1716*Math.cos(.66*b+f.fx))
        // The furthest geometric vertex is < 1.65 local units from the hinge;
        // 1.80 includes the rotated wing, body, antenna and float precision.
        const margin=1.80*f.size,sw=w-2*margin,sh=h-2*margin
        obj.position.set(minX+margin+sw*clamp(nx,0,1),minY+margin+sh*clamp(ny,0,1),.8+.085*f.depth)
        const heading=Math.atan2(dy*sh,dx*sw)-Math.PI/2+.14*Math.sin(t*.91+f.phase)
        headingQ.setFromAxisAngle(zAxis,heading)
        obj.quaternion.copy(headingQ)
        obj.scale.setScalar(f.size);obj.updateMatrix();bodies.setMatrixAt(i,obj.matrix)
        // The right wing rotates around its thorax hinge. The left uses a
        // mirrored half-turn (positive scales only), folding to the same side.
        const flap=.41+.67*Math.sin(t*(12.0+3.0*f.depth)+f.phase)
        flapQ.setFromAxisAngle(yAxis,flap);obj.quaternion.copy(headingQ).multiply(flapQ)
        obj.updateMatrix();wings.setMatrixAt(2*i,obj.matrix)
        flapQ.setFromAxisAngle(yAxis,Math.PI-flap);obj.quaternion.copy(headingQ).multiply(flapQ)
        obj.updateMatrix();wings.setMatrixAt(2*i+1,obj.matrix)
      }
      wings.instanceMatrix.needsUpdate=true;bodies.instanceMatrix.needsUpdate=true
    }
    update({time:0,delta:0,motion:true})
    // Host disposes all reachable instancing buffers, geometry, materials and map.
    return {group,update}
  }
} satisfies EffectAsset

