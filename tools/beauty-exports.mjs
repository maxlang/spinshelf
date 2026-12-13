// Run from the project root after Blender. The optional path holds its RGBA images.
import {readdirSync} from 'node:fs';
import {join} from 'node:path';
import {cameraCrop,bootPhoto} from '../dist/boot-model.js';
import {records} from '../dist/collections.js';
import {sharp} from './patch-render.mjs';
const dir=process.argv[2], dest='dist/assets/';
if(dir)for(const f of readdirSync(dir).filter(f=>/^[a-z]+\d\.png$/.test(f))){
  await sharp(join(dir,f)).webp({quality:91,alphaQuality:97,effort:5}).toFile(dest+'beauty-'+f.split('.')[0]+'.webp');
}
for(const {id,tile} of records){
  if(['black','iron','blund','moc'].includes(id))continue;
  const [left,top,width,height]=cameraCrop(tile);
  const data=await sharp(dest+'boot-profile.webp').extract({left,top,width,height}).ensureAlpha().raw().toBuffer();
  const {crop,W,H}=bootPhoto(new Uint8ClampedArray(data),width,height);
  await sharp(crop,{raw:{width:W,height:H,channels:4}}).webp({quality:92}).toFile(dest+'board-'+id+'.webp');
}
