const box=document.querySelector('#boot');
const ring=box.querySelector('.ring'),arc=box.querySelector('.arc'),percent=box.querySelector('span'),status=box.querySelector('small');
let last=0;
function update(value,title){
 const n=Math.max(last,Math.floor(value));
 if(n!==last){
  last=n;percent.textContent=n+'%';
  ring.setAttribute('aria-valuenow',String(n));
  arc.setAttribute('stroke-dashoffset',String(100-n));
 }
 if(title)status.textContent=title;
}
const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
async function start(){
 update(3,'Загружаем игру…');
 const {initialize}=await import('./main.js');
 update(9,'Готовим город…');
 await paint();
 await initialize(update,paint);
 update(100,'Можно начинать прогулку');
 await paint();
 box.close();
}
start().catch(e=>{
 console.error(e);
 window.yuBootError(document.querySelector('#failure').hidden?'Проверьте соединение и попробуйте ещё раз.':'Для игры нужен браузер с поддержкой WebGL 2.');
});
