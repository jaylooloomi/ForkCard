import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { EffectAsset } from '../../contract'

const TAU=Math.PI*2
const clamp=(v:number,l:number,h:number)=>Math.max(l,Math.min(h,v))
const fract=(v:number)=>v-Math.floor(v)
function random(seed:number){
  let s=(seed^0x437dcff)>>>0
  return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
}
// Open, tapering lantern envelope held by curved wicker ribs and thin end rings.
const profile=[[-.88,.29],[-.80,.36],[-.64,.48],[-.39,.59],[-.08,.64],[.24,.63],[.50,.57],[.72,.45],[.87,.30],[.93,.23]]
function envelope(mobile:boolean){
  const pts=profile.map(([y,r])=>new THREE.Vector2(r,y))
  const g=new THREE.LatheGeometry(pts,mobile?16:24)
  g.computeBoundingSphere()
  return g
}
function skeleton(mobile:boolean){
  const items:THREE.BufferGeometry[]=[]
  const ribs=mobile?6:8
  // Long moulding ribs follow the real envelope profile. They sit just above the paper.
  for(let i=0;i<ribs;i++){
    const angle=i*TAU/ribs
    const path=new THREE.CatmullRomCurve3(profile.map(([y,r])=>new THREE.Vector3((r+.007)*Math.cos(angle),y,(r+.007)*Math.sin(angle))))
    items.push(new THREE.TubeGeometry(path,mobile?10:16,.012,mobile?4:6,false))
  }
  for(const [y,r] of [[-.88,.29],[.93,.23],[-.64,.48],[.72,.45]]){
    const ring=new THREE.TorusGeometry(r,.019,mobile?4:6,mobile?20:32)
    ring.rotateX(Math.PI/2);ring.translate(0,y,0);items.push(ring)
  }
  const g=mergeGeometries(items)!
  for(const i of items)i.dispose()
  g.computeBoundingSphere()
  return g
}
/** Warm uneven paper pigment and fine cellulose. This isn't a flame: the
 * lantern is illuminated by steady, diffuse light only. */
function paper(seed:number,mobile:boolean){
  const n=mobile?64:96, data=new Uint8Array(n*n*4),rand=random(seed^0x9305d2)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=(i+.5)/n,v=(j+.5)/n
    const grain=(rand()-.5)*7
    const fiber=Math.pow(.5+.5*Math.sin(u*TAU*19+1.6*Math.sin(v*TAU*3)),9)*4
    const pool=1-Math.pow(Math.abs(v-.43),1.5)
    const folds=4*Math.cos(u*TAU*6)*Math.sin(v*Math.PI)
    const p=(j*n+i)*4
    data[p]=Math.round(clamp(229+pool*22+grain-fiber+folds,0,255))
    data[p+1]=Math.round(clamp(168+pool*37+grain-fiber+folds,0,255))
    data[p+2]=Math.round(clamp(97+pool*49+grain-fiber+folds,0,255))
    data[p+3]=255
  }
  const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat)
  t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true
  return t
}
type Lantern={phase:number; lane:number;size:number;speed:number;angle:number;sway:number;depth:number}
const effect={
  kind:'effect',id:'floating-lanterns',title:'Floating Lanterns',
  create(ctx){
    const group=new THREE.Group();group.name='floating-lanterns'
    const {minX,maxX,minY,maxY}=ctx.bounds
    const width=maxX-minX,height=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||width<.06||height<.06||ctx.width<=0||ctx.height<=0)return{group,update(){}}
    const mobile=ctx.mobile,count=mobile?4:7,rand=random(ctx.seed^(ctx.mode==='back'?0x6198:0))
    const body=envelope(mobile),frame=skeleton(mobile),texture=paper(ctx.seed,mobile)
    const paperMat=new THREE.MeshPhysicalMaterial({color:0xffe2ad,map:texture,emissive:0xffbb63,emissiveMap:texture,emissiveIntensity:.46,
      roughness:.88,metalness:0,transparent:true,opacity:.91,depthWrite:false,side:THREE.DoubleSide,
      sheen:.30,sheenColor:0xffe1b9,sheenRoughness:.9})
    const ribMat=new THREE.MeshStandardMaterial({color:0x865d35,metalness:0,roughness:.82})
    const shell=new THREE.InstancedMesh(body,paperMat,count)
    const ribs=new THREE.InstancedMesh(frame,ribMat,count)
    shell.name='lit-paper-lanterns';ribs.name='wicker-lantern-ribs'
    for(const mesh of [shell,ribs]){mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;group.add(mesh)}
    const radius=Math.max(body.boundingSphere!.radius+body.boundingSphere!.center.length(),frame.boundingSphere!.radius+frame.boundingSphere!.center.length())*1.06
    const broad=width>6,big=Math.min(width*.16,height*.12,ctx.width*(broad?.041:.025))
    const lanterns:Lantern[]=[]
    const pigments=['#fff0ce','#ffd38f','#f9bd92','#ffebbd']
    for(let i=0;i<count;i++){
      const depth=.55+.45*rand()
      lanterns.push({phase:fract((i+rand()*.4)/count),lane:broad?(i+.15+.7*rand())/count:.13+.74*rand(),size:big*(.68+.32*depth),
        speed:(.035+.017*rand())*(broad?1.36:1),angle:rand()*TAU,sway:.07+.09*rand(),depth})
      shell.setColorAt(i,new THREE.Color(pigments[i%pigments.length]))
    }
    shell.instanceColor!.needsUpdate=true
    const pose=new THREE.Object3D()
    function place(time:number){
      for(let i=0;i<count;i++){
        const l=lanterns[i],cycle=fract(l.phase+l.speed*time),m=l.size*radius
        const fade=THREE.MathUtils.smoothstep(cycle,0,.10)*(1-THREE.MathUtils.smoothstep(cycle,.88,1))
        const x=minX+m+l.lane*(width-2*m)+width*l.sway*Math.sin(l.angle+time*.25)
        const y=minY+m+cycle*(height-2*m)
        pose.position.set(clamp(x,minX+m,maxX-m),clamp(y,minY+m,maxY-m),.76+.18*l.depth)
        pose.rotation.set(.10*Math.sin(l.angle+time*.32),l.angle+time*.19,.13*Math.sin(time*.43+l.angle))
        pose.scale.setScalar(l.size*Math.max(.001,fade))
        pose.updateMatrix();shell.setMatrixAt(i,pose.matrix);ribs.setMatrixAt(i,pose.matrix)
      }
      shell.instanceMatrix.needsUpdate=true;ribs.instanceMatrix.needsUpdate=true
    }
    place(0)
    // The host owns all reachable geometries, maps and materials including the shared emissive map.
    return {group,update(f){if(f.motion&&Number.isFinite(f.time))place(f.time)}}
  }
} satisfies EffectAsset
export default effect
