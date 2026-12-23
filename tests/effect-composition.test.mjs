import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { disposeArt, maskEffectArt } from '../src/assets/runtime.ts'
test('soft opacity mask preserves typography and QR and independent face-specific program keys',()=>{
 const a=new THREE.MeshBasicMaterial(),b=new THREE.MeshBasicMaterial()
 const one=new THREE.Group(),two=new THREE.Group()
 const plane=new THREE.PlaneGeometry(1,1)
 one.add(new THREE.Mesh(plane,a));two.add(new THREE.Mesh(plane,b))
 maskEffectArt(one,'front');maskEffectArt(two,'back')
 const x={vertexShader:THREE.ShaderLib.basic.vertexShader,fragmentShader:THREE.ShaderLib.basic.fragmentShader,uniforms:{}}
 const y={...x};a.onBeforeCompile(x,{});b.onBeforeCompile(y,{})
 assert.notEqual(a.customProgramCacheKey(),b.customProgramCacheKey())
 assert.match(x.fragmentShader,/float qrMask=0\.0/)
 assert.match(y.fragmentShader,/float qrMask=smoothstep\(.68,.76,p.x\)\*smoothstep\(.48,.60,p.y\)/)
 assert.match(y.fragmentShader,/\(\.96-\.51\*copyMask\)\*\(1\.0-\.98\*qrMask\)/)
 disposeArt(one);b.dispose()
})
