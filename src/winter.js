import {beds} from './rozvazha.js';
import * as T from 'three';

// All fir tips, ornaments and bulbs share their respective geometry.
export function dressForWinter(scene) {
  const tips = [], ornaments = [], lights = [], banks = [];
  let seed = 2512;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pine = ['#244c40', '#356352', '#507765', '#749484'];
  const enamel = ['#ac2436', '#d7a64a', '#8c2632', '#eed29a'];
  const lamp = ['#fff2c7', '#ffce85', '#fff8df'];
  function instance(list, x, y, z, scale, rotation, color) {
    list.push({x, y, z, scale, rotation, color});
  }
  function ball(list, x, y, z, r, colors) {
    instance(list,x,y,z,[r,r,r],[0,0,0],colors[Math.floor(random()*colors.length)]);
  }
  function greenery(x,y,z,size) {
    for(let i=0;i<5;i++) {
      const tilt = (random()-.5)*2.4;
      instance(tips,x,y,z,[size*.28,size,size*.28],[tilt,random()*6.28,(random()-.5)*2.7],pine[i%4]);
    }
  }
  function swag(start,end,sag,loops) {
    const steps=Math.ceil(start.distanceTo(end)*18);
    for(let i=0;i<=steps;i++) {
      const t=i/steps, p=start.clone().lerp(end,t);
      p.y-=sag*Math.abs(Math.sin(t*loops*Math.PI));
      greenery(p.x,p.y,p.z,.17);
      if(i%3===0) ball(lights,p.x,p.y-.06,p.z+.035,.021,lamp);
      if(i%8===2) ball(ornaments,p.x,p.y-.105,p.z,.048,enamel);
    }
  }
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  swag(v(-2.1,3.35,6.16),v(2.1,3.35,6.16),.26,3);
  for(const x of [-1.81,1.81]) swag(v(x,2.92,-3.8),v(x,2.92,4.7),.21,5);
  // A wreath hangs beside the entrance; the centre of the window stays clear.
  for(let i=0;i<44;i++) {
    const a=i*Math.PI/22,x=.30+.22*Math.cos(a),y=2.12+.22*Math.sin(a);
    greenery(x,y,5.13,.14);
    if(i%5===0) ball(ornaments,x,y,5.18,.029,enamel);
  }
  // A layered spruce at the left of the storefront, away from the doorway.
  for(let tier=0;tier<14;tier++) {
    const radius=.63*(1-tier/15), count=Math.ceil(radius*65);
    for(let i=0;i<count;i++) {
      const a=i*2*Math.PI/count+tier*.63;
      const x=-2.58+radius*Math.cos(a), y=.28+tier*.135, z=6.62+radius*Math.sin(a);
      instance(tips,x,y,z,[radius*.35+.05,.53,radius*.35+.05],[Math.cos(a)*.38,0,-Math.sin(a)*.38],pine[i%4]);
      if(i%7===0) ball(lights,x,y+.04,z,.025,lamp);
      if(i%11===2) ball(ornaments,x,y-.02,z,.055,enamel);
    }
  }
  ball(ornaments,-2.58,2.29,6.62,.087,['#e3b04f']);
  for(const centre of beds) {
    for(let i=0;i<22;i++) instance(banks,centre+(random()-.5)*9,.20,11+(random()-.5)*1.0,
      [.55+random()*.4,.08+random()*.14,.38+random()*.26],[0,random()*3,0],'#edf4f7');
  }
  const sphere=new T.SphereGeometry(1,10,8),dummy=new T.Object3D(),color=new T.Color();
  function batch(name,list,geometry,material) {
    const mesh=new T.InstancedMesh(geometry,material,list.length);
    mesh.name=name;
    list.forEach((item,i)=>{
      dummy.position.set(item.x,item.y,item.z);dummy.scale.fromArray(item.scale);
      dummy.rotation.set(...item.rotation);dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,color.set(item.color));
    });
    scene.add(mesh);
  }
  batch('fir-sprigs',tips,new T.ConeGeometry(1,1,7),new T.MeshStandardMaterial({roughness:.92}));
  batch('lacquered-baubles',ornaments,sphere,new T.MeshStandardMaterial({roughness:.21,metalness:.58}));
  batch('fairy-lights',lights,sphere,new T.MeshBasicMaterial({toneMapped:false}));
  batch('snow-banks',banks,sphere,new T.MeshStandardMaterial({roughness:.92}));
  const positions=new Float32Array(6000*3);
  for(let i=0;i<positions.length;i+=3) {
    positions[i]=random()*167-40;positions[i+1]=random()*18;positions[i+2]=6.25+random()*22;
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time:{value:0}},
    vertexShader:`uniform float time; varying float alpha;
      void main(){vec3 p=position;float seed=fract(sin(p.x*7.13+p.z)*437.5);
      p.y=mod(p.y-time*(.55+seed*.7),18.);
      p.x+=.42*sin(time*.68+p.y*.4+seed*6.28);
      vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp((22.+seed*24.)/max(.5,-mv.z),1.3,8.);
      alpha=(.48+.40*seed)*smoothstep(0.,.30,p.y);}`,
    fragmentShader:`varying float alpha;void main(){float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(.95,.97,1.,alpha*(1.-smoothstep(.16,.5,r)));}`
  });
  const snow=new T.Points(geometry,material);snow.name='outdoor-snowfall';scene.add(snow);
  return dt=>{material.uniforms.time.value+=dt;};
}
