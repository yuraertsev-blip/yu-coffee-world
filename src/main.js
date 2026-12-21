import {streetLighting} from './street-light.js';
import {createWalk} from './walk.js';
import {createRenderQuality} from './render-quality.js';
import {installCatalogHints} from './catalog-hints.js';
import {installDrinkMenu} from './drink-menu-entry.js';
import {installTea} from './tea.js';
import {AUTUMN_LIGHT} from './autumn.js';
import {installOnline} from './online/ui.js';
import './style.css';
import {installMusic} from './music.js';
import {installGameTable} from './game-table.js';
import {installCounterInteraction} from './counter-interaction.js';
import {LATTE_DESIGNS,drawLatteArt} from './latte-art.js';
import {createBaristas} from './baristas.js';
import {createCoffeeService} from './coffee-service.js';
import {installBaristaInteraction,isTap} from './barista-interaction.js';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {makeWorld,SITE} from './scene.js';
import {avatarBytes} from './avatar-loader.js';
import {canOccupy} from './movement.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {SSAOPass} from 'three/addons/postprocessing/SSAOPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const $=s=>document.querySelector(s),canvas=$('#world');
export async function initialize(update,paint){
 const manager=T.DefaultLoadingManager;
 let model=0,textures=0,sceneWork=0;
 const progress=title=>update(9+model*31+textures*22+sceneWork,title);
 const bytes=avatarBytes(fraction=>{model=fraction;progress()});
 const assets=new Promise((resolve,reject)=>{
  manager.onProgress=(_,done,count)=>{textures=done/count;progress()};
  manager.onLoad=resolve;
  manager.onError=url=>reject(new Error('Ошибка ресурса '+url));
  manager.itemStart('initial-scene');
 });
 const downloads=Promise.all([assets,bytes]);
 downloads.catch(()=>{}); // Errors are surfaced to the loading screen after scene setup.
 let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});}catch(e){$('#failure').hidden=false;throw e;}
const mobile=matchMedia("(pointer:coarse)").matches||innerWidth<740;
renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
const scene=new T.Scene();scene.background=new T.Color(AUTUMN_LIGHT.day.sky);scene.fog=new T.Fog(AUTUMN_LIGHT.day.sky,44,136);
const pmrem=new T.PMREMGenerator(renderer);const room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.04,.1,100,{size:64}).texture;scene.environmentIntensity=.40;room.dispose();pmrem.dispose();
const camera=new T.PerspectiveCamera(43,innerWidth/innerHeight,.1,150);
const orbit=new OrbitControls(camera,canvas);orbit.enableDamping=true;orbit.minDistance=6;orbit.maxDistance=65;orbit.maxPolarAngle=Math.PI*.47;orbit.target.set(0,1,0);
const ambient=new T.HemisphereLight('#e3e8ef','#87694b',AUTUMN_LIGHT.day.ambient);scene.add(ambient);
const sun=new T.DirectionalLight('#ffdfaf',AUTUMN_LIGHT.day.sun);sun.position.set(-18,26,20);sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?1024:2048);Object.assign(sun.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:1,far:80});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.018;sun.shadow.bias=-.00015;scene.add(sun,sun.target);
sceneWork=6;progress('Строим улицу и кофейню…');await paint();
const world=makeWorld(scene);const exterior=streetLighting(scene,world);let walking=false,night=false,yaw=0,pitch=0,drag=null;const keys=new Set();
let savedBarista=0;try{savedBarista=Number(localStorage.getItem('yu-coffee-barista')||0);}catch{}
sceneWork=14;progress('Загружаем персонажей и текстуры…');await paint();
const characters=createBaristas(scene,{initial:savedBarista});
world.colliders.push(characters.collider);
const service=createCoffeeService(scene,characters);
const interaction=installBaristaInteraction({canvas,camera,scene,characters,service,world,keys,isWalking:()=>walking,raycaster:new T.Raycaster(),vector:new T.Vector2(),onInspect:()=>{enter(.05,-.65,true);active('bar');pitch=-.72;}});
const counter=installCounterInteraction({canvas,camera,world:{...world,scene},characters,coffee:service,isWalking:()=>walking,isMenuOpen:()=>interaction.opened});
const gameRoom=installGameTable({scene,canvas,camera,world,keys,interaction,isWalking:()=>walking});
installOnline({scene,canvas,camera,world,keys,interaction,gameRoom});
const musicRoom=installMusic({scene,canvas,camera,world,keys,interaction});
const teaRoom=installTea({canvas,camera,world,keys,interaction});
const drinkMenu=installDrinkMenu({canvas,camera,world,keys,interaction});
const catalogHints=installCatalogHints({canvas,camera,world,isWalking:()=>walking,isBlocked:()=>interaction.opened||drinkMenu.opened,openMenu:drinkMenu.open,openTea:teaRoom.open});
let composer,ao;
function setupAO(){
 composer=new EffectComposer(renderer);ao=new SSAOPass(scene,camera,innerWidth,innerHeight,10);
 ao.kernelRadius=2.2;ao.minDistance=.001;ao.maxDistance=.045;
 composer.addPass(new RenderPass(scene,camera));composer.addPass(ao);composer.addPass(new OutputPass());
}
function projection(){
 camera.updateProjectionMatrix();
 if(!ao)return;
 ao.ssaoMaterial.uniforms.cameraProjectionMatrix.value.copy(camera.projectionMatrix);
 ao.ssaoMaterial.uniforms.cameraInverseProjectionMatrix.value.copy(camera.projectionMatrixInverse);
}
const hint=$('#hint');
const walk=createWalk({scene,camera,keys,enter,canGo,isWalking:()=>walking,
 pause(){document.exitPointerLock?.();drag=null;keys.clear();interaction.hide()}});
