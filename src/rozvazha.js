import * as T from 'three';
import {assetUrl} from './asset-url.js';

// Local tangent frame, metres. Source: © OpenStreetMap contributors, ODbL,
// 2026-10-18 extract. Rotate the long edge of way 600543423 onto X.
// The exact door offset along the wall is estimated from IMG_3972 at 0:30/0:45.
const origin=[31.27794,58.525768];
const slope=2.9/88.5,cos=1/Math.hypot(1,slope);
export function project(lon,lat){
 const e=(lon-origin[0])*58270+8,n=(origin[1]-lat)*111320-.785;
 return [cos*(e+slope*n),5+cos*(n-slope*e)];
}
export const street={
 west:-30.1,east:58.45,front:5, // 600543423
 tihvinskaya:-42.3,velikaya:132.7,road:33.9, // 31385949,35965009,31389301
 kiosk:[-26.7,19.7,17.4,3.8], // 543176104
 fifteen:[60,107,6.85], // 28187314
 eleven:[-111,-54.4,20.2], // 600433467
 crossing:120.3 // 715451081
};
export const beds=[-11,1,13,25,37,49];
export const bounds={x:121,z:26.3,minX:-37.6,minZ:-5.2};
export function locationName(x,z){
 if(x<-30)return 'У Тихвинской';
 if(x>107)return 'К Великой улице';
 if(x>59)return 'Розважа, 15';
 if(x< -17&&z>14)return 'У цветочного павильона';
 return Math.abs(x)<1.9&&z<5?'Внутри кофейни':'Розважа, 13';
}
export function district({group,p,m,solid,windows}){
 const {box,cyl,rod,sphere,plane,text}=p;
 const houses=group('rozvazha-osm'),road=group('rozvazha-asphalt'),park=group('park-across-rozvazha');
 const iron=m.standard('#26343e',{metalness:.48,roughness:.36}),snow=m.standard('#e2e8ef');
 const warm=m.standard('#e9d4b0',{emissive:'#ffb86a',emissiveIntensity:.3});
 const glass=m.standard('#42606c',{roughness:.16,metalness:.38});
 const plaster=m.standard('#ebc899',{map:m.photo('plaster',7,3),bumpMap:m.photo('plaster',7,3),bumpScale:.012});
 const asphalt=m.standard('#484f57',{roughness:.74,bumpMap:m.photo('plaster',30,4),bumpScale:.007});
 const [x,z,w,d]=street.kiosk;
 // Shop, photo-matched dark awning, raised trim and recessed glazing.
 solid(x,z,w,d);
 box(houses,'flower-kiosk',x,1.52,z,w,3.04,d,iron);
 box(houses,'kiosk-eaves',x,3.08,z,w+.42,.15,d+.56,snow);
 for(const side of [-1,1]){
  const face=z+side*(d/2+.03);
  for(let i=-5;i<=5;i++){
   box(houses,'florist-window',x+i*1.52,1.43,face,1.425,2.24,.05,glass);
   if(i%3!==0)plane(houses,'window-plants',x+i*1.52,1.34,face+side*.031,1.4,1.95,m.photoMaterial('shop-window'),side<0?Math.PI:0);
  }
  text(houses,'Ц В Е Т Ы',x,2.8,face+side*.05,3.6,.41,{size:112,rot:side<0?Math.PI:0});
 }
 box(houses,'awning',-21,3.14,6.65,13,.15,3.3,iron);
 for(let i=-27;i<=-15;i+=3){
  cyl(houses,'awning-post',i,1.52,8.24,.053,.072,3.08,iron);solid(i,8.24,.16,.16);
  rod(houses,[i,2.45,8.24],[i,3.11,7.44],.035,iron);
 }
 for(let x=-27;x<=57;x+=6.8){
  box(houses,'under-canopy-light',x,3.238,5.91,1.27,.05,.106,warm);

 }
 // Sample individual panes from the original 00:30 street frame.
 // Coordinates use the 619 × 1100 reference viewport, TL TR BL BR.
 const photo=new T.TextureLoader().load(assetUrl('reference/street.jpg'));
 photo.colorSpace=T.SRGBColorSpace;photo.anisotropy=8;
 const retail=m.standard('#f6f7fa',{map:photo,roughness:.27,metalness:.1});
 const panes=[
  [[4,542],[46,547],[4,650],[46,644]],
  [[49,547],[98,551],[49,644],[98,638]],
  [[123,555],[163,559],[123,631],[163,629]],
  [[165,559],[201,562],[165,629],[201,626]],
  [[212,563],[247,567],[212,624],[247,622]],
  [[280,570],[313,573],[280,617],[313,616]]
 ];
 for(let i=0;i<24;i++){
  const x=6.3+2.2*i,pts=panes[[0,1,2,3,5,4,3,2,5,2,3,4][i%12]];
  const display=plane(houses,'retail-window',x,1.605,5.335,2.095,2.087,retail);
  pts.forEach(([u,v],k)=>display.geometry.attributes.uv.setXY(k,u/619,1-v/1100));
  box(houses,'retail-sill',x,.55,5.42,2.14,.043,.19,m.frame);
  box(houses,'transom-glass',x,2.94,5.36,2.06,.39,.04,glass);
  if(i%6===4){
   box(houses,'shop-door',x,1.35,5.45,2.05,2.65,.115,glass);
   for(const side of [-1,0,1])box(houses,'shop-mullion',x+side*.98,1.35,5.53,.075,2.65,.07,m.frame);
   for(const side of [-1,1])rod(houses,[x+side*.12,.91,5.61],[x+side*.12,1.48,5.61],.023,m.metal);
  }
 }
 text(houses,'РОЗВАЖА  13',-2.85,3.03,5.43,1.78,.41,{background:'#26486a',color:'#f8faf9',size:128});
 // Neighbouring façades follow the projected fronts. Recessed rear wings
 // beyond the pedestrian area are simplified.
 function block([left,right,front],floors,depth,mat){
  const width=right-left,c=(left+right)/2,h=floors*3.35+.6;
  solid(c,front-depth/2,width,depth);
  box(houses,'street-block',c,h/2,front-depth/2,width,h,depth,mat);
  for(const height of [.4,3.45,h-.54,h])box(houses,'cornice',c,height,front+.16,width+.2,.19,.4,m.white);
  box(houses,'snow-cap',c,h+.2,front-depth/2,width+.42,.25,depth+.72,snow);
  const bays=Math.floor(width/3.15);
  for(let i=0;i<bays;i++){
   const x=left+(i+.5)*width/bays;
   for(let j=0;j<floors;j++){
    const y=1.93+3.32*j;
    if(j===0&&left===street.fifteen[0]){
     box(houses,'arcade-pier',x-1.42,1.7,front+.18,.4,3.4,.48,m.white);
     box(houses,'arched-entry',x,1.05,front+.08,2.46,2.04,.18,glass);
     const recess=new T.Mesh(new T.CircleGeometry(1.23,32,0,Math.PI),glass);
     recess.position.set(x,2.07,front+.17);houses.add(recess);
     const arch=new T.Mesh(new T.TorusGeometry(1.25,.126,6,24,Math.PI),m.white);
     arch.position.set(x,2.07,front+.22);houses.add(arch);continue;
    }
    box(houses,'window-surround',x,y,front+.08,1.84,2.06,.22,m.white);
    plane(houses,'window-glass',x,y,front+.201,1.53,1.81,windows[(i+j)%2]);
    box(houses,'sash',x,y,front+.24,.062,1.89,.09,m.frame);
    box(houses,'sill',x,y-.97,front+.26,1.94,.085,.38,snow);
   }
   if(i%4===0)cyl(houses,'downpipe',x-1.24,h/2,front+.23,.07,.07,h,iron,10);
  }
  for(const side of [-1,1]){
   const edge=side<0?left:right;
   for(let y=.65;y<h;y+=.57)box(houses,'quoins',edge-side*.35,y,front+.05,.82,.49,.25,m.white);
   for(let i=1.8;i<depth;i+=3.14)for(let f=0;f<floors;f++){
    box(houses,'side-window-trim',edge,1.98+f*3.32,front-i,.2,2.18,1.75,m.white);
    plane(houses,'side-window',edge+side*.11,1.98+f*3.32,front-i,1.54,1.92,windows[f%2],side*Math.PI/2);
   }
  }
 }
 block(street.fifteen,3,23,plaster);
 block(street.eleven,5,15,m.plaster);
 block([-29.8,-15.7,-9],4,65,m.plaster);
 block([145,182,7],3,28,plaster);
 block([-181,-132,18],3,23,plaster);
 text(houses,'РОЗВАЖА  15',61.74,3.04,7.26,2.03,.47,{background:'#254461',size:132});
 for(let i=0;i<4;i++)box(houses,'central-attic',83.5,10.84+i*.21,7,10-i*1.7,.26,.42,m.white);
 // Close the side alley outside the playable footprint.
 solid(59.3,-1,2.1,12);box(houses,'gate',59.26,1.5,4.87,1.66,3,.095,iron);
 solid(2.98,5.31,2,.52);solid(-2.58,6.62,1.12,1.1);
 solid(-16,5.17,28,.32);solid(30.2,5.17,56.5,.32);
 const r=street.road;
 box(road,'ground',0,-.39,34,410,.26,300,snow);
 box(road,'four-lane-road',0,-.171,r,390,.09,14.4,asphalt);
 for(const [x,width] of [[street.tihvinskaya,7],[street.velikaya,10]]){
  box(road,'cross-street',x,-.185,-23,width,.13,107,asphalt);
  for(let j=-69;j<27;j+=6)box(road,'dash',x,-.117,j,.09,.009,2,m.white);
 }
 for(let x=-170;x<180;x+=6){
  for(const s of [-1,1]){
   box(road,'lane-marking',x,-.122,r+s*3.5,2,.01,.095,m.white);
   box(road,'centre-line',x,-.122,r+s*.095,6,.01,.085,m.white);
   box(road,'kerb',x,.006,r+s*7.26,6,.066,.25,m.frame);
  }
 }
 for(let i=0;i<13;i++)box(road,'zebra',street.crossing,-.116,r-6+i,4,.012,.51,m.white);
 for(let x=-37;x<119;x+=2){
  rod(road,[x,0,26.44],[x,1,26.44],.032,iron);
  for(const y of [.15,.88]){rod(road,[x,y,26.44],[x+2,y,26.44],.021,iron);rod(road,[x,y,26.44],[x+2,1.03-y,26.44],.017,iron)}
 }
 const lamps=[];
 for(let x=-34;x<125;x+=12){
  const z=24.95;
  solid(x,z,.43,.43);cyl(road,'lamp-base',x,.32,z,.126,.22,.64,iron);
  cyl(road,'lamp-post',x,2.45,z,.054,.096,4.35,iron);
  for(const y of [.65,4.46,4.65])cyl(road,'collar',x,y,z,.114,.114,.08,iron);
  cyl(road,'lit-glass',x,4.96,z,.236,.153,.65,warm,6);
  cyl(road,'cap',x,5.37,z,.05,.32,.19,iron,6);
  sphere(road,'finial',x,5.52,z,.078,iron);
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3;
   rod(road,[x+Math.sin(a)*.155,4.63,z+Math.cos(a)*.155],[x+Math.sin(a)*.24,5.29,z+Math.cos(a)*.24],.016,iron);
  }
  lamps.push(x);
  if(x< -17)continue;
  const bx=x+3,bz=22.8;
  solid(bx,bz,2.18,.74);
  for(const s of [-1,1]){
   box(road,'bench-leg',bx+s*.82,.23,bz,.092,.48,.62,iron);
   box(road,'back-rest',bx+s*.82,.61,bz+.24,.07,.77,.07,iron).rotation.x=.15;
  }
  for(let j=0;j<5;j++)box(road,'oak-plank',bx,.48,bz-.25+j*.116,2.16,.058,.103,m.wood,.012);
  for(let j=0;j<3;j++)box(road,'back-plank',bx,.65+j*.126,bz+.21+j*.02,2.16,.107,.049,m.wood,.01);
 }
 let seed=76213;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 // Fine winter silhouettes along the park side of the road.
 const bark=m.standard('#554c46');
 const trees=138,limbs=8;
 const twigs=new T.InstancedMesh(new T.CylinderGeometry(.72,1,1,5,1,true),bark,trees*limbs*3);
 const stem=new T.Object3D(),axis=new T.Vector3(0,1,0),delta=new T.Vector3();
 twigs.name='park-linden-branches';twigs.count=0;park.add(twigs);
 function branch(a,b,r){
  stem.position.fromArray(a);
  delta.fromArray(b).sub(stem.position);
  stem.position.addScaledVector(delta,.5);
  stem.scale.set(r,delta.length(),r);
  stem.quaternion.setFromUnitVectors(axis,delta.normalize());
  stem.updateMatrix();
  twigs.setMatrixAt(twigs.count++,stem.matrix);
 }
 for(let i=0;i<trees;i++){
  const x=-126+rand()*380,z=44+rand()*43,h=4+rand()*6;
  cyl(park,'linden',x,h*.5,z,.09,.32,h,bark,7);
  for(let j=0;j<limbs;j++){
   const a=j*2.4+i,at=[x,h*(.43+.06*j),z],tip=[x+Math.cos(a)*2.4,h*(.85+.053*j),z+Math.sin(a)*2.4];
   branch(at,tip,.063);
   for(const s of [-1,1])branch(tip,[tip[0]+s*(rand()+.41),tip[1]+1.7,tip[2]+s],.023);
   if(i%3===0)sphere(park,'snowy-crown',...tip,1.72,m.standard('#84948f')).scale.y=.86;
  }
 }
 return {lamps,night(on){warm.emissiveIntensity=on?3.5:.32;for(const mat of [...windows,retail]){
  mat.emissiveMap=mat.map;mat.emissive.set('#ffb571');mat.emissiveIntensity=on?(mat===retail?.58:.84):0;mat.needsUpdate=true;
 }}};
}
