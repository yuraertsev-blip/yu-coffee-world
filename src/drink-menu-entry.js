import {Raycaster,Vector2} from 'three';
import {isTap} from './barista-interaction.js';
import {hitDrinkMenu} from './drink-menu-hit.js';
export function installDrinkMenu({canvas,camera,world,keys,interaction}){
 const launcher=document.createElement('button');launcher.id='open-drinks';launcher.className='quiet';launcher.textContent='Меню';launcher.setAttribute('aria-haspopup','dialog');document.querySelector('.header-actions').prepend(launcher);
 let menu,pending=false,down=null;
 async function open(){if(pending)return;pending=true;keys.clear();interaction.hide();document.exitPointerLock?.();launcher.setAttribute('aria-busy','true');
  try{menu??=(await import('./drink-menu.js')).createDrinkMenu({keys,launcher});menu.open();}
  catch(error){console.error('Не удалось открыть меню',error);launcher.textContent='Повторить загрузку меню';}
  finally{pending=false;launcher.removeAttribute('aria-busy');}
 }
 launcher.onclick=open;
 const ray=new Raycaster(),pointer=new Vector2();
 canvas.addEventListener('pointerdown',e=>down={x:e.clientX,y:e.clientY});
 canvas.addEventListener('click',e=>{if(document.querySelector('dialog[open]')||!isTap(down,e))return;const r=canvas.getBoundingClientRect(),locked=document.pointerLockElement===canvas;pointer.set(locked?0:(e.clientX-r.left)/r.width*2-1,locked?0:1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(pointer,camera);if(!hitDrinkMenu(ray,Object.values(world.groups)))return;e.preventDefault();e.stopImmediatePropagation();open();},true);
 return {open,get opened(){return pending||!!menu?.opened;}};
}
