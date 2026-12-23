import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import asset from './index.ts'
const front={minX:3.45,maxX:4.72,minY:-1.65,maxY:1.65},back={minX:3.45,maxX:4.72,minY:-2.75,maxY:-.75}
const make=(o={})=>asset.create({mode:'front',width:10,height:6.25,seed:619,mobile:true,bounds:front,...o})
const frame=(time,motion=true)=>({time,delta:.016,motion})
function free(a){a.group.traverse(o=>{if(o.isInstancedMesh){o.dispose();o.geometry.dispose();o.material.dispose()}})}
const read=a=>Array.from(a.group.children[0].instanceMatrix.array)
test('actual seeded tapered tridimensional achene, stalk and radiating pappus',()=>{
  const a=make(),b=make({mobile:false})
  try{
    const m=a.group.children[0],d=b.group.children[0],p=m.geometry.attributes.position,c=m.geometry.attributes.color
    assert.ok(m.isInstancedMesh);assert.equal(a.group.children.length,1);assert.equal(m.count,8);assert.equal(d.count,13)
    assert.equal(m.material.isMeshStandardMaterial,true);assert.equal(m.material.vertexColors,true)
    assert.ok(p.count/3*m.count<2400);assert.ok(d.geometry.attributes.position.count/3*d.count<5500)
    let low=Infinity,high=-Infinity,minZ=Infinity,maxZ=-Infinity,r=0,brown=0,ivory=0
    for(let i=0;i<p.count;i++){let y=p.getY(i);low=Math.min(low,y);high=Math.max(high,y);minZ=Math.min(minZ,p.getZ(i));maxZ=Math.max(maxZ,p.getZ(i));r=Math.max(r,Math.hypot(p.getX(i),p.getZ(i)));if(y<-.3&&c.getX(i)<.3)brown++;if(y>.35&&c.getX(i)>.7)ivory++}
    assert.ok(low<-.60&&high>.60&&minZ<-.6&&maxZ>.6&&r>.75);assert.ok(brown>0&&ivory>50)
  }finally{free(a);free(b)}
})
test('all true transformed vertices fit mobile/desktop and front/back reserved bounds',()=>{
  const layouts=[{bounds:front},{bounds:back,mode:'back'},{bounds:front,mobile:false},{bounds:back,mobile:false,mode:'back'},
   {bounds:{minX:2.08,maxX:2.84,minY:-3.4,maxY:2.1},width:6.25,height:10},{bounds:{minX:0,maxX:.076,minY:0,maxY:.08}}]
  const mat=new THREE.Matrix4(),v=new THREE.Vector3()
  for(const spec of layouts){
    const a=make(spec),m=a.group.children[0],p=m.geometry.attributes.position,b=spec.bounds
    try{for(let k=0;k<180;k++){a.update(frame(-17+k*.28));for(let i=0;i<m.count;i++){m.getMatrixAt(i,mat);for(let j=0;j<p.count;j++){
      v.fromBufferAttribute(p,j).applyMatrix4(mat)
      assert.ok(v.x>=b.minX-2e-5&&v.x<=b.maxX+2e-5&&v.y>=b.minY-2e-5&&v.y<=b.maxY+2e-5&&Number.isFinite(v.z))
    }}}}finally{free(a)}
  }
})
test('seed and face deterministic, buoyant motion rotates, low-motion and invalid time freeze',()=>{
  const a=make(),b=make(),c=make({seed:27}),d=make({mode:'back'})
  try{
    for(const s of [a,b,c,d])s.update(frame(1.5))
    assert.deepEqual(read(a),read(b));assert.notDeepEqual(read(a),read(c));assert.notDeepEqual(read(a),read(d))
    const before=read(a);a.update(frame(1.95));const after=read(a)
    assert.notDeepEqual(before,after);assert.ok(after[13]>before[13])
    a.update(frame(700,false));assert.deepEqual(read(a),after)
    a.update(frame(Infinity));assert.deepEqual(read(a),after)
  }finally{for(const x of [a,b,c,d])free(x)}
})
test('invalid dimensions leave empty scene; host owns and can dispose resources once',()=>{
  assert.equal(make({bounds:{minX:0,maxX:0,minY:0,maxY:1}}).group.children.length,0)
  assert.equal(make({bounds:{minX:NaN,maxX:1,minY:0,maxY:1}}).group.children.length,0)
  const a=make(),m=a.group.children[0];let disposals=0
  for(const r of [m,m.geometry,m.material])r.addEventListener('dispose',()=>disposals++)
  free(a);assert.equal(disposals,3)
})

