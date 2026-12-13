import {inset} from '../dist/black-quarter.js';
// Local, deterministic audit. Reuse the production projection and software
// renderer. Merchant photographs are inputs, never distributed with the site.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import {fits} from '../dist/boot-fits.js';
import {decodeIron,renderIron} from '../dist/iron.js';
import {grainFromPhoto} from '../dist/iron-finish.js';
import {removeMatte} from '../dist/studio-light.js';
import {outsoleMap} from '../dist/outsole.js';
import {frameBounds,projectedBounds} from '../dist/inspection.js';
import {photoTour,targetAtAngle} from '../dist/photo-tour.js';
import {maskSurround} from '../dist/iron-snap.js';
import {liningPatch} from '../dist/iron-lining.js';

export {fits};
export const sharp=createRequire(import.meta.url)('sharp');
export const size=1024;
export const raw={width:size,height:size,channels:4};
export const wholeViews=spec=>photoTour(spec).filter(t=>t.presentation==='aligned'&&!t.crop.detail&&!t.mirror);
export function sourcesIn(dir){
  const manifest=JSON.parse(readFileSync(join(dir,'required.json')));
  const paths=new Map(Object.entries(manifest).map(([file,url])=>[url,join(dir,file)]));
  return url=>{
    if(!paths.has(url))throw Error('Missing camera in required.json. Refresh the manifest before reviewing this model.');
    return paths.get(url);
  };
}
// Mirror the 1200 px material path in iron.js, including the fitted lining.
export async function loadModel(spec,file,suffix=''){
  const area=async(url,left,top,width,height,w=width,h=height)=>sharp(file(url))
    .extract({left,top,width,height}).resize(w,h,{fit:'fill'}).ensureAlpha().raw().toBuffer();
  const bin=name=>readFileSync(new URL('../dist/assets/'+spec.id+suffix+name+'.bin',import.meta.url));
  const model=decodeIron(Uint8Array.from(bin('')).buffer,false,spec.id);
  model.light=bin('-light');
  const front=await area(spec.front,...(model.plain?[483,410]:[304,340]),368,556);
  if(!model.plain){
    const {x,y,w,h,u,v}=liningPatch,patch=await area(spec.front,x,y,w,h);
    for(let j=0;j<h;j++)front.set(patch.subarray(4*j*w,4*(j+1)*w),4*(368*(j+v)+u));
  }
  let rear=model.plain?await area(spec.rear,550,360,330,660,320,640):
    await area(spec.rear,480,106,417,834,320,640);
  if(model.hasQuarter)rear=Buffer.concat([rear,await area(spec.rear,inset.x,inset.y,inset.w,inset.h)]);
  model.textures=[removeMatte(await area(spec.gallery[0],168,392,912,608),912),
    outsoleMap(await area(spec.gallery[4],0,0,1200,1200),1200),removeMatte(rear,320),removeMatte(front,368)];
  model.finish.grain=grainFromPhoto(await area(spec.grain,...(model.plain?[876,211]:[818,886]),256,256));
  return model;
}
export function draw(model,yaw,pitch,pass='still'){
  const frame=frameBounds(projectedBounds(model.mesh.v,yaw,pitch),size,size);
  const array=new Uint8ClampedArray(size*size*4);
  renderIron(model,size,size,yaw,pitch,frame.scale,array,pass,frame.x,frame.y);
  return {frame,render:array};
}
export async function paired(model,entry,file){
  const {yaw,pitch,crop}=targetAtAngle(entry,entry.crop.polar?-entry.pitch:0);
  const [left,top,width,height]=crop.box,[w,h]=crop.format??[1200,1200];
  const source=file(crop.source),metadata=await sharp(source).metadata();
  if(metadata.width!==w||metadata.height!==h)throw Error('Review source dimensions for '+source);
  let image=sharp(source).extract({left,top,width,height}).ensureAlpha();
  if(crop.clip){
    const input=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${left} ${top} ${width} ${height}"><path fill="white" d="${crop.clip}"/></svg>`);
    image=image.composite([{input,blend:'dest-in'}]);
  }
  const rgba=new Uint8ClampedArray(await image.raw().toBuffer());
  maskSurround(rgba,width,height,crop.alpha);
  const {frame,render}=draw(model,yaw,pitch);
  const scale=Math.min(frame.w/width,frame.h/height)*(crop.scale??1);
  const rw=Math.round(width*scale),rh=Math.round(height*scale);
  const x0=Math.floor((size-rw)/2),y0=Math.floor((size-rh)/2);
  if(x0<0||y0<0||entry.mirror||entry.crop.detail||entry.presentation!=='aligned'||
      (crop.polar&&Math.abs(yaw-crop.polarYaw)>1e-6))throw Error('Unsupported audit camera '+entry.key);
  const photo=await sharp(rgba,{raw:{width,height,channels:4}}).resize(rw,rh,{fit:'fill'})
    .extend({top:y0,left:x0,right:size-rw-x0,bottom:size-rh-y0,background:'#00000000'}).raw().toBuffer();
  const origin={x0,y0,left,top,sx:rw/width,sy:rh/height};
  return {photo,render,origin,yaw,pitch};
}
