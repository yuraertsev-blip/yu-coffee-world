import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {VRMLoaderPlugin} from '@pixiv/three-vrm';
import {assetUrl} from './asset-url.js';

let binary;
async function download(progress){
 const packed=typeof DecompressionStream!=='undefined';
 const url=assetUrl(packed?'models/avatar-v1.bin':'models/barista-base.vrm');
 const response=await fetch(url);
 if(!response.ok)throw Error('Не удалось скачать модель персонажа');
 const bytes=Number(response.headers.get('content-length'));
 let read=0;
 const stream=response.body.pipeThrough(new TransformStream({
  transform(chunk,controller){
   read+=chunk.length;
   if(bytes)progress(Math.min(1,read/bytes));
   controller.enqueue(chunk);
  }
 }));
 const data=await new Response(packed?stream.pipeThrough(new DecompressionStream('gzip')):stream).arrayBuffer();
 progress(1);
 return data;
}
export function avatarBytes(progress=()=>{}){
 return binary??=download(progress).catch(error=>{binary=null;throw error});
}
export async function parseAvatar(){
 const loader=new GLTFLoader();
 loader.register(p=>new VRMLoaderPlugin(p));
 const data=await avatarBytes();
 return (await loader.parseAsync(data,'')).userData.vrm;
}
