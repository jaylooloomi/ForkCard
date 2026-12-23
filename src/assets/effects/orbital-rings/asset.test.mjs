import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=(o={})=>asset.create({mode:'front',width:10,height:6.25,mobile:true,seed:8081,bounds:front,...o})
const frame=(time,motion=true)=>({time,delta:.1,motion})
const release=a=>a.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
const state=a=>[Array.from(a.group.children[0].geometry.getAttribute('position').array),Array.from(a.group.children[1].instanceMatrix.array)]
test('closed genuinely tilted 3D trajectories and moving markers; two draws; quiet alpha',()=>{
  for(const mobile of [true,false]){
    const a=make({mobile});const [r,m]=a.group.children
    try{
      const count=mobile?2:3,n=mobile?48:72,span=(n+1)*2,p=r.geometry.getAttribute('position')
      assert.equal(a.group.children.length,2);assert.equal(m.count,count)
      assert.equal(r.geometry.index.count,6*count*n)
      assert.ok(r.material.isShaderMaterial&&r.material.transparent&&r.material.depthTest&&!r.material.depthWrite)
      assert.equal(r.material.blending,THREE.NormalBlending)
      assert.match(r.material.fragmentShader,/0\.,\.44/)
      for(let k=0;k<count;k++){
        const start=k*span,end=start+n*2
        for(let j=0;j<2;j++){assert.ok(Math.abs(p.getX(start+j)-p.getX(end+j))<1e-6);assert.ok(Math.abs(p.getY(start+j)-p.getY(end+j))<1e-6)}
        const zs=Array.from({length:span},(_,i)=>p.getZ(start+i));assert.ok(Math.max(...zs)-Math.min(...zs)>.04)
      }
      assert.ok(r.geometry.index.count/3+m.geometry.index.count/3*count<=1200)
    }finally{release(a)}
  }
})
test('all transformed vertices stay within six safe layouts',()=>{
  const cases=[{bounds:front},{bounds:front,mobile:false},{mode:'back',bounds:back},
    {mode:'back',bounds:back,mobile:false},{bounds:{minX:.1,maxX:.17,minY:.1,maxY:.18}},
    {bounds:{minX:-4,maxX:4,minY:-.15,maxY:.15}}]
  const mat=new THREE.Matrix4(),v=new THREE.Vector3()
  for(const c of cases){
    const a=make(c),[r,m]=a.group.children,p=r.geometry.getAttribute('position'),mp=m.geometry.getAttribute('position'),b=c.bounds
    const safe=(x,y)=>{assert.ok(x>=b.minX-1e-5&&x<=b.maxX+1e-5);assert.ok(y>=b.minY-1e-5&&y<=b.maxY+1e-5)}
    try{for(let n=0;n<240;n++){
      a.update(frame(-4+n*.43))
      for(let j=0;j<p.count;j++)safe(p.getX(j),p.getY(j))
      for(let i=0;i<m.count;i++){m.getMatrixAt(i,mat);for(let j=0;j<mp.count;j++){v.fromBufferAttribute(mp,j).applyMatrix4(mat);safe(v.x,v.y)}}
    }}finally{release(a)}
  }
})
test('seed, face, smooth trajectories and reduced motion freeze',()=>{
  const a=make(),b=make(),c=make({seed:3}),d=make({mode:'back'})
  try{
    for(const x of [a,b,c,d])x.update(frame(10))
    assert.deepEqual(state(a),state(b));assert.notDeepEqual(state(a),state(c));assert.notDeepEqual(state(a),state(d))
    const before=state(a);a.update(frame(20,false));assert.deepEqual(state(a),before)
    a.update(frame(NaN));assert.deepEqual(state(a),before)
    a.update(frame(10.01));const after=state(a);assert.notDeepEqual(before,after)
    assert.ok(Math.max(...after[0].map((v,i)=>Math.abs(v-before[0][i])))<.01)
    a.update(frame(20));assert.notDeepEqual(state(a),before)
  }finally{for(const x of [a,b,c,d])release(x)}
})
test('invalid bounds gracefully empty; host disposes all four resources',()=>{
  assert.equal(make({bounds:{minX:1,maxX:1,minY:0,maxY:1}}).group.children.length,0)
  const a=make();let n=0
  for(const mesh of a.group.children)for(const r of [mesh.geometry,mesh.material])r.addEventListener('dispose',()=>n++)
  release(a);assert.equal(n,4)
})
