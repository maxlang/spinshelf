import {vanityShot} from './vanity.js';
import {object,swatch,shades,surfaces,clamp} from './board-model.js';
const photos=new Map(),masks=new Map();
const rad=Math.PI/180;
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function random(seed=101){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
}
// Reproducible, bristled strokes. Model the drag direction, material falloff,
// thin ridges that catch a key light, and flecks of shimmer in pressed powders.
function pigment(key){
  const tone=shades(key),rgb=[1,3,5].map(i=>parseInt(tone.slice(i,i+2),16));
  const rng=random(parseInt(tone.slice(1),16)),w=640,h=240;
  const c=canvas(w,h),g=c.getContext('2d'),a=g.createImageData(w,h);
  const powder=/^~(eye|glow)/.test(key),liquid=/^~(rare|tint|cloud)/.test(key);
  const n=155,track=Array.from({length:n},(_,i)=>rng()*.04+.12*Math.sin(.28*i)+rng()**5*.2+.22*Math.sin(.059*i));
  const ends=track.map((v,i)=>.89+v*.17+.07*rng()-.12*(i/n-.53)**2);
  for(let x=0;x<w;x++){
    const u=x/w,center=h*(.488+.071*Math.sin(u*5+.28)-.028*Math.sin(u*11));
    const width=h*(.386-.11*u+.028*Math.cos(u*10));
    for(let y=0;y<h;y++){
      const v=(y-center)/width,q=v/2+.5;
      if(q<.005||q>.98)continue;
      const j=Math.floor(q*n),r=track[j],edge=ends[j]-u,top=u-.019-.116*v*v-.016*Math.cos(10*v)+r*.06;
      const d=Math.min(edge,top*2,(1-Math.abs(v))*.19);
      const opacity=clamp(d*(powder?12:42)+rng()*(powder?.58:.25),0,1)*clamp(1.56-u*.88+2*r-.18*rng(),0,1);
      const noise=(rng()-.5)*(powder?56:13);
      const light=(.82+r*.16-.07*v+.065*Math.sin(j*1.12+u*2.9)+.024*Math.cos(j*2.67+u*6));
      const gloss=(liquid?84:35)*Math.exp(-((v+.62+r*.066)**2)*115)*(.54+rng()*.6)+
        25*Math.max(0,Math.sin(156*q+u*3.4))*rng()**3+(powder&&rng()>.95?91:0);
      const i=(x+y*w)*4;
      for(let k=0;k<3;k++)a.data[i+k]=rgb[k]*light+noise+gloss;
      a.data[i+3]=255*opacity*(liquid?.91:.98);
    }
  }
  g.putImageData(a,0,0);return c;
}
export function fetchArt(k){
  if(photos.has(k))return photos.get(k).ready;
  const entry={};
  if(swatch(k)){
    entry.pic=pigment(k);entry.ready=Promise.resolve(entry.pic);
  }else{
    const pic=new Image();pic.decoding='async';pic.src=object(k).src;
    entry.ready=pic.decode().then(()=>entry.pic=pic).catch(e=>{photos.delete(k);throw e});
  }
  photos.set(k,entry);return entry.ready;
}
export const prepare=b=>Promise.all(b.items.map(([k])=>fetchArt(k)));
function mask(k){
  if(masks.has(k))return masks.get(k);
  const g=canvas(96,96).getContext('2d',{willReadFrequently:true});
  g.drawImage(photos.get(k).pic,0,0,96,96);
  const m=g.getImageData(0,0,96,96).data;
  masks.set(k,m);return m;
}
const posed=new Set();
const token=r=>r.length===7?r[0]+'@'+r.slice(5).join(','):r[0];
export function box(row){
  const [k,x,y,s,r]=row,id=token(row);
  if(row.length===7&&!photos.has(id)){
    const pic=vanityShot(object(k),row.slice(5),640);
    photos.set(id,{pic,ready:Promise.resolve(pic)});
    posed.add(id);
    if(posed.size>64){
      const first=posed.values().next().value;
      photos.delete(first);masks.delete(first);posed.delete(first);
    }
  }
  const pic=photos.get(id)?.pic;
  const ratio=pic?s/Math.max(pic.width,pic.height):1;
  return {pic,w:pic?pic.width*ratio:s,h:pic?pic.height*ratio:s,x,y,r:r*rad};
}
export function hit(b,x,y,active){
  let near=-1;
  for(let i=b.items.length-1;i>=0;i--){
    const row=b.items[i],a=box(row),dx=x-a.x,dy=y-a.y;
    if(!a.pic)continue;
    const u=(dx*Math.cos(a.r)+dy*Math.sin(a.r))/a.w+.5,v=(dy*Math.cos(a.r)-dx*Math.sin(a.r))/a.h+.5;
    if(u>=0&&u<1&&v>=0&&v<1&&mask(token(row))[(Math.floor(v*96)*96+Math.floor(u*96))*4+3]>35)return i;
    if(u>-.05&&u<1.05&&v>-.03&&v<1.03&&(near<0||active===i))near=i;
  }
  return near;
}
let paper;
function surface(g,b){
  if(!paper){
    paper=canvas(240,240);
    const t=paper.getContext('2d'),a=t.createImageData(240,240),r=random();
    for(let i=0;i<a.data.length;i+=4){
      a.data[i]=a.data[i+1]=a.data[i+2]=r()<.57?255:0;a.data[i+3]=Math.floor(11*r());
    }
    t.putImageData(a,0,0);
  }
  g.fillStyle=surfaces[b.tone][1];g.fillRect(0,0,1000,b.h);
  const grad=g.createLinearGradient(0,0,1000,b.h*.78);
  grad.addColorStop(0,'#ffffff28');grad.addColorStop(.5,'#ffffff06');grad.addColorStop(1,'#280c000e');
  g.fillStyle=grad;g.fillRect(0,0,1000,b.h);
  g.fillStyle=g.createPattern(paper,'repeat');g.fillRect(0,0,1000,b.h);
}
// The stationary parts of a board don't need a new shadow pass for every
// pointer event. Split once on pickup so swatches still slide under objects.
const layers=new WeakMap();
export function paint(c,b,{width=720,active=-1,lift=false,clear=false,frame=true}={}){
  const g=c.getContext('2d'),scale=width/1000;
  if(c.width!==width||c.height!==Math.round(b.h*scale)){
    c.width=width;c.height=Math.round(b.h*scale);
  }
  g.setTransform(scale,0,0,scale,0,0);g.imageSmoothingQuality=lift?'low':'high';
  let layer=null;
  if(lift&&active>=0){
    layer=layers.get(c);
    if(!layer||layer.active!==active||layer.width!==width||layer.board!==b){
      const under=canvas(width,c.height),over=active<b.items.length-1?canvas(width,c.height):null;
      paint(under,{...b,items:b.items.slice(0,active)},{width});
      if(over)paint(over,{...b,items:b.items.slice(active+1)},{width,clear:true});
      layer={active,width,under,over,board:b};layers.set(c,layer);
    }
    g.save();g.resetTransform();g.drawImage(layer.under,0,0);g.restore();
  }else{
    layers.delete(c);
    if(clear)g.clearRect(0,0,1000,b.h);
    else surface(g,b);
  }
  for(const [i,row] of b.items.entries()){
    if(layer&&i!==active)continue;
    const {pic,w,h,x,y,r}=box(row);
    if(!pic)continue;
    const lifted=active===i&&lift,stroke=swatch(row[0]);
    g.save();g.translate(x,y);g.rotate(r);
    if(lifted)g.scale(1.025,1.025);
    const draw=()=>g.drawImage(pic,-w/2,-h/2,w,h);
    if(!stroke){
      const dist=scale*clamp(row[3]/475,.21,1.4)*(lifted?1.9:1);
      g.shadowColor='#30180b4e';g.shadowBlur=dist*27;g.shadowOffsetX=dist*13;g.shadowOffsetY=dist*25;
      draw();
      g.shadowColor=lifted?'#26131028':'#2f140b60';
      g.shadowBlur=dist*8;g.shadowOffsetX=dist*2;g.shadowOffsetY=dist*6;
    }
    draw();
    g.restore();
  }
  if(layer?.over){g.save();g.resetTransform();g.drawImage(layer.over,0,0);g.restore()}
  if(frame&&active>=0&&b.items[active]){
    const {w,h,x,y,r}=box(b.items[active]);
    g.save();g.translate(x,y);g.rotate(r);
    g.beginPath();g.roundRect(-w/2-10,-h/2-10,w+20,h+20,28);
    g.lineWidth=8;g.strokeStyle='#34252038';g.stroke();g.lineWidth=5;g.strokeStyle='white';g.stroke();g.restore();
  }
}
export async function thumbnail(c,b){
  c.style.aspectRatio='1000/'+b.h;c.style.background=surfaces[b.tone][1];
  await prepare(b);
  if(c.isConnected)paint(c,b,{width:Math.ceil(clamp(c.clientWidth*2,380,870))});
}

