import * as T from 'three';
import {preset} from './look.js';
import {makeActor,contactShadow,combine} from './street-actor.js';

// Capsule-shaped circuits on the two sides of the raised beds. The far
// pavement has room for a family of three to pass another group.
export const routes=[
 {left:-12,right:56,z:8.64,r:.8,speed:1.04},
 {left:-31,right:115,z:14.66,r:1.32,speed:1.24},
 {left:60,right:115,z:9.83,r:1.05,speed:.92}
];
export function pathAt(route,distance,offset=0){
 const {left,right,z,r}=route,len=right-left,half=len+Math.PI*r;
 let s=T.MathUtils.euclideanModulo(distance,2*half);
 const back=s>=half;if(back)s-=half;
 const angle=Math.max(0,(s-len)/r);
 const x=s<len?(back?right-s:left+s):(back?left:right)+(back?-1:1)*(r+offset)*Math.sin(angle);
 return {x,z:z+(back?1:-1)*(r+offset)*Math.cos(angle),yaw:(back?-1:1)*Math.PI/2-angle};
}
function pet(kind){
 const root=new T.Group(),body=new T.Group(),tail=new T.Group(),head=new T.Group(),legs=[];
 const cat=kind==='cat',corgi=kind==='corgi',husky=kind==='husky';
 root.name=kind;root.add(contactShadow(.65,1.08),body);body.add(head,tail);
 const fur=cat?'#bc7743':husky?'#4b5362':corgi?'#dd8b3c':'#ad7951',cream='#fff0d6',dark='#251e1a';
 const materials=new Map();
 function part(parent,color,x,y,z,w,h,d,cone=false){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color}));
  const mesh=new T.Mesh(cone?new T.ConeGeometry(1,2,12):new T.SphereGeometry(1,14,10),materials.get(color));
  mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
 }
 const y=corgi?.245:.36;
 part(body,fur,0,y,0,.148,.154,.345);
 part(body,cream,0,y-.045,.168,.126,.118,.188);
 part(body,fur,0,y+.105,.219,.132,.179,.137);
 part(body,'#9b2128',0,y+.16,.234,.141,.04,.143);
 part(body,'#dca95e',0,y+.129,.374,.024,.027,.014);
 head.position.set(0,y+.245,.284);
 part(head,fur,0,0,0,.164,.149,.159);
 for(const s of [-1,1]){
  const ear=kind==='retriever';
  part(head,fur,.112*s,ear?-.023:.139,-.022,.069,.113,.057,!ear).rotation.z=-s*.24;
  if(!ear)part(head,'#b57663',.116*s,.142,.006,.04,.073,.035,true).rotation.z=-s*.24;
  part(head,cream,s*.062,-.046,.102,.084,.071,.069);
  part(head,dark,.072*s,.019,.139,.022,.025,.017);
  part(head,cream,.072*s-.004,.027,.154,.006,.007,.004);
  for(const end of [-1,1]){
   const leg=new T.Group();body.add(leg);leg.position.set(s*.086,y-.028,.209*end);
   part(leg,fur,0,-y*.28,0,.059,y*.43,.069);
   part(leg,cream,0,-y*.59,0,.044,y*.237,.048);
   part(leg,cream,0,-y+.066,.018,.051,.041,.08);
   legs.push({leg,sign:s*end});
  }
 }
 part(head,cream,0,-.045,.159,.079,.063,cat?.042:.098);
 part(head,dark,0,-.034,cat?.204:.252,.037,.026,.023);
 tail.position.set(0,y+.04,-.259);
 const length=cat?9:corgi?3:6;
 for(let i=0;i<length;i++){
  const radius=cat?.025:.063-i*.003;
  part(tail,i>=length-2?cream:fur,0,(cat?.051:.034)*i,-.04*i+.002*i*i,radius,radius+.025,radius+.022);
 }
 combine(body);root.scale.setScalar(cat?.53:corgi?.78:husky?1.12:1.02);
 return {group:root,step(t){
  const phase=t*(cat?12:9);body.position.y=Math.abs(Math.sin(phase))*.018;
  legs.forEach(({leg,sign})=>leg.rotation.x=sign*Math.sin(phase)*.52);
  head.rotation.y=.23*Math.sin(t*2);tail.rotation.y=.65*Math.sin(t*5);
 }};
}
const child={age:'child',height:117,extra:2,coat:0,top:2},elder={age:'senior',height:163,hair:7,extra:5,coat:1};
export const parties=[
 [0,6,[[1],[5,{extra:3,coat:3}]]],
 [0,18,[[7,{coat:4,extra:8,hat:2,cut:3,shoes:1}]],'corgi'],
 [0,51,[[9,{...elder,coat:6,hat:3}]]],
 [0,85,[[3,{coat:0}],[0,{...child,top:7}]]],
 [0,106,[[8,{coat:2}]]],
 [1,28,[[6,{coat:8,cut:1}],[2,child],[4,{coat:7,hat:5}]]],
 [1,49,[[2,{coat:5,extra:7,cut:2}]],'husky'],
 [1,85,[[5,{...elder,top:4}],[3,elder]]],
 [1,122,[[1,{top:1}]],'cat'],
 [1,168,[[6,{top:2,extra:4}],[7]]],
 [1,217,[[9,{hair:5}]],'retriever'],
 [1,264,[[0],[8,{extra:4,top:5}]],'cat'],
 [2,13,[[4,{extra:1}]],'retriever'],
 [2,46,[[8],[3,{...child,top:0}]]],
 [2,92,[[9,elder]],'corgi']
];
export function installPromenade(scene){
 const visitors=[];
 for(const [lane,start,people,kind] of parties){
  const n=people.length+(kind?1:0);
  for(let i=0;i<n;i++){
   const human=people[i],offset=(i-(n-1)/2)*(n===3?.69:.72);
   const v={route:routes[lane],start:start+(human?-.18*i:.53),offset,human};
   if(!human){v.actor=pet(kind);scene.add(v.actor.group)}
   visitors.push(v);
  }
 }
 let elapsed=0;
 const frustum=new T.Frustum(),matrix=new T.Matrix4(),sphere=new T.Sphere(new T.Vector3(),1.42);
 return (dt,camera)=>{
  elapsed+=dt;
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  let loading=false;
  for(const v of visitors){
   const {route,offset,start}=v;
   const {x,z,yaw}=pathAt(route,start+elapsed*route.speed,offset);
   sphere.center.set(x,.94,z);
   const visible=sphere.center.distanceToSquared(camera.position)<44**2&&frustum.intersectsSphere(sphere);
   if(!v.actor){
    if(visible&&!v.pending&&!loading){
     const [id,mods]=v.human;
     loading=v.pending=true;
     makeActor({...preset(id),...mods},mods?.age,true).then(a=>{
      v.actor=a;a.group.name='passer-by';a.group.visible=false;scene.add(a.group);
     }).catch(console.error);
    }
    continue;
   }
   const g=v.actor.group;g.visible=visible;
   if(!visible)continue;
   g.position.set(x,0,z);g.rotation.y=yaw;
   v.actor.step(v.human?dt:elapsed,route.speed);
  }
 };
}
