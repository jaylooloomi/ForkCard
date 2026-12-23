import * as THREE from 'three'
import type { ArtworkContext } from '../contract.ts'
export function seededParticle(seed:number) {
 let x=(seed>>>0)||1
 return ()=>{x=(Math.imul(1664525,x)+1013904223)>>>0;return x/4294967296}
}
export const cycle=(v:number)=>((v%1)+1)%1
export const clamp01=(v:number)=>Math.max(0,Math.min(1,v))
export function validParticleBounds(ctx:ArtworkContext){
 const {minX,maxX,minY,maxY}=ctx.bounds
 return [minX,maxX,minY,maxY].every(Number.isFinite)&&maxX-minX>.1&&maxY-minY>.1
}
export function insideXY(ctx:ArtworkContext,nx:number,ny:number,radius:number){
 const b=ctx.bounds
 return [(b.minX+radius)+(b.maxX-b.minX-2*radius)*clamp01(nx),(b.minY+radius)+(b.maxY-b.minY-2*radius)*clamp01(ny)] as const
}
export function quadField(count:number,fragmentShader:string){
 const geo=new THREE.PlaneGeometry(2,2)
 const intensity=new THREE.InstancedBufferAttribute(new Float32Array(count),1).setUsage(THREE.DynamicDrawUsage)
 const tint=new THREE.InstancedBufferAttribute(new Float32Array(count),1)
 geo.setAttribute('aIntensity',intensity);geo.setAttribute('aTint',tint)
 const vertexShader=`
 attribute float aIntensity;attribute float aTint;
 varying vec2 vUv;varying float vIntensity;varying float vTint;
 void main(){
  vUv=uv*2.0-1.0;vIntensity=aIntensity;vTint=aTint;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);
 }`
 const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthWrite:false,depthTest:true,toneMapped:true,side:THREE.DoubleSide})
 material.forceSinglePass=true
 const mesh=new THREE.InstancedMesh(geo,material,count);mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
 mesh.renderOrder=8
 return {mesh,intensity,tint}
}
