import {DRINKS,DRINK_GROUPS,findDrinks} from './drink-catalog.js';
import {assetUrl} from './asset-url.js';
import './drink-menu.css';
export function createDrinkMenu({keys,launcher}){
 const dialog=document.createElement('dialog');dialog.id='drink-menu';dialog.setAttribute('aria-labelledby','drink-title');document.body.append(dialog);
 let group='all',query='',page=0,selected=null,size=0,previous,originId=null,swipe=null,suppressClick=false;
 const perPage=6,motion=matchMedia('(prefers-reduced-motion: reduce)');
 dialog.innerHTML=`<div class="dm-top"><span><b>Ю</b> КОФЕ <i>МЕНЮ КОФЕЙНИ</i></span><button data-close aria-label="Закрыть меню">×</button></div><div class="dm-scroll"><section class="dm-catalog"><div class="dm-heading"><div><span class="dm-eyebrow">ВАША МАЛЕНЬКАЯ ПАУЗА</span><h2 id="drink-title">На что вы сегодня<br>настроены?</h2><p>Знакомая классика. Новые любимые вкусы.</p></div><div class="dm-stamp">С любовью,<br><b>Ю кофе</b></div></div><div class="dm-tools"><div class="dm-categories" role="group" aria-label="Категории напитков">${Object.entries(DRINK_GROUPS).map(([id,label])=>`<button data-group="${id}" aria-pressed="${id==='all'}">${label}</button>`).join('')}</div><label class="dm-search"><span>Поиск по меню</span><input type="search" placeholder="Найти любимый вкус…" aria-label="Найти напиток"></label></div><div class="dm-list-heading"><h3>Всё меню</h3><span class="dm-count" role="status" aria-live="polite"></span></div><div class="dm-grid"></div><div class="dm-empty" hidden><h3>Этот вкус пока не нашёлся</h3><p>Попробуйте другое название или вернитесь ко всему меню.</p><button data-reset>Показать всё меню</button></div><nav class="dm-pages" aria-label="Страницы меню"><button data-prev aria-label="Предыдущая страница">←</button><span class="dm-page-label" aria-live="polite"></span><button data-next aria-label="Следующая страница">→</button></nav></section><section class="dm-detail" hidden></section><p class="dm-footnote">Цены и объёмы — с меню за стойкой. Изображения — визуализации типов напитков; подача может отличаться. Состав уточняйте у бариста.</p></div>`;
 const $=s=>dialog.querySelector(s),grid=$('.dm-grid'),detail=$('.dm-detail'),scroller=$('.dm-scroll');
 function photo(d){return `<span class="dm-photo" role="img" aria-label="Визуализация напитка ${d.name}" style="background-image:url('${assetUrl('drinks/catalog.jpg')}');background-position:${d.photo%4/3*100}% ${Math.floor(d.photo/4)/2*100}%"></span>`;}
 function animate(element,direction=1){element.getAnimations().forEach(a=>a.cancel());if(!motion.matches)element.animate([{opacity:0,transform:`translateX(${direction*18}px)`},{opacity:1,transform:'translateX(0)'}],{duration:230,easing:'cubic-bezier(.2,.7,.2,1)'});}
 function items(){return findDrinks(query,group);}
 function list(direction=1){const matches=items(),pages=Math.max(1,Math.ceil(matches.length/perPage));page=Math.min(page,pages-1);
  grid.innerHTML=matches.slice(page*perPage,(page+1)*perPage).map(d=>`<button class="dm-card" data-drink="${d.id}">${photo(d)}<span class="dm-card-body"><small>${DRINK_GROUPS[d.group]}</small><strong>${d.name}</strong><span class="dm-card-bottom"><span>${d.sizes.length>1?'от ':''}${d.sizes[0].price} ₽</span><span>${d.sizes[0].volume} мл <b>↗</b></span></span></span></button>`).join('');
  $('.dm-list-heading h3').textContent=DRINK_GROUPS[group];$('.dm-count').textContent=`${matches.length} напитков`;
  $('.dm-empty').hidden=matches.length>0;$('.dm-pages').hidden=matches.length===0;
  $('[data-prev]').disabled=page===0;$('[data-next]').disabled=page>=pages-1;$('.dm-page-label').textContent=`${page+1} / ${pages}`;
  dialog.querySelectorAll('[data-group]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.group===group)));animate(grid,direction);
 }
 function turn(delta){const pages=Math.ceil(items().length/perPage);if(page+delta<0||page+delta>=pages)return;page+=delta;list(delta);$('.dm-list-heading').scrollIntoView({block:'start',behavior:'instant'});}
 function showDrink(id,direction=1){selected=DRINKS.find(d=>d.id===id);size=0;$('.dm-catalog').hidden=true;detail.hidden=false;
  const d=selected;detail.innerHTML=`<button class="dm-back" data-back>← Назад к меню</button><div class="dm-detail-layout">${photo(d)}<div class="dm-detail-copy"><span class="dm-eyebrow">${DRINK_GROUPS[d.group]}</span><h3 tabindex="-1">${d.name}</h3><p>${d.description}</p><fieldset><legend>Объём вашей чашки</legend>${d.sizes.map((s,i)=>`<button data-size="${i}" aria-pressed="${i===0}">${s.volume} мл</button>`).join('')}</fieldset><div class="dm-price" aria-live="polite">${d.sizes[0].price} ₽</div><p class="dm-detail-note">Выберите напиток и закажите его у бариста.</p><div class="dm-drink-nav"><button data-drink-prev aria-label="Предыдущий напиток">←</button><span>Ещё один вкус?</span><button data-drink-next aria-label="Следующий напиток">→</button></div></div></div>`;
  animate(detail,direction);scroller.scrollTop=0;detail.querySelector('h3').focus({preventScroll:true});
 }
 function nextDrink(delta){const matches=items(),index=matches.findIndex(d=>d.id===selected.id);showDrink(matches[(index+delta+matches.length)%matches.length].id,delta);}
 function back(){selected=null;detail.hidden=true;$('.dm-catalog').hidden=false;list(-1);grid.querySelector(`[data-drink="${originId}"]`)?.focus();}
 dialog.addEventListener('click',e=>{if(suppressClick){suppressClick=false;e.preventDefault();return;}const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-close'))dialog.close();
  else if(b.dataset.group){group=b.dataset.group;page=0;list();}
  else if(b.dataset.drink){originId=b.dataset.drink;showDrink(originId);}
  else if(b.hasAttribute('data-prev'))turn(-1);
  else if(b.hasAttribute('data-next'))turn(1);
  else if(b.hasAttribute('data-back'))back();
  else if(b.hasAttribute('data-reset')){query='';group='all';page=0;$('input').value='';list();}
  else if(b.hasAttribute('data-size')){size=Number(b.dataset.size);detail.querySelectorAll('[data-size]').forEach(x=>x.setAttribute('aria-pressed',String(Number(x.dataset.size)===size)));$('.dm-price').textContent=`${selected.sizes[size].price} ₽`;animate($('.dm-price'));}
  else if(b.hasAttribute('data-drink-prev'))nextDrink(-1);
  else if(b.hasAttribute('data-drink-next'))nextDrink(1);
 });
 $('input').addEventListener('input',e=>{query=e.target.value;page=0;list();});
 dialog.addEventListener('keydown',e=>{if(e.target.matches('input')||e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const delta=e.key==='ArrowLeft'?-1:1;selected?nextDrink(delta):turn(delta);}});
 scroller.addEventListener('pointerdown',e=>{suppressClick=false;swipe=e.pointerType==='touch'&&!e.target.closest('input')?{x:e.clientX,y:e.clientY}:null;});
 scroller.addEventListener('pointerup',e=>{if(!swipe)return;const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;swipe=null;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5){suppressClick=true;selected?nextDrink(dx<0?1:-1):turn(dx<0?1:-1);}});
 scroller.addEventListener('pointercancel',()=>swipe=null);
 dialog.addEventListener('close',()=>{keys.clear();(previous?.isConnected&&previous!==document.body?previous:launcher).focus({preventScroll:true});});
 return {open(){if(dialog.open)return;previous=document.activeElement;selected=null;detail.hidden=true;$('.dm-catalog').hidden=false;list();dialog.showModal();scroller.scrollTop=0;$('[data-close]').focus({preventScroll:true});animate(dialog);},get opened(){return dialog.open;}};
}
