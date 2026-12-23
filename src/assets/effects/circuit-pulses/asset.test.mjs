import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const create=(o={})=>asset.create({mode:'front',width:10,height:6.25,mobile:true,seed:50971,bounds:front,...o})
const frame=(time,motion=true)=>({time,delta:.1,motion})
const mesh=a=>a.group.children[0]
const release=a=>a.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
const snapshot=a=>[...mesh(a).geometry.attributes.position.array,...mesh(a).geometry.attributes.aTrace.array,mesh(a).material.uniforms.uCopper.value.toArray(),mesh(a).material.uniforms.uLight.value.toArray()]

test('original closed mesh trace network with connected orthogonal spurs, copper pads and gentle packet shading',()=>{
  for(const mobile of [true,false]){
    const a=create({mobile}),m=mesh(a)
    try{
      assert.equal(a.group.children.length,1)
      assert.ok(m.isMesh&&m.material.isShaderMaterial)
      assert.equal(m.geometry.userData.routeCount,mobile?2:3)
      assert.equal(m.geometry.userData.branches.length,mobile?8:18)
      assert.ok(m.geometry.index.count/3< (mobile?130:260))
      assert.equal(m.material.blending,THREE.NormalBlending)
      assert.equal(m.material.depthWrite,false)
      assert.equal(m.material.forceSinglePass,true)
      assert.match(m.material.fragmentShader,/smoothstep\(\.07\*uPeriod,\.30\*uPeriod/)
      assert.match(m.material.fragmentShader,/0\.,\.37/)
      for(const path of [...m.geometry.userData.routes,...m.geometry.userData.branches]){
        for(let i=1;i<path.length;i++){const [x0,y0]=path[i-1],[x1,y1]=path[i];assert.ok(x0===x1||y0===y1)}
      }
      for(const b of m.geometry.userData.branches) assert.ok(m.geometry.userData.routes.some(r=>r.some(p=>p[0]===b[0][0]&&p[1]===b[0][1])))
      const period=m.material.uniforms.uPeriod.value,speed=m.material.uniforms.uSpeed.value
      assert.ok(period/speed>=9&&period/speed<=14)
    }finally{release(a)}
  }
})
test('actual network branch metric is contiguous at each trunk junction',()=>{
  const a=create(),g=mesh(a).geometry
  try{
    const pts=g.userData.routes.flat()
    const traces=g.attributes.aTrace, positions=g.attributes.position
    for(const branch of g.userData.branches){
      const p=branch[0]
      assert.ok(pts.some(q=>q[0]===p[0]&&q[1]===p[1]))
      const distances=[]
      for(let k=0;k<positions.count;k+=4){
        if(traces.getZ(k)!==0)continue
        const x=(positions.getX(k)+positions.getX(k+1))/2,y=(positions.getY(k)+positions.getY(k+1))/2
        const ex=(positions.getX(k+2)+positions.getX(k+3))/2,ey=(positions.getY(k+2)+positions.getY(k+3))/2
        if(Math.hypot(x-p[0],y-p[1])<1e-6)distances.push(traces.getX(k))
        if(Math.hypot(ex-p[0],ey-p[1])<1e-6)distances.push(traces.getX(k+2))
      }
      assert.ok(distances.length>=3)
      assert.ok(distances.every(d=>Math.abs(d-distances[0])<1e-5))
    }
  }finally{release(a)}
})
test('1800 sampled frame-layout positions of every mesh vertex are safe',()=>{
  const p=new THREE.Vector3()
  for(const c of [{bounds:front},{bounds:front,mobile:false},{mode:'back',bounds:back},{bounds:{minX:.02,maxX:.10,minY:.12,maxY:.20}},{bounds:{minX:-4,maxX:4,minY:-.15,maxY:.15}}]){
    const a=create(c),m=mesh(a),b=c.bounds
    try{
      m.updateMatrixWorld(true)
      for(let k=0;k<360;k++){
        const t=-20+k*.233
        a.update(frame(t));assert.equal(m.material.uniforms.uTime.value,t)
        const pos=m.geometry.attributes.position
        for(let j=0;j<pos.count;j++){
          p.fromBufferAttribute(pos,j).applyMatrix4(m.matrixWorld)
          assert.ok(p.x>=b.minX-1e-6&&p.x<=b.maxX+1e-6)
          assert.ok(p.y>=b.minY-1e-6&&p.y<=b.maxY+1e-6)
          assert.ok(Number.isFinite(p.z))
        }
      }
    }finally{release(a)}
  }
})
test('deterministic seed and face; reduced-motion freezes actual uniform and invalid times do not advance',()=>{
  const a=create(),b=create(),c=create({seed:42}),d=create({mode:'back'})
  try{
    assert.deepEqual(snapshot(a),snapshot(b));assert.notDeepEqual(snapshot(a),snapshot(c));assert.notDeepEqual(snapshot(a),snapshot(d))
    a.update(frame(8.23));const u=mesh(a).material.uniforms.uTime
    a.update(frame(100,false));assert.equal(u.value,8.23)
    a.update(frame(NaN));assert.equal(u.value,8.23)
    a.update(frame(100));assert.equal(u.value,100)
  }finally{for(const x of[a,b,c,d])release(x)}
})
test('invalid bounds skip art and actual host owns geometry/material disposal',()=>{
  for(const bounds of[{minX:1,maxX:1,minY:0,maxY:1},{minX:NaN,maxX:1,minY:0,maxY:1}])assert.equal(create({bounds}).group.children.length,0)
  const a=create(),m=mesh(a);let disposed=0
  for(const r of[m.geometry,m.material])r.addEventListener('dispose',()=>disposed++)
  release(a);assert.equal(disposed,2)
})