function active(id){document.querySelector('#bar-views').hidden=id!=='bar';document.querySelectorAll('.views button').forEach(b=>b.classList.toggle('active',b.id===id));}
function overview(){walk.stop();interaction.hide();camera.fov=43;projection();walking=false;keys.clear();document.exitPointerLock?.();document.body.classList.remove('walking');$('.crosshair').hidden=true;$('.touch-controls').hidden=true;orbit.enabled=true;world.roofGroup.visible=true;orbit.target.set(1,2.52,5.35);camera.position.set(innerWidth<700?4:9,innerWidth<700?4.8:3.58,innerWidth<700?18:15.5);orbit.update();active('overview');$('#location').textContent='У «Ю кофе»';hint.textContent='Потяните сцену, чтобы осмотреться · Колесо — масштаб';}
function enter(x,z,inside=false,angle=0){interaction.hide();document.exitPointerLock?.();camera.fov=65;projection();walking=true;keys.clear();orbit.enabled=false;document.body.classList.add('walking');$('.crosshair').hidden=false;$('.touch-controls').hidden=!matchMedia('(pointer:coarse)').matches;camera.position.set(x,1.68,z);yaw=angle;pitch=0;camera.rotation.order='YXZ';camera.rotation.set(0,0,0);world.roofGroup.visible=true;active(inside?'inside':'entrance');$('#location').textContent=inside?'Внутри кофейни':'У входа';walk.start(x,z,yaw);}
$('#walk').onclick=()=>enter(SITE.door.x,9.24,false,-1.23);$('#entrance').onclick=()=>enter(SITE.door.x,7.7);$('#inside').onclick=()=>enter(SITE.inside.x,SITE.inside.z,true);function barView(side){enter(side==='right'?-.35:.45,side==='right'?-3.6:-3.05,true);active('bar');yaw=side==='right'?-Math.PI/2:Math.PI/2;pitch=side==='right'?-.37:-.10;}
$('#bar').onclick=()=>barView('left');$('#bar-left').onclick=()=>barView('left');$('#bar-right').onclick=()=>barView('right');$('#bar-counter').onclick=()=>{enter(0,-.45,true);active('bar');pitch=-.20;};$('#bar-hall').onclick=()=>{enter(0,-2.35,true);active('bar');yaw=Math.PI;pitch=-.08;};$('#overview').onclick=overview;$('#reset').onclick=overview;
$('#light').onclick=()=>{night=!night;$('#light').setAttribute('aria-pressed',String(night));$('#light').innerHTML=night?'☾ <span>Вечер</span>':'☀ <span>День</span>';const light=AUTUMN_LIGHT[night?'night':'day'];scene.background.set(light.sky);scene.fog.color.copy(scene.background);ambient.intensity=light.ambient;sun.intensity=light.sun;world.lamps.forEach(l=>l.intensity=light.lamp);world.boulevard.night(night);scene.environmentIntensity=night?.22:.42;};
$('#about').onclick=()=>{keys.clear();document.exitPointerLock?.();$('#info').showModal();};$('#close').onclick=$('#resume').onclick=()=>$('#info').close();
addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||interaction.opened)return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft'].includes(e.code)){keys.add(e.code);if(walking)e.preventDefault();}});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());document.addEventListener('visibilitychange',()=>keys.clear());
let clickStart=null;canvas.addEventListener('pointerdown',e=>{clickStart={x:e.clientX,y:e.clientY};if(!walking||interaction.opened)return;drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(!walking||interaction.opened)return;let dx=0,dy=0;if(document.pointerLockElement===canvas){dx=e.movementX;dy=e.movementY;}else if(drag){dx=e.clientX-drag.x;dy=e.clientY-drag.y;drag={x:e.clientX,y:e.clientY};}yaw-=dx*.003;pitch=T.MathUtils.clamp(pitch-dy*.003,-1.25,1.25);});canvas.addEventListener('pointerup',()=>drag=null);canvas.addEventListener('pointercancel',()=>drag=null);canvas.addEventListener('click',e=>{if(walking&&!interaction.opened&&isTap(clickStart,e)&&!matchMedia('(pointer:coarse)').matches)canvas.requestPointerLock?.()?.catch?.(()=>{});});
const touchMap={forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD'};document.querySelectorAll('[data-move]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(touchMap[b.dataset.move]);};b.onpointerup=b.onpointercancel=()=>keys.delete(touchMap[b.dataset.move]);});
function canGo(x,z,height=0){return canOccupy(x,z,world.colliders,SITE.bounds,.22,height);}
const quality=createRenderQuality(renderer,()=>composer,mobile);
function resize(){camera.aspect=innerWidth/innerHeight;projection();quality.resize();}addEventListener('resize',resize);resize();overview();
let shadowCell=null;
const clock=new T.Clock();
function render(){
 const elapsed=clock.getDelta(),dt=Math.min(elapsed,.075);
 if(walk.studio.opened||gameRoom.opened||musicRoom.opened||teaRoom.opened||drinkMenu.opened)return;
 quality.sample(elapsed);
 if(walking)walk.move(dt,yaw,pitch,!document.querySelector('dialog[open]')&&!interaction.opened);
 else orbit.update();
 const cell=walking?Math.round(camera.position.x/20)*20:0;
 if(cell!==shadowCell){
  shadowCell=cell;sun.target.position.set(cell,0,9);sun.position.set(cell-26,21,26);
  renderer.shadowMap.needsUpdate=true;
 }
 world.update(dt);exterior(dt,camera,night);counter.update(dt);service.update(dt,camera);characters.update(camera);
 camera.updateMatrixWorld();walk.crowd(dt,camera);
 interaction.update();catalogHints.update();
 if(quality.contactShadows&&walking&&camera.position.z<5.4){if(!composer)setupAO();composer.render()}
 else renderer.render(scene,camera);
}

