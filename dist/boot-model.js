// The three generated contact sheets are the only bundled image inputs.
// Each camera view is segmented in the browser before fitting the surface.
import {analyze} from './photo.js';
import {carve,atlas} from './hull.js';
import {renderIron} from './iron.js?v=21';
import {project} from './fusion.js?v=21';
export function cameraCrop(tile){
  const edges=[0,336,676,1024],k=Math.floor(tile/4);
  return [tile%4*384,edges[k],384,edges[k+1]-edges[k]];
}
export function bootPhoto(data,w,h){
  return analyze(data,w,h,25);
}
export async function decodeSheet(name){
  const img=new Image();
  img.src=new URL('assets/boot-'+name+'.webp',import.meta.url);
  await img.decode();
  const c=document.createElement('canvas');c.width=384;c.height=355;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  const photos=[];
  for(let i=0;i<12;i++){
    const [x,y,w,h]=cameraCrop(i);
    ctx.drawImage(img,x,y,w,h,0,0,w,h);
    const p=bootPhoto(ctx.getImageData(0,0,w,h).data,w,h);
    photos.push(p);
  }
  c.width=0;
  img.removeAttribute('src');
  return photos;
}
export function preview(p){
  const canvas=document.createElement('canvas');canvas.width=p.W;canvas.height=p.H;
  const ctx=canvas.getContext('2d');
  ctx.putImageData(new ImageData(p.crop,p.W,p.H),0,0);
  return canvas;
}
const saturate=x=>Math.max(0,Math.min(1,x));
function smooth(x){x=saturate(x);return x*x*(3-2*x);}
// Three projections give us the color of the sole edge, but no tread.
function soleColor({crop,W,H,edge}){
  const samples=[[],[],[]];
  for(let x=Math.floor(W*.16);x<W*.86;x+=2){
    let y=H-1;
    while(y>H*.8&&crop[4*(y*W+x)+3]<180)y--;
    if(y<=H*.8)continue;
    const at=4*((y-Math.max(1,Math.round(H*.013)))*W+x);
    if(crop[at+3]>180)for(let c=0;c<3;c++)samples[c].push(crop[at+c]);
  }
  return samples.map((s,c)=>s.length?s.sort((a,b)=>a-b)[s.length>>1]:edge[c]);
}
export function buildBoot(side,front,heel=null){
  const src=[side,front,null,heel];
  const depth=Math.max(.30,Math.min(.46,front.ratio/side.ratio));
  // The side controls length. The toe view has the widest forefoot.
  // The rear view refines the shaft but should never narrow the toe.
  const mesh=carve([side,front,null,null],'boot',depth);
  const photo=atlas(src,384);
  // Bake object-space material coordinates on the mesh. The camera
  // never selects another image. Positive weights use the front and
  // negative weights use the heel. Zero is the side, on both quarters.
  const v=mesh.v;
  for(let j=0;j<v.length;j+=9){
    const t=v[j+1]+.5;
    const [l,r]=side.profile[Math.min(side.H-1,Math.floor(side.H*t))];
    const p=saturate((v[j+3]-l)/Math.max(.005,r-l));
    const rear=p>.5;
    const [a,b]=front.profile[Math.min(front.H-1,Math.floor(front.H*t))];
    const cross=(v[j+4]-(a+b)*.5)/Math.max(.05,b-a);
    const q=rear?.5-1.15*cross:v[j+4];
    const end=rear?1-p:p;
    const face=smooth((.244-end)/.192);
    const weight=face*(rear&& !heel?0:1);
    if(rear&&heel){
      const [l,r]=heel.profile[Math.min(heel.H-1,Math.floor(heel.H*t))];
      v[j+4]=l+(r-l)*saturate(q);
    }
    v[j+8]=rear?-weight:weight;
  }
  photo.sole=soleColor(side);
  return {photo,mesh,kind:'boot',fixedSurface:true};
}
export function drawBoot(ctx,item,yaw,pitch,viewWidth,dx=0,dy=0){
  const {width:w,height:h}=ctx.canvas;
  const image=ctx.lastFrame&&ctx.lastFrame.width===w&&ctx.lastFrame.height===h?ctx.lastFrame:ctx.createImageData(w,h);
  ctx.lastFrame=image;
  const size=viewWidth/item.mesh.rx;
  if(item.fitted)renderIron(item,w,h,yaw,pitch,size,image.data,'motion',dx,dy);
  else project(item,w,h,yaw,pitch,size,image.data);
  ctx.putImageData(image,0,0);
}
