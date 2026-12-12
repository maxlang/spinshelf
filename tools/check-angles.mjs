// Evaluate the same placement as the live photo layer, with no extra
// translation or non-uniform scaling. Optional yaw and pitch grid search.
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {fits} from '../dist/boot-fits.js';
import {photoPoses,maskSurround} from '../dist/iron-snap.js';
import {decodeIron,renderIron} from '../dist/iron.js';
import {projectedBounds,frameBounds} from '../dist/inspection.js';
const sharp=createRequire(import.meta.url)('sharp');
const [root,id,view]=process.argv.slice(2);
const spec=fits[id];
const poses=spec.poses??photoPoses;
const pose=poses.find(p=>p.label.toLowerCase().replace(' ','-')===view&&!p.mirror);
const {box,clip,source}=pose.crop;
const model=decodeIron(Uint8Array.from(readFileSync(new URL('../dist/assets/'+id+'.bin',import.meta.url))).buffer,false,id);
const [left,top,width,height]=box;
const svg=Buffer.from('<svg width="1200" height="1200" xmlns="http://www.w3.org/2000/svg"><path fill="white" d="'+clip+'"/></svg>');
const rgba=await sharp(join(root,spec.sku,spec.gallery.indexOf(source)+'.webp')).ensureAlpha().composite([{input:svg,blend:'dest-in'}]).raw().toBuffer();
const ref=new Uint8ClampedArray(await sharp(rgba,{raw:{width:1200,height:1200,channels:4}}).extract({left,top,width,height}).raw().toBuffer());
maskSurround(ref,width,height);
function evaluate(yaw,pitch,n,preview){
  const frame=frameBounds(projectedBounds(model.mesh.v,yaw,pitch),n,n);
  const data=new Uint8ClampedArray(n*n*4),scale=Math.min(frame.w/width,frame.h/height)*(pose.crop.scale??1);
  renderIron(model,n,n,yaw,pitch,frame.scale,data,'still',frame.x,frame.y);
  let both=0,either=0;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=Math.floor((x+.5-n/2)/scale+width/2),v=Math.floor((y+.5-n/2)/scale+height/2);
    const k=4*(x+y*n),j=4*(u+v*width);
    const a=u>=0&&v>=0&&u<width&&v<height&&ref[j+3]>=128,b=data[k+3]>=128;
    if(a&&b)both++;
    if(a||b)either++;
    if(preview){
      if(a&&b)preview.set(ref.subarray(j,j+4),k);
      else preview.set(a?[20,166,160,255]:b?[250,120,50,255]:[249,247,242,255],k);
    }
  }
  return {yaw,pitch,iou:both/either};
}
const initial=evaluate(pose.yaw,pose.pitch,600);
let best=initial;
if(process.argv.includes('--search')){
  let score=0;
  const back=view==='back-quarter';
  for(let i=0;i<=10;i++)for(let j=0;j<=6;j++){
    const row=evaluate(back?-.45-.04*i:Math.PI-.48-.04*i,-.06+j*.03,224);
    if(row.iou>score){best=row;score=row.iou;}
  }
  for(const step of [.018,.006]){
    const {yaw,pitch}=best;
    score=0;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const row=evaluate(yaw+step*i,pitch+step*j,384);
      if(row.iou>score){best=row;score=row.iou;}
    }
  }
}
const pixels=new Uint8ClampedArray(600*600*4);
const result=evaluate(best.yaw,best.pitch,600,pixels);
if(process.argv.includes('--preview'))await sharp(pixels,{raw:{width:600,height:600,channels:4}}).png().toFile(join(root,id+'-'+view+'.png'));
console.log(JSON.stringify({id,view,initial,result}));
