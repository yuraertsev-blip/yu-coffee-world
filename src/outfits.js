import * as T from 'three';

// All measurements are in bind-pose metres. Each detail follows its parent joint.
export function styleOutfit(look,parts){
 const {head,chest,coat,trim,black,gold,box,oval,shell,mesh,cord}=parts;
 const {hat,extra}=look;
 const band=(y,w,d,h,m=trim)=>shell(chest,m,[[y,w,d],[y+.008,w+.003,d+.003],[y+h,w,d],[y+h+.004,w-.01,d-.01]]);
 const ring=(parent,m,x,y,z,r,thick)=>mesh(parent,new T.TorusGeometry(r,thick,6,24),m,x,y,z);
 const red=new T.MeshStandardMaterial({color:'#b83222'});
 const ivory=new T.MeshStandardMaterial({color:'#fff1d2'});
 switch(look.coat){
  case 4: // Varsity jacket
   band(.782,.194,.154,.064);
   band(.801,.198,.159,.009,coat);band(.822,.198,.159,.009,coat);
   for(let j=0;j<6;j++)oval(chest,ivory,0,.865+j*.068,.157,.012,.012,.008);
   for(const s of [-1,1])box(chest,trim,.083+s*.014,1.18,.143,.014,.078,.009).rotation.z=s*.39;
   break;
  case 5: // Warm hood and kangaroo pocket
   oval(chest,coat,0,1.266,-.12,.195,.128,.121);
   oval(chest,trim,0,1.274,-.155,.162,.09,.092);
   box(chest,coat,0,.953,.147,.249,.145,.045,.02);
   for(const s of [-1,1]){
    cord(chest,trim,.006,[s*.033,1.33,.092],[s*.045,1.23,.169],[s*.04,1.106,.167]);
    box(chest,gold,s*.04,1.099,.168,.011,.029,.012);
    cord(chest,trim,.004,[s*.119,.944,.17],[s*.098,.988,.17],[s*.079,1.02,.17]);
   }
   break;
  case 6: // Double-breasted trench
   band(.975,.182,.153,.049);
   box(chest,gold,0,1,.16,.07,.057,.011);
   box(chest,trim,0,1,.169,.054,.04,.011);
   for(const s of [-1,1]){
    box(chest,trim,s*.131,1.303,.042,.084,.016,.081).rotation.z=-s*.18;
    box(chest,trim,s*.095,1.19,.137,.064,.216,.018).rotation.z=-s*.39;
    for(let i=0;i<4;i++)oval(chest,black,.063*s,.827+i*.108,i===0?.178:.148,.015,.015,.009);
   }
   break;
  case 7: // Shearling
   band(.78,.198,.155,.052,ivory);
   band(1.263,.187,.158,.061,ivory);
   for(const s of [-1,1]){
    cord(chest,ivory,.027,[s*.117,1.305,.11],[s*.081,1.224,.156],[0,1.132,.157]);
    box(chest,ivory,.11*s,.927,.132,.02,.096,.014).rotation.z=-s*.48;
   }
   break;
  case 8: // Denim yoke and flaps
   band(.799,.193,.154,.026);
   for(const s of [-1,1]){
    box(chest,coat,s*.089,1.128,.137,.101,.118,.023,.009);
    box(chest,trim,s*.089,1.177,.153,.103,.034,.009);
    oval(chest,gold,s*.089,1.171,.161,.008,.008,.006);
    cord(chest,trim,.003,[s*.11,.845,.132],[s*.104,1,.106],[s*.091,1.066,.13]);
    box(chest,trim,s*.07,1.268,.13,.057,.111,.019).rotation.z=s*.44;
   }
   for(let j=0;j<6;j++)oval(chest,gold,0,.854+j*.073,.155,.009,.009,.007);
   break;
  case 9:
   for(const [y,w,d] of [[.805,.198,.157],[1.108,.184,.154],[1.15,.19,.16],[1.215,.201,.166]])band(y,w,d,.031);
   band(1.3,.114,.111,.046);
   break;
 }
 if(hat===1||hat===3||hat===4){
  const beret=hat===3;
  oval(head,trim,beret?-.034:0,beret?.151:.134,-.024,beret?.172:.149,beret?.073:.109,.167);
  shell(head,trim,[[.068,.143,.157],[.081,.155,.169],[.111,.154,.168],[.118,.137,.159]]);
  if(hat===4)shell(head,trim,[[.063,.207,.214],[.077,.192,.204],[.115,.144,.158]]);
  if(beret)oval(head,trim,-.047,.225,-.021,.015,.018,.016);
  box(head,gold,.045,.095,.16,.036,.023,.006);
 }
 if(hat===2){
  oval(head,trim,0,.119,-.017,.148,.104,.167);
  oval(head,trim,0,.082,.14,.151,.014,.119);
  oval(head,coat,0,.223,-.018,.015,.009,.015);
  for(const s of [-1,1])cord(head,coat,.002,[0,.222,-.014],[s*.057,.193,.078],[s*.085,.119,.122]);
  ring(head,ivory,0,.132,.149,.025,.004);
 }
 if(hat===5){
  cord(head,trim,.015,[-.137,.007,0],[-.116,.132,0],[0,.202,0],[.116,.132,0],[.137,.007,0]);
  for(const s of [-1,1]){
   oval(head,trim,s*.131,.008,0,.052,.072,.062);
   for(let i=0;i<9;i++)oval(head,trim,s*.147,.008+Math.cos(i*.698)*.048,Math.sin(i*.698)*.042,.029,.029,.029);
  }
 }
 if(extra===6){
  const front=look.id>=10?.153:.12;
  for(const s of [-1,1]){
   box(head,black,s*.048,-.002,front,.088,.055,.016,.008).rotation.z=s*.11;
   box(head,gold,s*.087,.011,front+.009,.009,.004,.004);
   cord(head,black,.004,[s*.089,.014,front],[s*.107,.01,.063],[s*.109,.003,0]);
  }
  box(head,gold,0,.008,front,.026,.008,.009);
 }
 if(extra===7||extra===11){
  if(extra===7){
   cord(chest,black,.016,[-.106,1.302,-.115],[-.117,1.331,.012],[-.1,1.265,.139],[.014,1.103,.174],[.128,.955,.141]);
   cord(chest,black,.016,[-.106,1.302,-.115],[.018,1.08,-.167],[.155,.93,-.113],[.17,.92,.07]);
  }else band(.89,.201,.177,.045,black);
  const x=extra===7?.108:0;
  box(chest,trim,x,.925,.179,.214,.143,.074,.029);
  box(chest,black,x,.94,.22,.151,.009,.007);
  box(chest,gold,x+.065,.931,.227,.012,.026,.007);
 }
 if(extra===8){
  for(const s of [-1,1])cord(chest,black,.008,[s*.068,1.335,.07],[s*.085,1.229,.156],[s*.089,1.052,.172]);
  box(chest,black,0,1.023,.197,.193,.121,.078,.012);
  box(chest,gold,0,1.077,.2,.185,.021,.081);
  box(chest,black,0,1.097,.2,.062,.025,.064);
  oval(chest,black,0,1.018,.243,.059,.059,.052);
  ring(chest,gold,0,1.018,.274,.047,.005);
  oval(chest,red,.072,1.05,.239,.008,.008,.005);
 }
 if(extra===9||extra===10){
  const path=[];
  for(let i=0;i<=24;i++){
   const x=(i-12)/12;
   const point=[x*.081,1.163+x*x*.169,.181-.099*x**6];
   path.push(point);
   if(extra===10)oval(chest,ivory,...point,.009,.009,.009);
  }
  cord(chest,gold,.0035,...path);
  if(extra===9)ring(chest,gold,0,1.142,.184,.021,.005);
 }
 if(extra===12){
  band(1.281,.141,.15,.049);
  for(const s of [-1,1])box(chest,trim,.057+s*.019,1.231,.169,.043,.144,.017).rotation.z=s*.39;
  oval(chest,trim,.051,1.29,.155,.039,.037,.036);
 }
}
