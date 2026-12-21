import * as T from 'three';
import {wardrobe} from './wardrobe.js';
import {savedLook,encodeLook} from './look.js';
import {makeActor} from './street-actor.js';
import {installPromenade} from './promenade.js';
import {locationName} from './rozvazha.js';

export function createWalk({scene,camera,keys,enter,pause,isWalking,canGo}){
 const position=new T.Vector3(),eye=new T.Vector3(),target=new T.Vector3();
 const crowd=installPromenade(scene);
 let look=savedLook(),player,thirdPerson=true,facing=Math.PI;
 const mode=document.querySelector('#view-mode'),hint=document.querySelector('#hint');
 function replace(actor){
  player?.dispose();player=actor;player.group.visible=false;player.group.rotation.y=facing;scene.add(player.group);
 }
 const loaded=makeActor(look).then(replace);
 const studio=wardrobe({current:()=>look,pause,save:(next,actor)=>{
  look=next;replace(actor);thirdPerson=true;
  if(!isWalking()||position.z<6.4)enter(1.2,9.3,false,-1.23);
  setMode();
  try{localStorage.setItem('yu.walk.look',encodeLook(look))}
  catch{hint.textContent='Хранилище недоступно. Запишите код '+encodeLook(look)}
 }});
 function setMode(){
  mode.setAttribute('aria-pressed',String(thirdPerson));
  mode.textContent=thirdPerson?'От 1-го лица':'От 3-го лица';
  hint.textContent='WASD / стрелки — идти · Shift — бег · V — камера · Esc — курсор';
 }
 document.querySelector('#style-look').onclick=studio.open;
 mode.onclick=()=>{thirdPerson=!thirdPerson;setMode()};
 addEventListener('keydown',e=>{
  if(e.code==='KeyV'&&!e.repeat&&isWalking()&&!document.querySelector('dialog[open],input:focus,textarea:focus'))mode.click();
 });
 function move(dt,yaw,pitch,allowed){
  const down=(a,b)=>allowed&&(keys.has(a)||keys.has(b))?1:0;
  const forward=down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),right=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft');
  const step=dt*(keys.has('ShiftLeft')?3.9:1.75)/(Math.hypot(forward,right)||1);
  const x=position.x,z=position.z;
  const dx=(-Math.sin(yaw)*forward+Math.cos(yaw)*right)*step,dz=(-Math.cos(yaw)*forward-Math.sin(yaw)*right)*step;
  if(canGo(x+dx,z))position.x+=dx;
  if(canGo(position.x,z+dz))position.z+=dz;
  document.querySelector('#location').textContent=locationName(position.x,position.z);
  const street=position.z>6.15;
  mode.hidden=!street;
  document.querySelector('.crosshair').hidden=!!(thirdPerson&&street);
  let follow=player&&thirdPerson&&street;
  if(follow){
   const tilt=T.MathUtils.clamp(pitch-.13,-.97,.18),r=Math.cos(tilt);
   target.set(position.x,look.height*.0068,position.z);
   eye.set(Math.sin(yaw)*r,-Math.sin(tilt),Math.cos(yaw)*r);
   let dist=.15;
   while(dist<3.65&&canGo(position.x+eye.x*dist,position.z+eye.z*dist,target.y+eye.y*dist))dist+=.085;
   follow=dist>1.17;
   if(follow){
    camera.position.copy(target).addScaledVector(eye,dist);
    camera.lookAt(target);
   }
  }
  if(!follow){
   camera.position.copy(position);camera.position.y=1.68;
   camera.rotation.set(pitch,yaw,0,'YXZ');
  }
  if(player){
   const g=player.group;g.position.copy(position);g.visible=!!follow;
   const speed=Math.hypot(position.x-x,position.z-z)/Math.max(dt,.001);
   if(speed>.01){
    const delta=Math.atan2(dx,dz)-g.rotation.y;
    g.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*13));facing=g.rotation.y;
   }
   player.step(dt,speed);
  }
 }
 return {loaded,studio,move,crowd,start(x,z,angle){position.set(x,0,z);setMode();facing=Math.PI+angle;if(player)player.group.rotation.y=facing},
  stop(){mode.hidden=true;if(player)player.group.visible=false}};
}
