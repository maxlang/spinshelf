// node tools/fit-audit.mjs /path/to/private/photos [--solve]
// Matched-view diagnostics only. The color in photo relief is an input and
// therefore never eligible to score as an independently reconstructed view.
import {sharp,loadModel,paired,wholeViews,sourcesIn,fits} from './patch-render.mjs';
import {aim} from '../dist/iron-views.js';
import {renderIron} from '../dist/iron.js';
import {partFits} from '../dist/fit-coefficients.js';
import {sewFit} from '../dist/fit-laces.js';
import {routes} from '../dist/fit-paths.js';
import {threadPitch} from './comparison/fit-pitch.mjs';
import {applyParts} from '../dist/fit-parts.js';
import {refit} from '../dist/refit.js';
import {views} from '../dist/fit-data.js';
import {alignment,framing,measure} from '../dist/fit-camera.js';

const solve=process.argv.includes('--solve');
const file=sourcesIn(process.argv[2]);
const alt=['base','calibrated','camera'];
function overlap(a,b){
  let count=0,total=0;
  for(let i=3;i<a.length;i+=4){
    const p=a[i]>127,q=b[i]>127;
    if(p||q)total++;
    if(p&&q)count++;
  }
  return count/total;
}
function assess(model,reg,camera,goal,w,out){
  const f=framing(model,camera),k=w/1024;
  model.lens=f.lens;
  renderIron(model,w,w,f.yaw,f.pitch,k*f.scale,out,'motion',k*f.x,k*f.y);
  return {...measure(model,reg,f),iou:overlap(out,goal)};
}
function search(model,reg,seed,goal){
  // Coordinate search at 1/4 scale, with both a silhouette objective
  // and pin error in the full 1024 frame. Same budget for both meshes.
  const w=256,out=new Uint8ClampedArray(w*w*4),small=new Uint8ClampedArray(w*w*4);
  for(let i=0;i<w*w;i++){
    let a=0;
    for(let y=0;y<4;y++)for(let x=0;x<4;x++)a+=goal[4*((4*(i>>8)+y)*1024+(i%256)*4+x)+3];
    small[4*i+3]=a/16;
  }
  const cost=camera=>{
    const {error,iou}=assess(model,reg,camera,small,w,out);
    const [yaw,pitch,focal,roll]=camera;
    return error+490*(1-iou)+4*(yaw-reg.base[0])**2+5*pitch**2+6*(focal-.15)**2+48*roll**2;
  };
  let best=seed,value=cost(seed);
  for(let s=1;s>=.0625;s/=2){
    for(let round=0;round<2;round++)for(let j=0;j<4;j++){
      const c=best.slice();
      for(const direction of [1,-1]){
        const next=c.slice();
        next[j]+=direction*s*[.032,.032,.04,.012][j];
        if(next[2]<.015||next[2]>.26||Math.abs(next[3])>.08)continue;
        const score=cost(next);
        if(score<value){best=next;value=score;}
      }
    }
  }
  return best.map(x=>Number(x.toFixed(5)));
}
// Scan the rear row in ten-pixel windows. This is an internal continuity
// test at a novel angle, independent of the seven hardware landmarks.
// Include brightness so that erasing the whole stitch cannot pass.
// Compare the arc independently of magnification and roll. Trace the
// brightest thread over 21 narrow windows between the two backstay edges.
// Remove the chord through the two endpoints, normalize by panel span.
function profile(out,w,x0,x1,y0,y1){
  const span=x1-x0;
  let rows=[];
  for(let j=0;j<=20;j++){
    const x=x0+j*span/20;
    let total=0,weighted=0;
    for(let u=Math.round(x-.034*span);u<=x+.034*span;u++)for(let y=y0;y<y1;y++){
      const p=4*(y*w+u);
      const weight=Math.max(0,(out[p]+out[p+1]+out[p+2])/3-149)**2;
      weighted+=weight*y;total+=weight;
    }
    if(total<25)throw Error('Missing white thread at station '+j);
    rows.push(weighted/total);
  }
  return rows.map((v,j)=>100*(v-rows[0]-(rows[20]-rows[0])*j/20)/span);
}
function heel(model,target){
  const w=582,h=412,scale=1340,yaw=-1.49,pitch=.04;
  const {x,y}=aim(['',yaw,pitch,236,729,-14],scale);
  const out=new Uint8ClampedArray(w*h*4);
  model.lens=null;
  renderIron(model,w,h,yaw,pitch,scale,out,'still',x,y);
  let prev,largest=0,dim=255;
  for(let left=170;left<440;left+=10){
    let best=-1,row;
    for(let j=86;j<170;j++)for(let i=left;i<left+10;i++){
      const p=4*(j*w+i),value=(out[p]+out[p+1]+out[p+2])/3;
      if(value>best){row=j;best=value;}
    }
    dim=Math.min(dim,best);
    if(prev!==undefined)largest=Math.max(largest,Math.abs(row-prev));
    prev=row;
  }
  const arc=profile(out,w,142,452,90,169);
  const rms=Math.sqrt(arc.reduce((s,y,j)=>s+(y-target[j])**2,0)/arc.length);
  return {windows:27,largestJump:largest,minimumPeak:Math.round(dim),arcRmsPct:+rms.toFixed(2)};
}
for(const id of ['black','briar']){
  const old=await loadModel(fits[id],file),next=refit(await loadModel(fits[id],file));
  const final=partFits[id].at(-1);
  const parts=applyParts({...next,mesh:{...next.mesh,v:next.mesh.v.slice()}},next.mesh.v,final);
  const sewn=process.argv.includes('--sewn');
  let prior;
  if(sewn){
    prior={...parts,mesh:{...parts.mesh,v:parts.mesh.v.slice()}};
    sewFit(parts,next.light,routes[id].at(-1));
    for(const yaw of [-Math.PI/2,-1.08]){
      const before=threadPitch(prior,yaw),after=threadPitch(parts,yaw);
      console.log(JSON.stringify({id,yaw:+yaw.toFixed(3),before,after}));
      if(!(after.stitches>=9&&after.pitchCV<before.pitchCV&&after.pitchCV<.26))
        throw Error('Unexpected heel spacing');
    }
  }
  if(id==='black'){
    const photo=await sharp(file(fits.black.references[1].source)).ensureAlpha().raw().toBuffer();
    const target=profile(photo,2000,610,793,560,622);
    console.log(JSON.stringify({id,heel:{base:heel(old,target),refit:heel(next,target),parts:heel(prior||parts,target),...(sewn?{sewn:heel(parts,target)}:{})}}));
  }
  for(const view of views){
    old.lens=null;
    const reg=alignment(old,view),target=wholeViews(fits[id]).find(v=>v.key===view);
    const {photo}=await paired(old,target,file);
    {
      const camera=final.cameras[views.indexOf(view)];
      const {error,iou,forward}=assess(parts,reg,camera,photo,1024,new Uint8ClampedArray(1024**2*4));
      console.log(JSON.stringify({id,view,name:sewn?'sewn':'parts',camera,error:+error.toFixed(2),iou:+iou.toFixed(4),forward}));
    }
    if(sewn)continue;
    for(const name of alt){
      const model=name==='camera'?next:old;
      const camera=solve&&name!=='base'?search(model,reg,reg[name],photo):reg[name];
      const {error,iou,forward}=assess(model,reg,camera,photo,1024,new Uint8ClampedArray(1024**2*4));
      console.log(JSON.stringify({id,view,name,camera,error:+error.toFixed(2),iou:+iou.toFixed(4),forward}));
    }
  }
}