// Score candidate placements with the visible alpha of the rotated products.
// A small raster keeps the search cheap and allows interlocking silhouettes.
export function findGap(b,proposed){
  if(!b.items.length)return proposed;
  const fw=64,fh=Math.ceil(fw*b.h/1000),step=1000/fw;
  const field=new Uint8Array(fw*fh);
  for(const row of b.items){
    const {pic,w,h,x,y,r}=box(row);if(!pic)continue;
    const m=mask(token(row)),c=Math.cos(r),s=Math.sin(r);
    for(let j=0;j<fh;j++)for(let i=0;i<fw;i++){
      const dx=(i+.5)*step-x,dy=(j+.5)*step-y,u=(dx*c+dy*s)/w+.5,v=(dy*c-dx*s)/h+.5;
      if(u>=0&&v>=0&&u<1&&v<1&&m[(Math.floor(v*96)*96+Math.floor(u*96))*4+3]>48){
        for(let a=-2;a<=2;a++)for(let d=-2;d<=2;d++){
          if(i+a<0||i+a>=fw||j+d<0||j+d>=fh)continue;
          const k=(j+d)*fw+i+a;
          field[k]=Math.max(field[k],(a||d?Math.abs(a)+Math.abs(d)>2?1:4:swatch(row[0])?18:100));
        }
      }
    }
  }
  const [key,,,size,rotation]=proposed,m=mask(key);
  let best=Infinity,result=proposed;
  for(const scale of [1,.86,.70]){
    for(const a of [rotation,-rotation,-36,36,72]){
      const {w,h,r}=box([key,0,0,size*scale,a]),c=Math.cos(r),s=Math.sin(r);
      const indices=[];let l=1,t=1,rr=1,bb=1;
      for(let v=2;v<96;v+=5)for(let u=2;u<96;u+=5){
        if(m[(v*96+u)*4+3]<48)continue;
        const x=(u/96-.5)*w/step,y=(v/96-.5)*h/step,dx=Math.round(x*c-y*s),dy=Math.round(x*s+y*c);
        l=Math.max(l,2-dx);t=Math.max(t,2-dy);rr=Math.max(rr,2+dx);bb=Math.max(bb,2+dy);
        indices.push(dy*fw+dx);
      }
      if(!indices.length)continue;
      for(let j=t;j<fh-bb;j+=2)for(let i=l;i<fw-rr;i+=2){
        let loss=0;
        for(let v=0;v<indices.length;v++)loss+=field[j*fw+i+indices[v]];
        loss=loss/indices.length+(1-scale)*6+Math.abs(a-rotation)*.004+.016*Math.hypot(i-fw/2,j-fh/2);
        if(loss<best){best=loss;result=[key,Math.round((i+.5)*step),Math.round((j+.5)*step),Math.round(size*scale),a]}
      }
    }
    if(best<1)break;
  }
  return result;
}
