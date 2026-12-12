// Rebuild the profile used by the 8111 demonstration. Run from the
// repository root with sharp available. Each image is analyzed in memory.
// The only output is numerical fit data, never a merchant image.
import {createRequire} from 'node:module';
const sharp=createRequire(import.meta.url)('sharp');
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {gallery} from '../dist/iron-sources.js';

const observations=[];
for(let i=0;i<gallery.length;i++){
  const bytes=process.argv[2]?fs.readFileSync(process.argv[2]+'/'+(i+1)+'.webp'):
    execFileSync('curl',['-fsSL',gallery[i]],{maxBuffer:5000000});
  const data=await sharp(bytes).resize(1200,1200).removeAlpha().raw().toBuffer();
  observations.push(data);
}
function edge(data,y,limit){
  let a=1200,b=-1;
  for(let x=0;x<1200;x++)if(data[(y*1200+x)*3+1]<limit){a=Math.min(a,x);b=x;}
  return [a,b];
}
const profile=observations[0],sole=observations[4];
const outline=[];
for(let y=117;y<=1079;y+=2){
  const [a,b]=edge(sole,y,184);
  if(b<=a)continue;
  outline.push([y,a,b]);
}
if(outline.length<476||outline[150][1]>430)throw Error('Outsole image changed');
const plan=outline.filter(([y])=>y<136||y>1061||y%16===5).map(([y,a,b])=>[y,a,b]);
const top=[];
for(let x=250;x<=1040;x+=10){
  let y=390;
  while(y<930&&profile[3*(1200*y+x)+1]>164)y++;
  top.push([x,y]);
}
// Positions of seams and top of welt were marked on image 1. Use the
// measured upper silhouette for the sloping curve of the instep.
const instep=[520,550,590,640,690,740,770,800,850,880,910,950,980,1000,1020,1040].map(x=>top[(x-250)/10]);
const colors=observations.map((data,i)=>{
  const bins=[[],[],[]];
  for(let p=0;p<1200*1200;p+=17){
    const r=data[3*p],g=data[3*p+1],b=data[3*p+2];
    if(g<25||r<g+20||g<b+4||r>180)continue;
    bins[0].push(r);bins[1].push(g);bins[2].push(b);
  }
  return bins.map(b=>b.sort((a,b)=>a-b)[b.length>>1]);
});
console.log({instep,colors});
fs.writeFileSync('tools/iron-fit.json',JSON.stringify({plan,instep,colors})+'\n');
