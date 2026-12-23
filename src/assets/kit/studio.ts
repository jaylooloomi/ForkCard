import * as THREE from 'three'
/** Product-photography light tent. A flat card under an orthographic camera reflects a narrow frontal
 * cone, so the interesting structure (soft boxes, flags, gradients) is placed inside that cone. */
export function studioEnvironment(renderer:THREE.WebGLRenderer){
 const scene=new THREE.Scene(),geo=new THREE.PlaneGeometry(1,1),mats:THREE.Material[]=[]
 const dome=new THREE.Mesh(new THREE.SphereGeometry(20,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,
  vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 d;void main(){vec3 n=normalize(d);float up=n.y*.5+.5;vec3 c=mix(vec3(.26,.22,.19),vec3(.55,.58,.63),smoothstep(.1,.95,up));c+=vec3(.30,.27,.235)*smoothstep(.1,1.,n.z);gl_FragColor=vec4(c,1.);}'}))
 scene.add(dome)
 const box=(x:number,y:number,z:number,w:number,h:number,power:number,color:number)=>{
  const c=new THREE.Color(color).multiplyScalar(power),m=new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:{c:{value:c}},vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;uniform vec3 c;void main(){vec2 e=smoothstep(vec2(1.),vec2(.62),abs(q));gl_FragColor=vec4(c,e.x*e.y);}'})
  mats.push(m);const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(w,h,1);o.lookAt(0,0,0);scene.add(o)
 }
 // +Z is toward the viewer: these are the lights a front-facing card actually mirrors.
 box(-4.4,3.6,9,5.2,3.4,3.4,0xfff1df);box(4.6,.6,9.5,1.5,8,2.1,0xe4eeff);box(.4,-4.6,9,8,1.1,1.2,0xffdfbd)
 box(-9,2,2,4,9,3.2,0xffffff);box(9,3,0,3,8,3.6,0xdfeaff);box(0,11,2,11,5,3.8,0xffffff);box(0,-9,3,9,3,.7,0xffd2a6)
 const p=new THREE.PMREMGenerator(renderer),target=p.fromScene(scene,.012);p.dispose()
 geo.dispose();dome.geometry.dispose();(dome.material as THREE.Material).dispose();for(const m of mats)m.dispose();return target
}
/** A real card is never optically flat. A barely bowed normal field sweeps reflections across it. */
export function bowNormals(geometry:THREE.BufferGeometry,amount=.17){
 const p=geometry.getAttribute('position'),n=geometry.getAttribute('normal'),v=new THREE.Vector3()
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(n,i);if(v.z<.9)continue;v.x+=p.getX(i)/5*amount;v.y+=p.getY(i)/3.125*amount*.62;v.normalize();n.setXYZ(i,v.x,v.y,v.z)}
 n.needsUpdate=true;return geometry
}
