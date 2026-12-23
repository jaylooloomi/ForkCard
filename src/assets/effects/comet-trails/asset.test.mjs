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
test('one or two pearl nuclei with genuine curved long dusty wake, two draws',()=>{
  for(const mobile of [true,false]){
    const a=make({mobile}),[r,m]=a.group.children
    try{
      const count=mobile?1:2,n=mobile?48:64,stride=(n+1)*2,p=r.geometry.getAttribute('position')
      assert.equal(a.group.children.length,2);assert.equal(m.count,count)
      assert.equal(r.geometry.index.count,6*count*n)
      for(const o of [r,m]){
        assert.ok(o.material.isShaderMaterial&&o.material.transparent&&o.material.depthTest&&!o.material.depthWrite)
        assert.equal(o.material.blending,THREE.NormalBlending)
      }
      const mid=j=>new THREE.Vector3((p.getX(j)+p.getX(j+1))/2,(p.getY(j)+p.getY(j+1))/2,(p.getZ(j)+p.getZ(j+1))/2)
      for(let k=0;k<count;k++){
        const start=k*stride
        const head=mid(start),middle=mid(start+n),end=mid(start+n*2)
        const curving=middle.clone().sub(head).cross(end.clone().sub(head)).length()
        assert.ok(curving>.01)
        const pose=new THREE.Matrix4();m.getMatrixAt(k,pose)
        const nucleus=new THREE.Vector3().setFromMatrixPosition(pose)
        assert.ok(Math.hypot(head.x-nucleus.x,head.y-nucleus.y)<1e-5)
      }
      assert.ok(r.geometry.index.count/3+m.geometry.index.count/3*count<=260)
      assert.match(r.material.fragmentShader,/smoothstep\(\.68,1\.,age\)/);assert.match(m.material.fragmentShader,/0\.,\.73/)
    }finally{release(a)}
  }
})
test('all vertices, including rotated head quads, remain within six safe layouts',()=>{
  const cases=[{bounds:front},{bounds:front,mobile:false},{mode:'back',bounds:back},{mode:'back',bounds:back,mobile:false},
    {bounds:{minX:.1,maxX:.17,minY:.1,maxY:.18}},{bounds:{minX:-4,maxX:4,minY:-.15,maxY:.15}}]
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
test('seed/face determinism and slow continuous trajectories; reduced-motion freeze and nonfinite clocks',()=>{
  const a=make(),b=make(),c=make({seed:3}),d=make({mode:'back'})
  try{
    for(const x of [a,b,c,d])x.update(frame(10))
    assert.deepEqual(state(a),state(b));assert.notDeepEqual(state(a),state(c));assert.notDeepEqual(state(a),state(d))
    const before=state(a);a.update(frame(20,false));assert.deepEqual(state(a),before)
    a.update(frame(NaN));assert.deepEqual(state(a),before)
    a.update(frame(10.01));const after=state(a);assert.notDeepEqual(before,after)
    assert.ok(Math.max(...after[0].map((v,i)=>Math.abs(v-before[0][i])))<.005)
    a.update(frame(20));assert.notDeepEqual(state(a),before)
  }finally{for(const x of [a,b,c,d])release(x)}
})
test('invalid bounds empty; host disposes all four resources once',()=>{
  assert.equal(make({bounds:{minX:1,maxX:1,minY:0,maxY:1}}).group.children.length,0)
  const a=make();let n=0
  for(const mesh of a.group.children)for(const r of [mesh.geometry,mesh.material])r.addEventListener('dispose',()=>n++)
  release(a);assert.equal(n,4)
})
