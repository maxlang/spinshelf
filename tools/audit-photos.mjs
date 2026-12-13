// Replay a review against local, unmodified source images. The contact
// sheets contain supplier imagery and belong outside the served files.
// Run with node tools/audit-photos.mjs /absolute/working-directory
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createRequire} from 'node:module';
import {fits} from '../dist/boot-fits.js';
import {decodeIron,renderIron} from '../dist/iron.js';
import {grainFromPhoto} from '../dist/iron-finish.js';
import {removeMatte} from '../dist/studio-light.js';
import {outsoleMap} from '../dist/outsole.js';
import {frameBounds,projectedBounds} from '../dist/inspection.js';
import {photoTour,targetAtAngle,referenceProjection,detailProjection} from '../dist/photo-tour.js';
import {maskSurround,orientedCrop,referenceWindow} from '../dist/iron-snap.js';
import {liningPatch} from '../dist/iron-lining.js';

const sharp=createRequire(import.meta.url)('sharp');
if(!process.argv[2])throw Error('Supply a working directory outside the checkout.');
const root=resolve(process.argv[2]),n=420;
mkdirSync(root,{recursive:true});
const report=[],required={};
for(const f of Object.values(fits)){
  const folder=join(root,f.sku);
  mkdirSync(folder,{recursive:true});
  f.gallery.forEach((url,i)=>required[f.sku+'/'+i+'.webp']=url);
  for(const t of photoTour(f))if(!Object.values(required).includes(t.crop.source))required[f.sku+'/'+t.key+'.img']=t.crop.source;
}
writeFileSync(join(root,'required.json'),JSON.stringify(required,null,2));
const sources=new Map(Object.entries(required).map(([f,u])=>[u,join(root,f)]));
const missing=[...sources.values()].filter(file=>!existsSync(file));
if(missing.length){
  console.error('Wrote required.json. Supply the '+missing.length+' missing source files in '+root+' and run again.');
  process.exit(1);
}
const area=async(source,left,top,width,height,w=width,h=height)=>sharp(sources.get(source))
  .extract({left,top,width,height}).resize(w,h,{fit:'fill'}).ensureAlpha().raw().toBuffer();
