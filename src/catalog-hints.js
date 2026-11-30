import {Raycaster,Vector3} from 'three';
import {hitDrinkMenu} from './drink-menu-hit.js';
import {hitTeaDisplay} from './tea-hit.js';
import './catalog-hints.css';

// HTML labels follow the actual displays; ray checks only run when the view changes.
export function installCatalogHints({camera,canvas,world,isWalking,isBlocked,openMenu,openTea}){
 const layer=document.createElement('div');layer.className='catalog-hints';layer.hidden=true;document.body.append(layer);
 const ray=new Raycaster(),projected=new Vector3(),direction=new Vector3(),objects=Object.values(world.groups);
 const entries=[
  {point:new Vector3(0,2.42,-4.313),title:'Меню напитков',action:'Нажмите на меню за стойкой',open:openMenu,hit:hitDrinkMenu},
  {point:new Vector3(-1.3,1.72,-1.185),title:'Чайная карта',action:'Нажмите на упаковку чая',open:openTea,hit:hitTeaDisplay},
  {point:new Vector3(1.52,1.10,-3),title:'Чайная карта',action:'Нажмите на упаковку чая',open:openTea,hit:hitTeaDisplay}
 ];
 for(const entry of entries){const button=document.createElement('button');button.type='button';button.hidden=true;button.className='catalog-hint';button.setAttribute('aria-haspopup','dialog');button.innerHTML=`<strong>${entry.title} <span aria-hidden="true">↗</span></strong><small>${entry.action}</small>`;button.onclick=entry.open;layer.append(button);entry.button=button;}
 let lastCheck=0,lastView='';
 function update(){const blocked=!isWalking()||isBlocked()||!!document.querySelector('dialog[open]');layer.hidden=blocked;if(blocked){lastView='';return;}
  const now=performance.now();if(now-lastCheck<120)return;lastCheck=now;
  const view=camera.matrixWorld.elements.join(',')+`:${innerWidth}:${innerHeight}`;if(view===lastView)return;lastView=view;
  const rect=canvas.getBoundingClientRect();let teaShown=false;
  for(const entry of entries){const button=entry.button;button.hidden=true;if(entry.open===openTea&&teaShown)continue;
   projected.copy(entry.point).project(camera);if(projected.z<-1||projected.z>1||Math.abs(projected.x)>.98||Math.abs(projected.y)>.9)continue;
   direction.copy(entry.point).sub(camera.position).normalize();ray.set(camera.position,direction);if(!entry.hit(ray,objects))continue;
   const x=Math.max(94,Math.min(rect.width-94,(projected.x+1)*rect.width/2)),y=(1-projected.y)*rect.height/2;
   if(y<155||y>rect.height-115)continue;
   button.style.left=`${rect.left+x}px`;button.style.top=`${rect.top+y}px`;button.hidden=false;if(entry.open===openTea)teaShown=true;
  }
 }
 return {update};
}
