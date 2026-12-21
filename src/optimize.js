import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// Batch static geometry per named asset group; keep source mesh names as metadata.
export function indexedCopy(geometry){
 const copy=geometry.clone();
 if(!copy.index){
  const n=copy.attributes.position.count;
  const ids=n>=65535?new Uint32Array(n):new Uint16Array(n);
  for(let i=0;i<n;i++)ids[i]=i;
  copy.setIndex(new T.BufferAttribute(ids,1));
 }
 return copy;
}
export function batchStatic(root){
 root.updateMatrixWorld(true);const inverse=new T.Matrix4().copy(root.matrixWorld).invert();const batches=new Map();
 root.traverse(o=>{let dynamic=false;for(let p=o;p;p=p.parent)if(p.userData.dynamic)dynamic=true;if(dynamic||!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||o.material.transparent)return;const key=o.material.uuid+':'+o.castShadow+':'+o.receiveShadow;if(!batches.has(key))batches.set(key,[]);batches.get(key).push(o);});
 for(const list of batches.values()){
  if(list.length<4)continue;
  const geos=list.map(o=>{const a=indexedCopy(o.geometry);a.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));return a;});
  const combined=mergeGeometries(geos,false);if(!combined){geos.forEach(g=>g.dispose());continue;}
  const mesh=new T.Mesh(combined,list[0].material);mesh.name='batch-'+root.name;mesh.userData.sourceMeshes=list.map(o=>o.name);mesh.castShadow=list[0].castShadow;mesh.receiveShadow=list[0].receiveShadow;list.forEach(o=>{o.removeFromParent();o.geometry.dispose();});geos.forEach(g=>g.dispose());root.add(mesh);
 }
}
