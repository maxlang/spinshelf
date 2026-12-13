// Rebuild the twelve three-view shelf previews and inspect six angles.
// Supply a path outside the checkout for the review image.
import {createRequire} from 'node:module';
import {bootPhoto,cameraCrop,buildBoot} from '../dist/boot-model.js';
import {project} from '../dist/fusion.js';
const sharp=createRequire(import.meta.url)('sharp');
const output=process.argv[2];
if(!output)throw Error('Supply the destination path for the contact sheet.');
const w=166,h=119,shots=[];
const views=[[0,0],[Math.PI/2,.1],[Math.PI,0],[-Math.PI/2,.12],[.14,1.48],[0,-1.55]];
for(let j=0;j<12;j++){
  const [left,top,width,height]=cameraCrop(j);
  const sources=[];
  for(const angle of ['profile','front','heel']){
    const a=await sharp('dist/assets/boot-'+angle+'.webp').extract({left,top,width,height}).ensureAlpha().raw().toBuffer();
    sources.push(bootPhoto(new Uint8ClampedArray(a),width,height));
  }
  const item=buildBoot(...sources);
  for(const [i,[yaw,pitch]] of views.entries()){
    const out=new Uint8ClampedArray(4*w*h);
    project(item,w,h,yaw,pitch,Math.min(101,146/item.mesh.rx),out);
    let count=0;
    for(let k=3;k<out.length;k+=4)if(out[k]>127)count++;
    if(count<400)throw Error('Empty or incomplete preview at tile '+j+' view '+i);
    shots.push({input:Buffer.from(out),raw:{width:w,height:h,channels:4},left:i*w,top:j*h});
  }
}
await sharp({create:{width:6*w,height:12*h,channels:3,background:'#ecece9'}}).composite(shots).jpeg({quality:92}).toFile(output);
console.log(shots.length+' preview renders checked.');
