// From the repo root: node tools/vanity-thumbs.mjs [edge] [output-dir] [--study]
// Requires @napi-rs/canvas and sharp only at build time. Never fetches images.
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {products} from '../dist/board-model.js';
import {canSpin,vanityShot} from '../dist/vanity.js';
const require=createRequire(import.meta.url);
const {createCanvas}=require('@napi-rs/canvas'),sharp=require('sharp');
const [, ,edge=640,out='dist/assets',flag]=process.argv;
mkdirSync(out,{recursive:true});
const study=flag==='--study',representatives=new Set();
let elapsed=0,count=0,bytes=0;
for(const p of products){
  if(!canSpin(p)||!p.vessel&&!study)continue;
  if(study){
    const shape=p.vessel?.shape??p.id;
    if(representatives.has(shape))continue;
    representatives.add(shape);
  }
  const poses=study?[null,[-44,32],[147,-26]]:[null];
  for(const [j,pose] of poses.entries()){
    const then=performance.now(),shot=vanityShot(p,pose,+edge,createCanvas);
    elapsed+=performance.now()-then;count++;
    const target=join(out,study?'study-'+j+'-'+p.key+'.webp':'vanity-'+p.key+'.webp');
    const meta=await sharp(shot.toBuffer('image/png')).webp({quality:93,alphaQuality:95,effort:5}).toFile(target);
    bytes+=meta.size;
  }
}
console.log(count+' views at '+edge+' px, '+(elapsed/Math.max(1,count)).toFixed(1)+' ms mean raster time, '+Math.round(bytes/1024)+' KiB total WebP');
