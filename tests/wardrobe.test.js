import test from 'node:test';
import assert from 'node:assert/strict';
import {preset,styles,encodeLook,decodeLook,savedLook} from '../src/look.js';
import {project,street} from '../src/rozvazha.js';

test('YU1 codes round trip all characters and editable ranges',()=>{
 assert.equal(encodeLook(preset()),'YU1-0230I-00631-BY');
 for(let i=0;i<styles.length;i++){
  for(let n=0;n<41;n++){
   const look={...preset(i),height:150+n,skin:n%7,hair:n%9,coat:n%4,top:n%9,pants:(n+2)%9,accent:(n+1)%9,extra:n%6};
   const code=encodeLook(look);
   assert.deepEqual(decodeLook(code.toLowerCase().replaceAll('-',' ')),look);
   assert.equal(decodeLook(code.slice(0,-1)+(code.endsWith('0')?'1':'0')),null);
  }
 }
});
test('unknown or damaged codes never overwrite defaults',()=>{
 for(const s of ['YU2-0230I-00631-BY','YU1-0230I-0063X-BY','YU1-',null,123,''])assert.equal(decodeLook(s),null);
 assert.deepEqual(savedLook(),preset());
 assert.throws(()=>encodeLook({...preset(),height:225}));
});
test('rotated frontage agrees with OSM way 600543423',()=>{
 for(const [east,south,x] of [[-38.1,-.2,street.west],[50.4,2.7,street.east]]){
  const [a,b]=project(31.27794+east/58270,58.525768-south/111320);
  assert.ok(Math.abs(a-x)<.1&&Math.abs(b-street.front)<.03);
 }
});

test('YU2 preserves extended wardrobe and rejects damaged codes',()=>{
 for(let n=0;n<65;n++){
  const look={...preset(n%styles.length),coat:4+n%6,extra:n%13,hat:n%6,shoes:n%4,cut:(n+1)%4};
  const code=encodeLook(look);
  assert.match(code,/^YU2-/);
  assert.deepEqual(decodeLook(code),look);
  assert.equal(decodeLook(code.slice(0,-1)+(code.endsWith('0')?'1':'0')),null);
 }
 assert.equal(encodeLook({...preset(),coat:4,hat:2,extra:8,cut:1,shoes:1}),'YU2-0230I-40638-211-KM');
 for(const [key,value] of Object.entries({hat:6,cut:4,shoes:4,coat:10,extra:13}))
  assert.throws(()=>encodeLook({...preset(),[key]:value}));
});

test('compressed model keeps VRM rig, expressions and licence',async()=>{
 const {readFileSync}=await import('node:fs');
 const {gunzipSync}=await import('node:zlib');
 const model=name=>readFileSync(new URL('../public/models/'+name,import.meta.url));
 const full=model('barista-base.vrm'),packed=model('avatar-v1.bin');
 assert.ok(packed.length<full.length/3);
 const bytes=gunzipSync(packed);
 assert.equal(bytes.readUInt32LE(8),bytes.length);
 const vrm=data=>JSON.parse(data.subarray(20,20+data.readUInt32LE(12))).extensions.VRMC_vrm;
 const source=vrm(full),web=vrm(bytes);
 delete source.meta.thumbnailImage;
 assert.deepEqual(web.meta,source.meta);
 assert.deepEqual(web.humanoid,source.humanoid);
 assert.deepEqual(Object.keys(web.expressions.preset),['blink','happy','relaxed']);
});