$('#references').onclick=()=>{keys.clear();document.exitPointerLock?.();$('#reference-dialog').showModal();};$('#close-reference').onclick=()=>$('#reference-dialog').close();
// Keep enlarged reference panels in the café viewer, including the in-app browser.
document.querySelectorAll('#reference-dialog figure a').forEach(link=>{
 link.setAttribute('aria-expanded','false');
 link.addEventListener('click',event=>{event.preventDefault();const figure=link.closest('figure');const expanded=figure.classList.toggle('expanded');link.setAttribute('aria-expanded',String(expanded));figure.scrollIntoView({block:'start',behavior:'smooth'});});
});

let latteGalleryReady=false;
$('#show-latte-art').onclick=()=>{keys.clear();document.exitPointerLock?.();interaction.hide();if(!latteGalleryReady){LATTE_DESIGNS.forEach((name,id)=>{const figure=document.createElement('figure'),preview=document.createElement('canvas'),caption=document.createElement('figcaption');preview.width=preview.height=256;preview.setAttribute('aria-label',name);drawLatteArt(preview.getContext('2d'),id,256);caption.textContent=`${id+1}. ${name}`;figure.append(preview,caption);$('#latte-grid').append(figure);});latteGalleryReady=true;}$('#latte-gallery').showModal();};
$('#close-latte-gallery').onclick=()=>$('#latte-gallery').close();

// Keep café actions reachable without covering the street on narrow screens.
const more=document.createElement('button');
more.id='more-actions';more.className='quiet';more.textContent='Ещё';
const actions=$('.header-actions');actions.id='cafe-actions';actions.after(more);
more.setAttribute('aria-controls',actions.id);
function menu(open){more.setAttribute('aria-expanded',String(open))}
menu(false);
more.onclick=()=>menu(more.getAttribute('aria-expanded')!=='true');
document.addEventListener('pointerdown',e=>{if(e.target!==more&&!actions.contains(e.target))menu(false)});
actions.addEventListener('click',()=>menu(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});

 await Promise.all([walk.loaded,characters.loaded]);
 sceneWork=20;progress('Завершаем загрузку текстур…');
 manager.itemEnd('initial-scene');
 await downloads;
 manager.onProgress=manager.onLoad=manager.onError=undefined;
 update(86,'Готовим первый кадр…');
 await paint();
 update(95,'Включаем освещение…');
 await paint();
 render();
 await paint();
 renderer.setAnimationLoop(render);
}
