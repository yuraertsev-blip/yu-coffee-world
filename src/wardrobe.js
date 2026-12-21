import * as T from 'three';
import {skin,hair,fabric,coats,extras,hats,cuts,shoes,preset,encodeLook,decodeLook} from './look.js';
import {GUEST_PROFILES} from './guest-profiles.js';
import {makeActor} from './street-actor.js';
import './wardrobe.css';

const paths={
 left:'M15 5l-7 7 7 7', right:'M9 5l7 7-7 7', close:'M5 5l14 14M19 5L5 19',
 back:'M3 10a9 9 0 1 1 2 8M3 4v6h6',turn:'M21 10a9 9 0 1 0-2 8M21 4v6h-6',
 zoom:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6M7 10h6M10 7v6',
 arrow:'M2 12h20m-7-7 7 7-7 7'
};
const icon=k=>`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
const button=(k,title)=>`<button data-action="${k}" aria-label="${title}" title="${title}">${icon(k)}</button>`;
const colors={skin,hair,top:fabric,pants:fabric,accent:fabric};
const names={skin:'Тон кожи',hair:'Цвет волос',top:'Цвет верха',pants:'Цвет брюк',accent:'Отделка'};
const options=(list)=>list.map((x,i)=>`<option value="${i}">${x}</option>`).join('');
const swatches=key=>`<div class="palette" role="group" aria-label="${names[key]}"><span>${names[key]}</span><div>${colors[key].map((c,i)=>`<button style="--sw:${c}" data-color="${key}" value="${i}" aria-label="${names[key]}, оттенок ${i+1}"></button>`).join('')}</div></div>`;

export function wardrobe({current,save,pause}){
 const dialog=document.createElement('dialog');dialog.id='wardrobe';dialog.setAttribute('aria-labelledby','my-look');
 dialog.innerHTML=`
 <div class="studio"><canvas aria-label="Ваш персонаж. Потяните, чтобы повернуть"></canvas>
 <div class="angles">${button('back','Повернуть влево')}${button('zoom','Изменить масштаб')}${button('turn','Повернуть вправо')}</div></div>
 <div class="fitting">
 <h2 id="my-look">Мой образ</h2>${button('close','Закрыть без сохранения')}
 <div class="modes">${['Герой','Гардероб','Код образа'].map((t,i)=>`<button data-tab="${i}">${t}</button>`).join('')}</div>
 <div class="sheet">
 <div class="pane">
 <div class="cycle">${button('left','Предыдущий герой')}<select aria-label="Герой" name="id">${options(GUEST_PROFILES.map(p=>p.label))}</select>${button('right','Следующий герой')}</div>
 ${swatches('skin')}${swatches('hair')}
 <label>Рост <span class="height"><input type="range" min="150" max="190" name="height"><output></output></span></label>
 </div>
 <div class="pane clothes" hidden>
 <div class="choices">
 <label>Верх<select name="coat">${options(coats)}</select></label>
 <label>Фасон брюк<select name="cut">${options(cuts)}</select></label>
 <label>Головной убор<select name="hat">${options(hats)}</select></label>
 <label>Обувь<select name="shoes">${options(shoes)}</select></label>
 <label>Аксессуар<select name="extra">${options(extras)}</select></label>
 </div>
 ${swatches('top')}${swatches('pants')}${swatches('accent')}
 </div>
 <div class="pane codes" hidden>
 <label>Текущий код<input readonly aria-label="Текущий код" id="export-look"></label>
 <button data-action="copy">Скопировать код</button>
 <label>Загрузить другой образ<input id="import-look" placeholder="YU1-XXXXX-XXXXX-XX" maxlength="40" autocapitalize="characters" spellcheck="false"></label>
 <button data-action="load">Загрузить код</button>
 <p>Код работает и на другом устройстве. После сохранения этот браузер запомнит выбранный образ.</p>
 </div></div>
 <div role="status"></div>
 <button class="apply" data-action="apply">Сохранить и гулять ${icon('arrow')}</button>
 </div>`;
 document.body.append(dialog);
 const $=q=>dialog.querySelector(q),all=q=>dialog.querySelectorAll(q);
 const canvas=$('canvas'),status=$('[role=status]'),apply=$('.apply');
 const stage=new T.Scene(),camera=new T.PerspectiveCamera(27,1,.05,12);
 function light(color,x,y,z,power){
  const sun=new T.DirectionalLight(color,power);sun.position.set(x,y,z);stage.add(sun);
 }
 stage.add(new T.HemisphereLight('#fff5ec','#aac6fc',1.42));
 light('#fff1dd',3,4,4,1.85);light('#ffc38b',-3,3,-3,3.8);light('#aadfff',2,1,-2,2);
 let renderer,look,actor,version=0,angle,zoom,start,frame,last;
 function tab(index){
  all('[data-tab]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
  all('.pane').forEach((p,i)=>p.hidden=i!==index);
  $('.sheet').scrollTop=0;status.textContent='';
 }
 function draw(){
  if(!dialog.open)return;
  const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(devicePixelRatio,2);
  if(!w||!h)return;
  if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio))renderer.setSize(w*ratio,h*ratio,false);
  const height=look.height/100;
  camera.aspect=w/h;camera.updateProjectionMatrix();
  const dist=Math.max(.56/camera.aspect,1)*(zoom?1.65:Math.max(4.32,height*(look.id===12?2.81:look.extra===2||look.hat?2.74:2.58)));
  const y=zoom?height*.846:height*(look.id===12||look.extra===2||look.hat?.496:.445);
  camera.position.set(0,y+.105,dist);camera.lookAt(0,y,0);
  if(actor)actor.group.rotation.y=angle;
  renderer.render(stage,camera);
 }
 const resize=new ResizeObserver(()=>{if(renderer)draw()});resize.observe(canvas);
 function animate(time){
  if(time-last>40&&actor){actor.step(.04,0);draw();last=time}
  frame=requestAnimationFrame(animate);
 }
 async function refresh(){
  const rev=++version,profile=GUEST_PROFILES[look.id];
  all('select,input[type=range]').forEach(el=>el.value=look[el.name]);
  $('.palette').hidden=!!profile.animal;
  all('.palette span')[1].textContent=profile.animal?'Цвет шерсти':'Цвет волос';
  all('[data-color]').forEach(b=>b.setAttribute('aria-pressed',String(look[b.dataset.color]===+b.value)));
  $('output').textContent=look.height+' см';$('#export-look').value=encodeLook(look);
  status.textContent='';apply.disabled=true;
  try{
   await new Promise(resolve=>requestAnimationFrame(resolve));
   if(rev!==version)return;
   const next=await makeActor({...look});
   if(rev!==version){next.dispose();return}
   actor?.dispose();actor=next;stage.add(actor.group);actor.step(0,0);draw();apply.disabled=false;
  }catch(e){if(rev===version)status.textContent='Ошибка загрузки. Выберите героя ещё раз.';console.error(e)}
 }
 function open(){
  pause();look={...current()};angle=.27;zoom=false;tab(0);
  $('#import-look').value='';dialog.showModal();
  renderer??=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  refresh();last=0;frame=requestAnimationFrame(animate);
 }
 dialog.onclose=()=>{version++;cancelAnimationFrame(frame);actor?.dispose();actor=null;renderer.clear()};
 dialog.oninput=e=>{
  const {name,value}=e.target;
  if(!name)return;
  if(name==='id')look=preset(+value);else look[name]=+value;
  if(name==='height'&&actor&&!apply.disabled){
   actor.resize(look.height);$('output').textContent=look.height+' см';
   $('#export-look').value=encodeLook(look);draw();return;
  }
  if(name==='extra'&&[2,3].includes(look.extra))look.hat=0;
  if(name==='hat'&&look.hat&&[2,3].includes(look.extra))look.extra=look.extra===2?1:0;
  refresh();
 };
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);start=e.clientX};
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle+=(e.clientX-start)*.012;start=e.clientX;draw()}};
 $('#import-look').onkeydown=e=>{if(e.key==='Enter')$('[data-action=load]').click()};
 dialog.onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;
  const {action,tab:index,color}=b.dataset;
  if(index!==undefined)return tab(+index);
  if(color){look[color]=+b.value;return refresh()}
  switch(action){
   case 'close':dialog.close();break;
   case 'left':case 'right':
    look=preset((look.id+(action==='left'?-1:1)+GUEST_PROFILES.length)%GUEST_PROFILES.length);refresh();break;
   case 'back':case 'turn':angle+=(action==='back'?-1:1)*Math.PI/4;draw();break;
   case 'zoom':zoom=!zoom;draw();break;
   case 'copy':
    try{await navigator.clipboard.writeText(encodeLook(look));status.textContent='Код скопирован'}
    catch{$('#export-look').select();status.textContent='Код выделен. Скопируйте его вручную.'}break;
   case 'load':{
    const next=decodeLook($('#import-look').value);
    if(!next){status.textContent='Код не распознан. Проверьте символы.';return}
    look=next;await refresh();if(!apply.disabled)status.textContent='Образ загружен для примерки';break;
   }
   case 'apply':{
    if(!actor||apply.disabled)return;
    const player=actor;actor=null;player.group.removeFromParent();dialog.close();save({...look},player);break;
   }
  }
 };
 return {open,get opened(){return dialog.open}};
}
