import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=o=>asset.create({mode:'front',width:10,height:6.25,mobile:true,seed:50971,bounds:front,...o})
const frame=(time,motion=true)=>({time,delta:.1,motion})
const mesh=a=>a.group.children[0]
const release=a=>a.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
const state=a=>[Array.from(mesh(a).geometry.getAttribute('position').array),mesh(a).material.uniforms.uClock.value]
test('true continuous triangle ribbons, taper, smooth hue, mobile budget and safe shader flags',()=>{
  for(const mobile of [true,false]){
    const a=make({mobile}),m=mesh(a)
    try{
      assert.equal(a.group.children.length,1)
      assert.ok(m.isMesh&&m.material.isShaderMaterial&&m.material.transparent)
      const count=mobile?2:3,steps=mobile?48:64,verts=(steps+1)*2*count
      assert.equal(m.geometry.getAttribute('position').count,verts)
      assert.equal(m.geometry.index.count,6*count*steps)
      assert.equal(m.material.depthWrite,false);assert.equal(m.material.depthTest,true)
      assert.equal(m.material.forceSinglePass,true);assert.equal(m.material.blending,THREE.NormalBlending)
      assert.match(m.material.fragmentShader,/float core=exp/)
      assert.match(m.material.fragmentShader,/float tail=smoothstep/)
      assert.match(m.material.fragmentShader,/\.20\*vTrail/)
      assert.match(m.material.fragmentShader,/0\.,\.42/)
      const pos=m.geometry.getAttribute('position')
      const width=i=>Math.hypot(pos.getX(i)-pos.getX(i+1),pos.getY(i)-pos.getY(i+1))
      assert.ok(width(steps)>width(0)*8);assert.ok(width(steps)>width(steps*2)*8)
      assert.ok(new Set(Array.from(m.geometry.getAttribute('aHue').array)).size===count)
    }finally{release(a)}
  }
})
test('every actual ribbon vertex within safe region on front/back and compact layouts',()=>{
  const cases=[{bounds:front},{bounds:front,mobile:false},{mode:'back',bounds:back},
    {mode:'back',bounds:back,mobile:false},{bounds:{minX:0,maxX:.071,minY:.12,maxY:.198}},
    {bounds:{minX:-4,maxX:4,minY:-.15,maxY:.15}}]
  for(const c of cases){
    const a=make(c),p=mesh(a).geometry.getAttribute('position'),b=c.bounds
    try{
      for(let k=0;k<300;k++){
        a.update(frame(-20+k*.599))
        for(let j=0;j<p.count;j++){
          assert.ok(p.getX(j)>=b.minX-1e-5&&p.getX(j)<=b.maxX+1e-5)
          assert.ok(p.getY(j)>=b.minY-1e-5&&p.getY(j)<=b.maxY+1e-5)
          assert.ok(Number.isFinite(p.getZ(j)))
        }
      }
    }finally{release(a)}
  }
})
test('smooth motion and substantial curve displacement without teleport',()=>{
  const a=make({});const p=mesh(a).geometry.getAttribute('position')
  try{
    let previous=Array.from(p.array),initial=previous.slice(),maxStep=0,maxMove=0
    for(let i=1;i<=600;i++){
      a.update(frame(i*.05));const next=Array.from(p.array)
      for(let j=0;j<p.count;j++){
        const k=j*3
        maxStep=Math.max(maxStep,Math.hypot(next[k]-previous[k],next[k+1]-previous[k+1],next[k+2]-previous[k+2]))
        maxMove=Math.max(maxMove,Math.hypot(next[k]-initial[k],next[k+1]-initial[k+1]))
      }
      previous=next
    }
    assert.ok(maxStep<.08);assert.ok(maxMove>.35)
  }finally{release(a)}
})
test('seed and face vary; reduced motion freezes and invalid time ignored',()=>{
  const a=make({}),b=make({}),c=make({seed:9}),d=make({mode:'back'})
  try{
    for(const x of [a,b,c,d])x.update(frame(13.8))
    assert.deepEqual(state(a),state(b));assert.notDeepEqual(state(a),state(c));assert.notDeepEqual(state(a),state(d))
    const s=state(a);a.update(frame(100,false));assert.deepEqual(state(a),s)
    a.update(frame(Infinity));assert.deepEqual(state(a),s)
    a.update(frame(100));assert.notDeepEqual(state(a),s)
  }finally{for(const x of [a,b,c,d])release(x)}
})
test('invalid geometry empty; host owns and disposes shader and geometry',()=>{
  for(const bounds of [{minX:1,maxX:1,minY:0,maxY:1},{minX:NaN,maxX:1,minY:0,maxY:1}])
    assert.equal(make({bounds}).group.children.length,0)
  const a=make({}),m=mesh(a);let disposed=0
  for(const r of [m.geometry,m.material])r.addEventListener('dispose',()=>disposed++)
  release(a);assert.equal(disposed,2)
})

