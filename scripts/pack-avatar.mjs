// Build the web variant without changing the original, its licence or base colour maps.
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const original=readFileSync(new URL('../public/models/barista-base.vrm',import.meta.url));
const jsonSize=original.readUInt32LE(12);
const doc=JSON.parse(original.subarray(20,20+jsonSize));
const data=original.subarray(28+jsonSize);
const vrm=doc.extensions.VRMC_vrm;
delete vrm.meta.thumbnailImage;
const face=doc.meshes.find(m=>m.name==='Face');
const names=['blink','happy','relaxed'];
const indices=names.map(name=>vrm.expressions.preset[name].morphTargetBinds[0].index);
vrm.expressions={preset:Object.fromEntries(names.map((name,i)=>{
 const expression=vrm.expressions.preset[name];
 expression.morphTargetBinds[0].index=i;
 return [name,expression];
}))};
const select=list=>indices.map(i=>list[i]);
face.extras.targetNames=select(face.extras.targetNames);
for(const p of face.primitives)p.targets=select(p.targets);
for(const node of doc.nodes)if(node.weights)node.weights=select(node.weights);

// Compact referenced tables, including the sparse facial animation buffers.
function compact(key){
 const original=doc[key],ids=new Map();
 doc[key]=[];
 return (obj,field)=>{
  if(obj?.[field]===undefined)return;
  const old=obj[field];
  if(!ids.has(old)){ids.set(old,doc[key].length);doc[key].push(original[old])}
  obj[field]=ids.get(old);
 };
}
const texture=compact('textures'),image=compact('images'),accessor=compact('accessors'),view=compact('bufferViews');
for(const mat of doc.materials){
 delete mat.normalTexture;delete mat.emissiveTexture;
 const mtoon=mat.extensions.VRMC_materials_mtoon;
 delete mtoon.outlineWidthMultiplyTexture;
 mtoon.outlineWidthMode='none';
 texture(mat.pbrMetallicRoughness.baseColorTexture,'index');
 texture(mtoon.shadeMultiplyTexture,'index');
}
for(const t of doc.textures)image(t,'source');
for(const mesh of doc.meshes)for(const p of mesh.primitives){
 accessor(p,'indices');
 for(const attrs of [p.attributes,...(p.targets||[])])for(const field in attrs)accessor(attrs,field);
}
for(const skin of doc.skins)accessor(skin,'inverseBindMatrices');
for(const a of doc.accessors){
 view(a,'bufferView');view(a.sparse?.indices,'bufferView');view(a.sparse?.values,'bufferView');
}
for(const i of doc.images)view(i,'bufferView');
const chunks=[];
let size=0;
for(const v of doc.bufferViews){
 const start=v.byteOffset||0;
 chunks.push(data.subarray(start,start+v.byteLength),Buffer.alloc((-v.byteLength)&3));
 v.byteOffset=size;size+=(v.byteLength+3)&~3;
}
doc.buffers[0].byteLength=size;
const json=Buffer.from(JSON.stringify(doc));
const padded=Buffer.concat([json,Buffer.alloc((-json.length)&3,32)]);
const header=Buffer.alloc(20),bin=Buffer.alloc(8);
header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(size+padded.length+28,8);
header.writeUInt32LE(padded.length,12);header.write('JSON',16);
bin.writeUInt32LE(size);bin.write('BIN',4);
const packed=gzipSync(Buffer.concat([header,padded,bin,...chunks]),{level:9});
writeFileSync(new URL('../public/models/avatar-v1.bin',import.meta.url),packed);
console.log(original.length,'->',packed.length);
