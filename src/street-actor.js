import {indexedCopy} from './optimize.js';
import {styleOutfit} from './outfits.js';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {streetRig} from './guest-models.js';
import {GUEST_PROFILES} from './guest-profiles.js';
import {skin,hair,fabric} from './look.js';
import {attachInModelSpace} from './character-rig.js';
import {tailoredSurface} from './character-surfaces.js';
import {assetUrl} from './asset-url.js';

const vector=(...v)=>new T.Vector3(...v);
let knit,shadowMap;
export function contactShadow(width,length){
 if(!shadowMap){
  const c=document.createElement('canvas');c.width=c.height=64;
  const ctx=c.getContext('2d'),gradient=ctx.createRadialGradient(32,32,1,32,32,32);
  gradient.addColorStop(0,'#1c1425a0');gradient.addColorStop(.52,'#1c14254d');gradient.addColorStop(1,'#1c142500');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);shadowMap=new T.CanvasTexture(c);
 }
 const mesh=new T.Mesh(new T.PlaneGeometry(width,length),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}));
 mesh.rotation.x=-Math.PI/2;mesh.position.y=.008;
 return mesh;
}
// Merge decorations attached to the same joint. Original VRM buffers are shared by all walkers.
export function combine(root){
 root.updateMatrixWorld(true);
 const groups=new Map();
 root.traverse(o=>{
  if(!o.isMesh||o.isSkinnedMesh||o.material.transparent||o.material.map)return;
  const key=o.parent;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(o);
 });
 for(const [parent,parts] of groups){
  if(parts.length<2)continue;
  const inverse=parent.matrixWorld.clone().invert();
  const list=parts.map(o=>{
   const geo=indexedCopy(o.geometry);
   geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
   const colors=new Float32Array(geo.attributes.position.count*3);
   for(let i=0;i<colors.length;i+=3)o.material.color.toArray(colors,i);
   geo.setAttribute('color',new T.BufferAttribute(colors,3));
   o.removeFromParent();o.geometry.dispose();o.material.dispose();return geo;
  });
  const result=new T.Mesh(mergeGeometries(list),new T.MeshStandardMaterial({vertexColors:true,roughness:.65,side:T.DoubleSide}));
  parent.add(result);list.forEach(g=>g.dispose());
 }
}
export async function makeActor(look,age='adult',crowd=false){
 const profile={...GUEST_PROFILES[look.id],hair:hair[look.hair],skin:skin[look.skin],top:fabric[look.top]};
 if(profile.animal)profile.skin=profile.hair;
 if(['beanie','glasses','beret'].includes(profile.style))profile.style=profile.category==='men'?'sweep':'bob';
 const {model,bone}=await streetRig(profile);
 const group=new T.Group();group.add(model,contactShadow(1.38,.88));
 if(!knit){
  knit=new T.TextureLoader().load(assetUrl('textures/weave.jpg'));
  knit.wrapS=knit.wrapT=T.RepeatWrapping;knit.repeat.set(3,2);
 }
 const cloth=(color,bump=true)=>new T.MeshStandardMaterial({color,side:T.DoubleSide,
  roughness:look.coat===3?.41:.79,bumpMap:bump?knit:null,bumpScale:.0018});
 const coat=cloth(profile.top),trim=cloth(fabric[look.accent]),denim=cloth(fabric[look.pants]);
 const black=cloth('#201e21'),gold=cloth('#e2b473',false);
 function joint(key,x=0,y=0,z=0){
  return attachInModelSpace(model,bone(key),new T.Group(),[x,y,z]);
 }
 function mesh(parent,g,m,x=0,y=0,z=0){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;
 }
 const oval=(p,m,x,y,z,w,h,d)=>mesh(p,new T.SphereGeometry(1,crowd?8:16,crowd?6:12),m,x,y,z).scale.set(w,h,d);
 const box=(p,m,x,y,z,w,h,d,r=.005)=>mesh(p,crowd?new T.BoxGeometry(w,h,d):new RoundedBoxGeometry(w,h,d,1,r),m,x,y,z);
 const cord=(p,m,r,...v)=>mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(v.map(a=>vector(...a))),crowd?8:16,r,crowd?4:7),m);
 const shell=(p,m,rings)=>mesh(p,tailoredSurface(rings,crowd?12:28,crowd?2:4),m);
 const chest=joint('chest'),head=joint('head',0,1.445,-.018);
 const puff=look.coat===0,long=look.coat===1,sport=look.coat===2;
 const base=look.coat===6?.676:long?.724:sport?.835:.79;
 const sleeve=look.coat===4?trim:coat;
 const sections=[[base,.184,long||look.coat===6?.212:.146],[base+.018,.191,long||look.coat===6?.213:.151]];
 for(let i=0;i<6;i++){
  const y=.86+i*.072,w=[.19,.176,.161,.163,.18,.19][i],d=[.151,.14,.132,.137,.151,.158][i];
  sections.push([y,w,d]);
  if(puff)sections.push([y+.035,w+.012,d+.009],[y+.062,w+.004,d+.002]);
 }
 shell(chest,coat,[...sections,[1.297,.166,.134],[1.334,.09,.078],[1.335,.062,.059]]);
 shell(chest,trim,[[1.272,.1,.092],[1.32,.095,.086],[1.37,.074,.069],[1.375,.054,.052]]);
 const seam=sections.map(([y,,d])=>[long?.047:0,y,d+.002]);
 if(![5,6,9].includes(look.coat))cord(chest,long?black:gold,.004,...seam,[0,1.304,.135],[0,1.33,.085]);
 for(const s of [-1,1]){
  if(long||look.coat===3)cord(chest,look.coat===3?trim:coat,.023,[s*.088,1.318,.074],[s*.078,1.263,.141],[.032,1.111,.149]);
  if(long)for(let i=0;i<4;i++)oval(chest,gold,s*.049,1.13-i*.092,.148,.014,.014,.007);
  cord(chest,black,.006,[s*.085,.87,.154],[s*.107,.925,.134],[s*.124,.971,.105]);
  box(chest,gold,s*.124,.962,.11,.009,.022,.009);
  if(sport)cord(chest,trim,.015,[s*.165,1.25,.085],[s*.088,1.175,.145],[0,1.12,.154]);
  const side=s===1?'left':'right';
  // The bind pose has fully extended digits. Relax the grip for walking.
  for(const finger of ['Index','Middle','Ring','Little']){
   for(const segment of ['Proximal','Intermediate','Distal']){
    const jointNode=bone(side+finger+segment);
    if(jointNode)jointNode.rotateY(-s*.27);
   }
  }
  const thigh=joint(side+'UpperLeg',s*.077,.868,0),shin=joint(side+'LowerLeg',s*.077,.515,-.007);
  const upper=joint(side+'UpperArm',s*.109,1.274,-.025),lower=joint(side+'LowerArm',s*.178,1.066,-.019);
  upper.rotateZ(s*.32);lower.rotateZ(s*.30);
  shell(upper,sleeve,[[-.267,.046,.048],[-.215,.066,.069],[-.142,.073,.077],[-.065,.079,.081],[.008,.073,.076],[.044,.03,.044]]);
  shell(lower,sleeve,[[-.22,.043,.041],[-.191,.062,.063],[-.13,.062,.066],[-.07,.067,.067],[.01,.066,.069],[.05,.046,.05]]);
  shell(lower,trim,[[-.223,.01,.01],[-.222,.043,.044],[-.211,.052,.054],[-.187,.064,.064]]);
  shell(thigh,denim,[[-.41,.054,.06],[-.343,.066,.069],[-.17,.086,.093],[.012,.094,.107],[.073,.076,.083]]);
  shell(shin,denim,[[-.44,.048,.056],[-.38,.056,.07],[-.32,.055,.069],[-.18,.065,.076],[-.12,.067,.074],[.003,.064,.071],[.06,.051,.056]]);
  const foot=joint(side+'Foot',s*.077,.101,-.032);
  if(look.cut===1){
   box(thigh,denim,s*.084,-.215,.008,.039,.132,.135,.014);
   box(thigh,trim,s*.107,-.175,.008,.011,.033,.141);
   oval(thigh,gold,s*.113,-.175,.008,.005,.009,.009);
  }
  if(look.cut===2)shell(shin,trim,[[-.356,.06,.073],[-.332,.074,.083],[-.298,.066,.079]]);
  if(look.cut===3){
   cord(thigh,trim,.01,[s*.093,0,0],[s*.089,-.175,0],[s*.066,-.345,0]);
   cord(shin,trim,.009,[s*.066,0,0],[s*.069,-.152,0],[s*.056,-.354,0]);
  }
  const leather=look.shoes===1?trim:look.shoes===3?coat:black;
  if(look.shoes===2){
   shell(shin,black,[[-.394,.066,.083],[-.32,.066,.084],[-.202,.078,.089],[-.13,.076,.085]]);
   shell(shin,trim,[[-.167,.078,.09],[-.14,.079,.089],[-.13,.068,.078]]);
  }
  box(foot,leather,0,-.041,.055,.123,.095,.24,.036);
  box(foot,look.shoes===1||look.shoes===3?cloth('#f9efdd'):sport?trim:black,0,-.09,.055,.128,.028,.245,.012);
  shell(foot,leather,[[-.063,.061,.084],[0,.068,.084],[.084,.064,.082],[.09,.056,.076]]);
  if(look.shoes===1||look.shoes===3){
   oval(foot,black,s*.062,0,.019,.005,.017,.041);
   box(foot,leather,0,.001,.109,.094,.035,.092,.012);
  }
  if(!crowd)for(let i=0;i<4;i++)box(foot,look.shoes===1?black:trim,0,.014+i*.014,.086-i*.001,.077,.006,.008);
  if(!crowd)for(let i=0;i<7;i++)box(foot,black,0,-.093,-.047+i*.034,.13,.016,.018);
  box(foot,trim,0,.045,-.081,.018,.079,.011);
  if(look.extra===3)oval(head,trim,s*.124,.008,0,.035,.057,.049);
  if(look.extra===4)cord(chest,black,.019,[s*.115,1.01,-.14],[s*.133,1.2,.119],[s*.115,1.322,0],[s*.1,1.24,-.17]);
  if(look.extra===5){
   mesh(head,new T.TorusGeometry(.034,.003,8,32),gold,s*.043,0,.116);
   cord(head,gold,.0025,[s*.076,0,.116],[s*.103,.006,.064],[s*.108,.004,.001]);
  }
 }
 if(puff){
  const belt=shell(chest,coat,[[.942,.186,.154],[.954,.189,.156],[.99,.179,.147],[.995,.174,.144]]);
  belt.material=cloth(new T.Color(profile.top).multiplyScalar(.62));
  box(chest,gold,0,.97,.16,.069,.056,.012);
  box(chest,black,0,.97,.168,.055,.041,.008);
  for(const s of [-1,1]){
   box(chest,coat,s*.107,.966,.128,.021,.077,.012).rotation.y=s*.67;
   for(let i=0;i<3;i++)oval(chest,gold,s*.142,.964+i*.013,.096,.0035,.0035,.0035);
  }
  box(chest,gold,0,1.204,.17,.016,.039,.008);
 }
 if(look.extra===5)box(head,gold,0,0,.116,.022,.005,.006);
 if(look.extra===3)cord(head,black,.011,[-.127,.018,0],[-.118,.122,0],[0,.191,0],[.118,.122,0],[.127,.018,0]);
 if(look.extra===4){
  box(chest,trim,0,1.088,-.183,.296,.386,.168,.06);
  box(chest,black,0,1.037,-.265,.238,.15,.062,.03);
  box(chest,gold,0,1.175,-.27,.064,.04,.008);
 }
 if(look.extra===2){
  oval(head,trim,0,.137,-.01,.148,.11,.163);
  shell(head,trim,[[.068,.143,.16],[.09,.152,.168],[.121,.149,.164],[.128,.137,.156]]);
  oval(head,trim,0,.255,-.01,.041,.045,.045);
 }
 if(look.extra===1||look.extra===2){
  shell(chest,trim,[[1.259,.128,.136],[1.279,.146,.15],[1.313,.133,.137],[1.348,.113,.113],[1.35,.068,.075]]);
  box(chest,trim,-.082,1.175,.161,.089,.29,.033,.016).rotation.z=-.12;
  for(let i=0;i<3;i++)box(chest,coat,-.097,1.049+i*.016,.178,.088,.007,.006);
 }
 if(profile.category==='men'){
  oval(head,cloth(profile.hair),0,.035,-.054,.108,.119,.099);
  oval(head,cloth(profile.hair),0,.101,.012,.104,.062,.1);
 }
 styleOutfit(look,{head,chest,coat,trim,black,gold,box,oval,shell,mesh,cord});
 combine(model);
 const faces=[];
 model.traverse(o=>{
  if(o.visible&&o.morphTargetInfluences){
   const blink=Object.entries(o.morphTargetDictionary||{}).find(([name])=>name.endsWith('Fcl_EYE_Close'));
   if(blink)faces.push([o,blink[1]]);
  }
 });
 let height;
 bone('head').scale.multiplyScalar(1.035);

 function resize(cm){
  height=cm/161;
  model.scale.set(height*(profile.category==='men'?1.16:1),height,height);
 }
 resize(look.height);
 if(age==='child')bone('head').scale.multiplyScalar(1.22);
 const axis=vector(1,0,0),q=new T.Quaternion();
 function pivot(key){
  const b=bone(key),rest=b.quaternion.clone();
  const a=axis.clone().applyQuaternion(b.parent.getWorldQuaternion(new T.Quaternion()).invert());
  return angle=>b.quaternion.copy(rest).premultiply(q.setFromAxisAngle(a,angle));
 }
 const limbs=['left','right'].map(side=>['UpperLeg','LowerLeg','Foot','UpperArm','LowerArm'].map(k=>pivot(side+k)));
 const spine=pivot('spine'),neck=pivot('head');
 let clock=0,phase=0,gait=0;
 function step(dt,speed){
  clock+=dt;phase+=dt*Math.min(11,Math.max(4,speed*4.2/height));
  gait=T.MathUtils.damp(gait,Math.min(1,speed*1.35),12,dt);
  const blink=Math.max(0,1-Math.abs((clock+look.id*.51)%4.18-2.2)/.098);
  for(const [face,index] of faces)face.morphTargetInfluences[index]=blink;
  const swing=Math.min(.70,.38+speed*.074)*gait;
  limbs.forEach(([leg,knee,foot,arm,elbow],i)=>{
   const a=phase+i*Math.PI,flex=Math.max(0,Math.cos(a))**2*swing*1.42;
   leg(-Math.sin(a)*swing-flex*.46);knee(flex+.035);foot(Math.sin(a)*swing*.75-flex*.4);
   arm(Math.sin(a)*swing*.79);elbow(-.14-gait*.21);
  });
  spine((age==='senior'?.145:.016)+Math.sin(clock*2)*.012);
  neck((age==='senior'?-.115:0)+Math.sin(clock*1.18)*.037);
  model.position.y=-.062*gait*Math.sin(phase)**2;
 }
 return {group,step,resize,dispose(){
  group.removeFromParent();group.traverse(o=>{
   if(!o.isMesh)return;
   if(!o.isSkinnedMesh)o.geometry.dispose();
   if(o.isSkinnedMesh)o.skeleton.dispose();
   for(const m of [o.material].flat())m.dispose();
  });
 }};
}
