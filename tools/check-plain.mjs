// Usage: node tools/check-plain.mjs /path/to/3345-N3.webp [--search]
// The image is used to evaluate the completed mesh. No mesh edits, image
// warps or per-part alignment are allowed during the camera search.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fits,blackQuarter} from '../dist/boot-fits.js';
import {decodeIron,renderIron} from '../dist/iron.js';
import {projectedBounds,frameBounds} from '../dist/inspection.js';
import {maskSurround} from '../dist/iron-snap.js';
const sharp=createRequire(import.meta.url)('sharp');
const data=readFileSync(new URL('../dist/assets/black.bin',import.meta.url));
const model=decodeIron(Uint8Array.from(data).buffer,false,'black');
const original=readFileSync(process.argv[2]);
const expected='6a55761eaa39759a65a41db015626f1d19d4ce53c08c32f4e9654e65435c00ff';
if(createHash('sha256').update(original).digest('hex')!==expected)throw Error('Review the holdout photo and mask');
const {width,height}=await sharp(original).metadata();
if(width!==1200||height!==1200)throw Error('Use the 1200-square original');
const [left,top,w,h]=blackQuarter.box;
const svg=Buffer.from(`<svg width="1200" height="1200" xmlns="http://www.w3.org/2000/svg"><path fill="white" d="${blackQuarter.clip}"/></svg>`);
const rgba=await sharp(original).ensureAlpha().composite([{input:svg,blend:'dest-in'}]).raw().toBuffer();
const photo=new Uint8ClampedArray(await sharp(rgba,{raw:{width,height,channels:4}}).extract({left,top,width:w,height:h}).raw().toBuffer());
maskSurround(photo,w,h);
function bounds(p,w,h){
  let x0=w,x1=0,y0=h,y1=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(p[(y*w+x)*4+3]>=128){
    x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
  }
  if(x1<=x0||y1<=y0)throw Error('Empty silhouette');
  return {x:(x0+x1)*.5,y:(y0+y1)*.5,span:Math.max(x1-x0+1,y1-y0+1)};
}
const ref=bounds(photo,w,h);
function check(yaw,pitch,n){
  const p=new Uint8ClampedArray(n*n*4);
  const {scale,x,y}=frameBounds(projectedBounds(model.mesh.v,yaw,pitch),n,n);
  renderIron(model,n,n,yaw,pitch,scale,p,'still',x,y);
  const test=bounds(p,n,n),s=ref.span/test.span;
  let union=0,both=0;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const u=Math.round(ref.x+(j-test.x)*s),v=Math.round(ref.y+(i-test.y)*s);
    const a=u>=0&&v>=0&&u<w&&v<h&&photo[4*(v*w+u)+3]>=128;
    const b=p[4*(i*n+j)+3]>=128;
    if(a||b)union++;
    if(a&&b)both++;
  }
  return {yaw,pitch,iou:both/union};
}
let pose=fits.black.poses.find(p=>p.crop===blackQuarter);
if(process.argv.includes('--search')){
  let best={iou:0};
  for(let i=0;i<=10;i++)for(let j=0;j<=6;j++){
    const attempt=check(Math.PI-(.46+i*.049),-.07+j*.033,240);
    if(attempt.iou>best.iou)best=attempt;
  }
  pose=best;
}
console.log(JSON.stringify(check(pose.yaw,pose.pitch,800)));
