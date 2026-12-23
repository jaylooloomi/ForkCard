import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65}
const back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const tall={minX:1.14,maxX:2.12,minY:-3.5,maxY:2.77}
const make=(options={})=>asset.create({mode:'front',width:10,height:6.25,seed:981,mobile:true,bounds:front,...options})
const frame=(time,motion=true)=>({time,delta:1/60,motion})
const mesh=inst=>inst.group.children[0]
const dispose=inst=>inst.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
const matrix=new THREE.Matrix4()
const vector=new THREE.Vector3()
const row=(m,i)=>{m.getMatrixAt(i,matrix);return matrix.toArray()}
test('identity/draw budget and actual original condensation shader',()=>{
  assert.equal(asset.kind,'effect')
  assert.equal(asset.id,'water-droplets')
  const m=make(),d=make({mobile:false})
  try{
    for(const [i,n] of [[m,36],[d,56]]){
      assert.equal(i.group.children.length,1)
      const x=mesh(i)
      assert.ok(x.isInstancedMesh)
      assert.ok(x.material.isShaderMaterial&&x.material.transparent)
      assert.equal(x.count,n)
      assert.equal(x.geometry.index.count,6)
      assert.equal(x.material.depthWrite,false)
      assert.equal(x.material.blending,THREE.NormalBlending)
      assert.match(x.material.fragmentShader,/lowerArc/)
      assert.match(x.material.fragmentShader,/darkBelly/)
      assert.match(x.material.fragmentShader,/fresnel/)
    }
  }finally{dispose(m);dispose(d)}
})
test('bounded every quad vertex across 2160 face, layout and device frame samples',()=>{
  for(const [mode,bounds] of [['front',front],['back',back],['front',tall]])for(const mobile of [true,false]){
    const inst=make({mode,bounds,mobile})
    try{
      const m=mesh(inst),pos=m.geometry.getAttribute('position')
      for(let t=0;t<360;t++){
        inst.update(frame(t*.17-3))
        for(let j=0;j<m.count;j++){
          m.getMatrixAt(j,matrix)
          for(let k=0;k<pos.count;k++){
            vector.fromBufferAttribute(pos,k).applyMatrix4(matrix)
            assert.ok(vector.x>=bounds.minX-1e-6&&vector.x<=bounds.maxX+1e-6&&vector.y>=bounds.minY-1e-6&&vector.y<=bounds.maxY+1e-6)
          }
          const a=m.geometry.getAttribute('aVisibility').getX(j)
          assert.ok(a>=0&&a<=.9+1e-6)
        }
      }
    }finally{dispose(inst)}
  }
})
test('droplet pair actually coalesces: centers approach, upper fades, lower surface grows',()=>{
  const inst=make()
  try{
    const m=mesh(inst),vis=m.geometry.getAttribute('aVisibility')
    let maxGap=0,minGap=Infinity,minLowerR=Infinity,maxLowerR=0,merged=false,unmerged=false
    for(let t=0;t<220;t++){
      inst.update(frame(t*.13))
      const a=row(m,0),b=row(m,1)
      const gap=Math.hypot(a[12]-b[12],a[13]-b[13])
      minGap=Math.min(minGap,gap);maxGap=Math.max(maxGap,gap)
      minLowerR=Math.min(minLowerR,a[0]);maxLowerR=Math.max(maxLowerR,a[0])
      if(vis.getX(0)>.4&&vis.getX(1)<.02&&gap<.02)merged=true
      if(vis.getX(1)>.4&&gap>.06)unmerged=true
    }
    assert.ok(merged&&unmerged&&maxGap>minGap+.05)
    assert.ok(maxLowerR>minLowerR*1.1)
  }finally{dispose(inst)}
})
test('seed reproducibility, face variety, pause, nonfinite time and invalid bounds',()=>{
  const a=make(),b=make(),c=make({seed:2}),d=make({mode:'back'})
  try{
    for(const i of [a,b,c,d])i.update(frame(4.7))
    assert.deepEqual(row(mesh(a),0),row(mesh(b),0))
    assert.notDeepEqual(row(mesh(a),0),row(mesh(c),0))
    assert.notDeepEqual(row(mesh(a),0),row(mesh(d),0))
    const old=row(mesh(a),0)
    a.update(frame(8,false));assert.deepEqual(row(mesh(a),0),old)
    a.update(frame(Infinity));assert.deepEqual(row(mesh(a),0),old)
    a.update(frame(8));assert.notDeepEqual(row(mesh(a),0),old)
    for(const bounds of [{minX:0,maxX:0,minY:0,maxY:1},{minX:NaN,maxX:1,minY:0,maxY:1}])
      assert.equal(make({bounds}).group.children.length,0)
  }finally{for(const x of [a,b,c,d])dispose(x)}
})
test('ordinary host disposal reaches resources, no extra textures or callbacks',()=>{
  const inst=make()
  try{
    const m=mesh(inst)
    let calls=0
    for(const r of [m.geometry,m.material])r.addEventListener('dispose',()=>calls++)
    dispose(inst)
    assert.equal(calls,2)
    assert.equal(inst.dispose,undefined)
    assert.ok(Object.values(m.material.uniforms).every(u=>!u.value?.isTexture))
  }catch(e){dispose(inst);throw e}
})
