// A common chart for one upright, toe-up outsole on a studio background.
// Coordinates in a chart refer to the whole photo, in 1200px units.
import {trace} from './outline.js';

export function outsoleMap(pixels,size){
  if(!Number.isInteger(size)||size>2400||size<128||pixels.length!==4*size*size)
    throw Error('Invalid outsole photograph');
  const rows=trace({pixels,size},'sole');
  const scale=size/1200,pad=Math.ceil(6*scale);
  // Studio shadows beside a dark arch can pass the silhouette threshold.
  // Walk only through edge-connected neutral gray, and require a sharp
  // drop into darker rubber. Never key out a pale stitch inside the sole.
  function rubberEdge(y,x,step,span){
    const start=4*(y*size+x);
    const limit=Math.min(Math.ceil(22*scale),Math.floor(span*.16));
    for(let d=0;d<limit;d++){
      const i=start+4*d*step;
      const lo=Math.min(pixels[i],pixels[i+1],pixels[i+2]);
      if(lo<125){
        return pixels[start+1]-pixels[i+1]>34?x+d*step:x;
      }
      if(Math.max(pixels[i],pixels[i+1],pixels[i+2])-lo>24)return x;
    }
    return x;
  }
  for(const row of rows){
    const [y,l,r]=row;
    row[1]=rubberEdge(y,l,1,r-l);
    row[2]=rubberEdge(y,r,-1,r-l);
  }
  const left=Math.max(0,Math.min(...rows.map(r=>r[1]))-pad);
  const right=Math.min(size-1,Math.max(...rows.map(r=>r[2]))+pad);
  const width=right+1-left,height=rows.length,top=rows[0][0];
  const data=new Uint8ClampedArray(4*width*height);
  // Extend edge colors *before* minification. An interior white stitch
  // must stay white, while even a wide filter cannot pick up the backdrop.
  for(const [y,l,r] of rows){
    const trim=Math.min(Math.ceil(scale*2),(r-l)>>1);
    for(let x=0,j=4*width*(y-top);x<width;x++,j+=4){
      const k=4*(size*y+Math.min(r-trim,Math.max(l+trim,left+x)));
      data[j]=pixels[k];data[j+1]=pixels[k+1];data[j+2]=pixels[k+2];data[j+3]=255;
    }
  }
  return {rows,data,width,height,left,top,scale};
}

// Small prefiltered levels for the software path. The GPU builds its own
// chain. A face chooses the finest level matching its footprint on screen.
export function soleLevel(map,footprint){
  let level=map;
  while(footprint>1.65&&level.width>=8&&level.height>=8){
    if(!level.half){
      const {data:a,width:w,height:h}=level,width=w>>1,height=h>>1;
      const data=new Uint8ClampedArray(width*height*4);
      for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const j=8*(w*y+x),m=4*(width*y+x);
        for(let c=0;c<3;c++)data[m+c]=(a[j+c]+a[j+c+4]+a[j+c+4*w]+a[j+c+4*w+4]+2)>>2;
        data[m+3]=255;
      }
      level.half={width,height,data,scale:level.scale/2,left:level.left/2,top:level.top/2};
    }
    footprint*=.5;level=level.half;
  }
  return level;
}

export async function readChart(url,signal){
  const r=await fetch(url,{mode:'cors',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal});
  if(!r.ok)throw Error('Photograph unavailable');
  const src=URL.createObjectURL(await r.blob()),img=new Image(),c=document.createElement('canvas');
  try{
    img.src=src;await img.decode();signal.throwIfAborted();
    const size=img.naturalWidth;
    if(size!==img.naturalHeight||size<600||size>2400)throw Error('Unexpected image size');
    c.width=c.height=size;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(img,0,0);
    return {pixels:ctx.getImageData(0,0,size,size).data,size};
  }finally{URL.revokeObjectURL(src);img.removeAttribute('src');c.width=0;}
}

export async function loadOutsole(url,signal,large=false){
  const {pixels,size}=await readChart(large?url.replace('1200x1200','2400x2400'):url,signal);
  return outsoleMap(pixels,size);
}
