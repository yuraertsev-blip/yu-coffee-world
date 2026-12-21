import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {batchStatic} from './optimize.js';
import {street} from './rozvazha.js';

// Distant road traffic shares a small set of car bodies, wheels and trim.
function vehicle(color,lights){
 const car=new T.Group();
 const trim=new T.MeshStandardMaterial({color:'#191e26',roughness:.48});
 const paint=new T.MeshStandardMaterial({color,metalness:.43,roughness:.23});
 const windows=new T.MeshStandardMaterial({color:'#283946',metalness:.42,roughness:.14});
 const red=new T.MeshStandardMaterial({color:'#a7271e',emissive:'#ff3412',emissiveIntensity:.71});
 function panel(x,y,z,w,h,d,m,r=.03){
  const mesh=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,r),m);
  mesh.position.set(x,y,z);car.add(mesh);return mesh;
 }
 panel(0,.62,0,4.54,.65,1.81,paint,.21);
 panel(-.18,1.04,0,2.88,.8,1.64,windows,.34);
 panel(-.19,1.42,0,1.86,.081,1.24,paint,.04);
 panel(2.242,.587,0,.074,.27,.87,trim);
 for(const side of [-1,1]){
  panel(-.22,1.15,.82*side,.102,.48,.048,trim);
  panel(.91,1.05,.916*side,.16,.13,.28,paint,.06);
  panel(2.21,.766,.616*side,.115,.132,.434,lights);
  panel(-2.218,.744,.63*side,.125,.198,.39,red);
  for(const end of [-1,1]){
   const tire=new T.Mesh(new T.CylinderGeometry(.336,.336,.21,18),trim);
   tire.rotation.x=Math.PI/2;tire.position.set(end*1.44,.339,side*.824);car.add(tire);
   const hub=new T.Mesh(new T.CylinderGeometry(.211,.211,.016,16),paint);
   hub.rotation.x=Math.PI/2;hub.position.set(end*1.44,.339,side*.94);car.add(hub);
  }
 }
 batchStatic(car);return car;
}
export function streetLighting(scene,world){
 const dusk=new T.Group();scene.add(dusk);dusk.visible=false;
 const gradient=document.createElement('canvas');gradient.width=gradient.height=128;
 const ctx=gradient.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'#ffdea5');g.addColorStop(.14,'#ffc47199');g.addColorStop(.42,'#ffa76032');g.addColorStop(1,'#ffa76000');
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
 const map=new T.CanvasTexture(gradient);map.colorSpace=T.SRGBColorSpace;
 const halo=new T.SpriteMaterial({map,transparent:true,opacity:.72,depthWrite:false,blending:T.AdditiveBlending});
 const glow=new T.MeshBasicMaterial({map,transparent:true,opacity:.57,depthWrite:false,blending:T.AdditiveBlending});
 const plane=new T.PlaneGeometry(1,1);
 function lamp(x,y,z,size){
  const light=new T.Sprite(halo);light.position.set(x,y,z);light.scale.setScalar(size);dusk.add(light);
  const pool=new T.Mesh(plane,glow);pool.rotation.x=-Math.PI/2;pool.position.set(x,.001,z);pool.scale.set(9,7,1);dusk.add(pool);
 }
 for(const x of world.boulevard.lamps)lamp(x,4.93,24.95,3.8);
 for(let x=-27;x<=57;x+=6.8)lamp(x,3.17,6.03,1.66);
 const lights=new T.MeshStandardMaterial({color:'#fff8e0',emissive:'#fff1d2'});
 const templates=['#eee8df','#4a6078','#792823','#272c36'].map(c=>vehicle(c,lights));
 const traffic=Array.from({length:14},(_,i)=>{
  const lane=i%4,dir=lane<2?-1:1;
  const car=templates[(i+Math.floor(i/4))%4].clone();
  car.position.set(-142+i*23,-.13,street.road+(lane-1.5)*3.48);car.rotation.y=dir<0?Math.PI:0;
  scene.add(car);return {car,speed:dir*(7+lane*.78)};
 });
 const sky=new T.Mesh(new T.SphereGeometry(144,40,20),new T.ShaderMaterial({
  uniforms:{horizon:{value:scene.fog.color},zenith:{value:new T.Color('#4c89bd')}},
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 dir;uniform vec3 horizon,zenith;
  void main(){vec3 v=normalize(dir);float h=smoothstep(-.05,.68,v.y);
   vec3 tint=mix(horizon,zenith,h);
   float sun=max(0.,dot(v,normalize(vec3(-26.,21.,17.))));
   gl_FragColor=vec4(tint+vec3(1.,.72,.39)*pow(sun,60.)*.64,1.);
   #include <colorspace_fragment>
  }`
 }));
 scene.add(sky);
 const accent=new T.PointLight('#ffbb7d',0,7,2);accent.position.set(1,2.8,6.8);scene.add(accent);
 return (dt,camera,night)=>{
  sky.position.copy(camera.position);
  if(night!==dusk.visible){
   dusk.visible=night;sky.material.uniforms.zenith.value.set(night?'#101b38':'#4c89bd');
   accent.intensity=night?13:0;lights.emissiveIntensity=night?4:.42;
  }
  for(const {car,speed} of traffic){
   car.position.x=T.MathUtils.euclideanModulo(car.position.x+speed*dt+144,330)-144;
   car.visible=Math.abs(car.position.x-camera.position.x)<103&&camera.position.z>3;
  }
 };
}
