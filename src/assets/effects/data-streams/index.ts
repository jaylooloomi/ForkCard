import * as THREE from 'three'
import type { EffectAsset, AssetFrame } from '../../contract'

const tau=Math.PI*2
function seeded(n:number){
  let s=(n^0x6eac17d9)>>>0
  return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296}
}
const smooth=(a:number,b:number,x:number)=>{
  const t=THREE.MathUtils.clamp((x-a)/(b-a),0,1)
  return t*t*(3-2*t)
}
type XY=[number,number]
type Route={point:(u:number)=>XY;tint:THREE.Color;period:number;phase:number;fraction:number}

export default {
  kind:'effect', id:'data-streams', title:'Data Streams',
  create(ctx){
    const group=new THREE.Group();group.name='data-streams'
    const {minX,maxX,minY,maxY}=ctx.bounds,w=maxX-minX,h=maxY-minY
    if(![minX,maxX,minY,maxY,ctx.width,ctx.height].every(Number.isFinite)||
      w<.06||h<.06||ctx.width<=0||ctx.height<=0)return {group,update(){}}
    const vertical=h>=w,long=vertical?h:w,cross=vertical?w:h
    const rng=seeded(ctx.seed^(ctx.mode==='back'?0x563c18b7:0))
    const wide=w>5&&h>3,count=wide?(ctx.mobile?5:7):(ctx.mobile?3:4)
    const route:Route[]=[]
    // Normalized path positions are rounded, flowing rather than circuit's
    // orthogonal traces. A branching link leaves a lane and rejoins it.
    function surface(along:number,across:number):XY{
      return vertical?[minX+w*across,minY+h*along]:[minX+w*along,minY+h*across]
    }
    const cyan=new THREE.Color('#58b8bf'),amber=new THREE.Color('#d0a66b')
    for(let lane=0;lane<count;lane++){
      const c=(wide?.13:.19)+(wide?.74:.62)*lane/(count-1),phase=tau*rng()
      const wave=.022+.012*rng()
      const point=(u:number):XY=>surface(.095+.81*u,c+wave*Math.sin(tau*u+phase)+.012*Math.sin(tau*.5*u-phase))
      const tint=cyan.clone().lerp(amber,lane===count-1?.84:.10+.20*rng())
      route.push({point,tint,period:(wide?10:18)+(wide?6:9)*rng(),phase:rng(),fraction:1})
      if(lane===0||(!ctx.mobile&&lane===2)){
        const branch=(u:number):XY=>{
          const t=.29+.51*u
          return surface(.095+.81*t,c+wave*Math.sin(tau*t+phase)+.012*Math.sin(tau*.5*t-phase)+
            .118*Math.pow(Math.sin(Math.PI*u),2))
        }
        route.push({point:branch,tint:tint.clone().lerp(amber,.26),period:(wide?7:11)+6*rng(),phase:rng(),fraction:.51})
      }
    }
    function tangent(r:Route,t:number):XY{
      const a=r.point(Math.max(0,t-.002)),b=r.point(Math.min(1,t+.002))
      const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1
      return [dx/len,dy/len]
    }
    // All traces in one indexed mesh, with softer edges and a low opacity.
    const vertices:number[]=[],colors:number[]=[],indices:number[]=[]
    const traceWidth=Math.min(cross*.010,long*.008,wide?.025:.014)
    const n=ctx.mobile?24:40
    for(const r of route){
      const start=vertices.length/3
      for(let i=0;i<=n;i++){
        const t=i/n,p=r.point(t),d=tangent(r,t)
        const end=.25+.75*smooth(0,.12,t)*(1-smooth(.88,1,t))
        for(const [edge,weight] of [[-1,.46],[0,1],[1,.46]]){
          vertices.push(p[0]-d[1]*traceWidth*edge,p[1]+d[0]*traceWidth*edge,.745)
          colors.push(r.tint.r*weight*end,r.tint.g*weight*end,r.tint.b*weight*end)
        }
        if(i<n){const j=start+i*3;indices.push(j,j+1,j+3,j+1,j+4,j+3,j+1,j+2,j+4,j+2,j+5,j+4)}
      }
    }
    const traceGeo=new THREE.BufferGeometry()
    traceGeo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
    traceGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
    traceGeo.setIndex(indices)
    const traceMat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:wide?.37:.23,
      depthWrite:false,depthTest:true,side:THREE.DoubleSide})
    traceMat.forceSinglePass=true
    const trace=new THREE.Mesh(traceGeo,traceMat);trace.name='data-link-curves';trace.renderOrder=6
    group.add(trace)

    // Each packet is a train of 3 separated chamfered rectangular symbols;
    // their orientation follows the tangent and their tails get smaller.
    const packetGeo=new THREE.BufferGeometry()
    packetGeo.setAttribute('position',new THREE.Float32BufferAttribute([
      -.50,-.31,0,-.31,-.50,0,.31,-.50,0,.50,-.31,0,.50,.31,0,.31,.50,0,-.31,.50,0,-.50,.31,0,0,0,0
    ],3))
    packetGeo.setIndex([8,0,1,8,1,2,8,2,3,8,3,4,8,4,5,8,5,6,8,6,7,8,7,0])
    const packetMat=new THREE.MeshBasicMaterial({color:0xffffff,opacity:wide?.78:.59,transparent:true,
      depthWrite:false,depthTest:true,side:THREE.DoubleSide})
    packetMat.forceSinglePass=true
    const trains=wide?3:2,segments=3
    const packets=new THREE.InstancedMesh(packetGeo,packetMat,route.length*trains*segments)
    packets.name='segmented-moving-data-packets';packets.renderOrder=7;packets.frustumCulled=false
    packets.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    group.add(packets)
    const dummy=new THREE.Object3D(),color=new THREE.Color()
    let retained=0
    function update(f:AssetFrame){
      if(f.motion&&Number.isFinite(f.time))retained=f.time
      let index=0
      for(const r of route){
        for(let train=0;train<trains;train++){
          const u=((retained/r.period+r.phase+train/trains)%1+1)%1
          for(let part=0;part<segments;part++){
            // Fade to nearly zero before wrapping onto beginning of path.
            const raw=((u-part*.039/r.fraction)%1+1)%1
            const fade=smooth(.015,.135,raw)*(1-smooth(.865,.985,raw))
            const p=r.point(raw),d=tangent(r,raw)
            const size=[1,.78,.53][part]
            const l=Math.min(long*.026,cross*.108,wide?.17:.12)*size
            const width=Math.min(cross*.046,long*.030,wide?.095:.072)*size
            dummy.position.set(p[0],p[1],.759)
            dummy.rotation.set(0,0,Math.atan2(d[1],d[0]))
            // Scaling + color decreases luminance and size smoothly along
            // each tail, with no periodic flash or sudden path teleports.
            const scale=.001+.999*fade
            dummy.scale.set(l*scale,width*scale,1)
            dummy.updateMatrix()
            packets.setMatrixAt(index,dummy.matrix)
            color.copy(r.tint).lerp(new THREE.Color('#d7e6df'),part===0?.39:.12).multiplyScalar((.36+.64*fade)*(1-.22*part))
            packets.setColorAt(index,color)
            index++
          }
        }
      }
      packets.instanceMatrix.needsUpdate=true
      if(packets.instanceColor)packets.instanceColor.needsUpdate=true
    }
    update({time:0,delta:0,motion:true})
    return {group,update}
  }
} satisfies EffectAsset