async function fittedModel(spec){
  const bin=name=>readFileSync(new URL('../dist/assets/'+spec.id+name+'.bin',import.meta.url));
  const model=decodeIron(Uint8Array.from(bin('')).buffer,false,spec.id);
  model.light=bin('-light');
  const g=spec.gallery;
  const front=await area(spec.front,...(model.plain?[483,410]:[304,340]),368,556);
  if(!model.plain){
    const {x,y,w,h,u,v}=liningPatch,patch=await area(spec.front,x,y,w,h);
    for(let j=0;j<h;j++)front.set(patch.subarray(4*j*w,4*(j+1)*w),4*(368*(j+v)+u));
  }
  const rear=model.plain?await area(spec.rear,550,360,330,660,320,640):
    await area(spec.rear,480,106,417,834,320,640);
  model.textures=[removeMatte(await area(g[0],168,392,912,608),912),
    outsoleMap(await area(g[4],0,0,1200,1200),1200),removeMatte(rear,320),removeMatte(front,368)];
  model.finish.grain=grainFromPhoto(await area(spec.grain,...(model.plain?[876,211]:[818,886]),256,256));
  return model;
}
async function photograph(crop){
  const [left,top,width,height]=crop.box,[w,h]=crop.format??[1200,1200];
  const file=sources.get(crop.source),meta=await sharp(file).metadata();
  if(meta.width!==w||meta.height!==h||left<0||top<0||left+width>w||top+height>h)throw Error('Review format or bounds for '+file);
  let src=await area(crop.source,left,top,width,height);
  if(crop.clip){
    const svg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${left} ${top} ${width} ${height}"><path fill="white" d="${crop.clip}"/></svg>`);
    src=await sharp(src,{raw:{width,height,channels:4}}).composite([{input:svg,blend:'dest-in'}]).raw().toBuffer();
  }
  const pixels=new Uint8ClampedArray(src);
  if(!crop.scene&&!crop.detail)maskSurround(pixels,width,height,crop.alpha);
  return pixels;
}
const start={zoom:1,x:0,y:0};
for(const spec of Object.values(fits)){
  const model=await fittedModel(spec),vertices=model.mesh.v;
  const tiles=[];
  const tour=photoTour(spec);
  for(const entry of tour){
    const t=targetAtAngle(entry,entry.crop.polar?-entry.pitch:0);
    t.start=start;
    const {yaw,pitch,crop}=t,[,,width,height]=crop.box;
    const frame=frameBounds(projectedBounds(vertices,yaw,pitch),n,n);
    const ref=t.presentation==='reference';
    const cam=ref?referenceProjection(t,vertices,start,n,n):crop.detail?detailProjection(t,vertices,start,n,n):
      {yaw,pitch,size:frame.scale,x:frame.x,y:frame.y};
    if(Math.abs(Math.sin((cam.yaw-yaw)/2))>1e-6||Math.abs(cam.pitch-pitch)>1e-6)throw Error('Guide camera mismatch '+t.key);
    const {rotation,w,h}=orientedCrop(t);
    const win=ref?referenceWindow(t,start,n,n):{x:n/2,y:n/2,
      scale:crop.detail?.974*n/width:Math.min(frame.w/w,frame.h/h)*(crop.scale??1)};
    const source=await photograph(crop),photo=new Uint8ClampedArray(n*n*4),render=new Uint8ClampedArray(n*n*4);
    renderIron(model,n,n,cam.yaw,cam.pitch,cam.size,render,'still',cam.x,cam.y);
    const a=Math.cos(rotation)/win.scale,b=Math.sin(rotation)/win.scale;
    let both=0,either=0,area=0,seen=0;
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const dx=x+.5-win.x,dy=y+.5-win.y,k=4*(x+y*n);
      const u=Math.floor(width/2+(a*dx+b*dy)*(t.mirror?-1:1)),v=Math.floor(height/2-b*dx+a*dy);
      const j=4*(u+v*width);
      if(u>=0&&v>=0&&u<width&&v<height)photo.set(source.subarray(j,j+4),k);
      const p=photo[k+3]>=128,r=render[k+3]>=128;
      if(p)area++;if(r)seen++;
      if(p&&r)both++;if(p||r)either++;
    }
    if(!area||!seen)throw Error('Empty photo or model '+t.key);
    const overlap=ref||crop.detail?null:+(100*both/either).toFixed(1);
    report.push({id:spec.id,key:t.key,mode:t.presentation,yaw:+yaw.toFixed(3),pitch:+pitch.toFixed(3),overlap});
    const col=tiles.length/3%3,row=Math.floor(tiles.length/9);
    for(const [i,buffer] of [photo,render].entries()){
      const input=await sharp(buffer,{raw:{width:n,height:n,channels:4}}).flatten({background:'#ecece9'}).resize(197).png().toBuffer();
      tiles.push({input,left:col*405+i*199,top:row*230+26});
    }
    const label=t.key+'   '+(overlap===null?t.presentation:overlap+'%');
    const input=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="24"><text x="3" y="18" font-family="sans-serif" font-size="15">${label}</text></svg>`);
    tiles.push({input,left:col*405,top:row*230});
  }
  await sharp({create:{width:1215,height:Math.ceil(tour.length/3)*230,channels:3,background:'#fff'}}).composite(tiles).jpeg({quality:92}).toFile(join(root,spec.id+'.jpg'));
  console.log(spec.id,tour.length,'stops',report.filter(r=>r.id===spec.id&&r.overlap!=null).map(r=>r.key+' '+r.overlap+'%').join(', '));
}
writeFileSync(join(root,'results.json'),JSON.stringify(report,null,2));
const scores=Object.fromEntries(Object.keys(fits).map(id=>[id,Object.fromEntries(
  report.filter(t=>t.id===id&&t.overlap!==null).map(t=>[t.key,t.overlap])
)]));
writeFileSync(join(root,'quality-data.js'),'// 420 px silhouette IoU, in percent, from tools/audit-photos.mjs.\nexport const overlap='+JSON.stringify(scores,null,2)+';\n');
console.log(report.length+' photo and render pairs checked at '+n+'px. Only complete registered outlines scored.');
