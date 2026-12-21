import {GUEST_PROFILES} from './guest-profiles.js';

// The indices and order below are the permanent YU1 file format. Append new values only.
export const skin=['#fff1e9','#ffdbc0','#f5c5a5','#daa37c','#bf8159','#935739','#663a28'];
export const hair=['#ffe2ac','#e6ac72','#af7145','#a54926','#552815','#36241e','#22222a','#c8c2bd','#ca8294'];
export const fabric=['#135158','#891e36','#dd872e','#e6d7bd','#455d3c','#374875','#28262d','#c98eae','#87a8c6'];
export const coats=['Стёганая куртка','Пальто','Спорт','Косуха','Бомбер','Худи','Тренч','Дублёнка','Джинсовка','Свитер'];
export const extras=['Без аксессуаров','Шарф','Шапка и шарф','Наушники','Рюкзак','Круглые очки','Тёмные очки','Сумка через плечо','Фотоаппарат','Цепочка','Жемчуг','Поясная сумка','Шейный платок'];
export const hats=['Без убора','Бини','Кепка','Берет','Панама','Наушники меховые'];
export const shoes=['Ботинки','Кроссовки','Высокие сапоги','Кеды'];
export const cuts=['Прямые','Карго','Джоггеры','С лампасами'];
export const styles=[
 [2,3,168,0,0,6,3,1],[3,4,162,1,4,6,2,4],[1,6,170,2,7,5,3,3],
 [0,0,165,1,3,4,1,0],[5,5,174,3,6,5,7,5],[2,4,181,1,2,6,0,1],
 [4,6,188,3,6,5,3,0],[1,2,178,2,5,6,8,4],[6,5,184,0,1,6,3,3],
 [3,7,176,1,5,6,2,5],[3,3,165,0,4,6,3,1],[1,7,160,1,1,5,3,4],
 [0,0,158,2,7,5,8,0],[5,2,186,0,2,6,1,1],[2,5,171,3,6,4,2,4]
];
export function preset(id=0){
 const [skin,hair,height,coat,top,pants,accent,extra]=styles[id];
 return {id,skin,hair,height,coat,top,pants,accent,extra,hat:0,shoes:0,cut:0};
}
const fields=Object.keys(preset());
const ranges=[GUEST_PROFILES.length,skin.length,hair.length,41,coats.length,fabric.length,fabric.length,fabric.length,extras.length,hats.length,shoes.length,cuts.length];
function check(values){return values.reduce((n,x)=>(n*43+x)%1291,17).toString(36).padStart(2,'0')}
export function encodeLook(look){
 const values=fields.map((k,i)=>(look[k]??(i>=9?0:NaN))-(k==='height'?150:0));
 if(!values.every((v,i)=>Number.isInteger(v)&&v>=0&&v<ranges[i]))throw Error('Недопустимый параметр');
 const modern=values.slice(9).some(Boolean)||look.coat>3||look.extra>5;
 if(!modern)values.length=9;
 const str=values.map((v,i)=>v.toString(36).padStart(i===3?2:1,'0')).join('');
 return [modern?'YU2':'YU1',str.slice(0,5),str.slice(5,10),str.slice(10),check(values)].filter(Boolean).join('-').toUpperCase();
}
export function decodeLook(code){
 const str=String(code).replace(/[\s-]/g,'').toLowerCase();
 if(!/^(yu1[a-z0-9]{12}|yu2[a-z0-9]{15})$/.test(str))return null;
 const values=[...str.slice(3,6),str.slice(6,8),...str.slice(8,-2)].map(v=>parseInt(v,36));
 if(!values.every((v,i)=>v<ranges[i])||str.slice(-2)!==check(values))return null;
 if(str.startsWith('yu1')){
  if(values[4]>3||values[8]>5)return null;
  values.push(0,0,0);
 }
 return Object.fromEntries(fields.map((k,i)=>[k,values[i]+(k==='height'?150:0)]));
}
export function savedLook(){
 try{return decodeLook(localStorage.getItem('yu.walk.look'))||preset()}catch{return preset()}
}
