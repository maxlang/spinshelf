import {backstay,patchThread,counterThread,counterStrip} from './fit-thread.js';
import {inset,fitQuarter,onPanel,panelTag} from './black-quarter.js';
import {grainAt,seamLevel,quarterThread} from './upper-grain.js';
import {LINING,liningPatch,liningColors} from './iron-lining.js';
import {contour} from './silhouette.js';
// Shared fitted boot decoder. No photo bytes in the mesh.
// t>0 samples leather, t<0 samples the calibrated bottom of the boot.
import {loadOutsole,soleLevel} from './outsole.js?v=22';
import {studioLight,removeMatte} from './studio-light.js';
import {FACING,NAP,CORD} from './iron-trim.js?v=17';
import {makeFinish,trimPixel,capThread,shadow,grainFromPhoto,movingFinish} from './iron-finish.js?v=17';
import {fits,hasFit} from './boot-fits.js?v=24';
import {projectRound} from './round-charts.js?v=22';
import {heelAt,taper,registerCounter} from './iron-heel.js?v=17';
const W=640,HEELS=W/2;
// Keep the full resolution of the upper without keeping its white margins.
const seam={x:228,y:602,w:552,h:310};
const side={x:168,y:392,w:912,h:608};
const frontCrop={x:304,y:340,w:368,h:556};
const crop={x:380,y:84,w:330,h:660};
export function decodeIron(buffer,baseline=false,id='iron',roundChart=projectRound){
  if(!hasFit(id))throw Error('Unknown fitted boot');
  const spec=fits[id],plain=!!spec.frame;
  const d=new DataView(buffer),n=d.getUint32(0,true),len=d.getUint32(4,true);
  if(8+14*n+2*len!==buffer.byteLength||n>65535)throw Error('Unexpected fit data');
  let trimmed=false,hasQuarter=false;
  let nap=null;
  const v=new Float32Array(n*12),rear=new Float32Array(n*3),frontUV=new Float32Array(n*3);
  for(let j=0;j<n;j++){
    const a=j*12,b=8+14*j;
    const x=d.getInt16(b,true)*.25,y=d.getInt16(b+2,true)*.25,z=d.getInt16(b+4,true)*.25;
    v[a]=(642-x)/550;v[a+1]=(y-703)/550;v[a+2]=z/550;
    for(let k=0;k<3;k++){
      v[a+3+k]=d.getInt8(b+6+k)/127*(k===0?-1:1);
      v[a+6+k]=d.getUint8(b+9+k);
    }
    if(d.getInt8(b+12)===-128&&d.getUint8(b+13)===NAP){
      if(!plain)throw Error('Unexpected material in cap-toe fit');
      nap??=new Uint8Array(n);
      nap[j]=1;continue;
    }
    const innerRow=d.getUint8(b+13)-LINING+3;
    if(d.getInt8(b+12)===-128&&innerRow>=3&&innerRow<=7){
      // Rear interior and exterior are separate surfaces. The interior
      // samples a dedicated region of the existing front texture.
      frontUV[3*j]=d.getUint8(b+11)/255;
      frontUV[3*j+1]=liningPatch.u+d.getUint8(b+9);
      frontUV[3*j+2]=liningPatch.v+d.getUint8(b+10);
      v.set(liningColors[innerRow],a+6);
      continue;
    }
    if(d.getInt8(b+12)===-128){
      trimmed=true;
      v[a+9]=d.getUint8(b+13);
      v[a+10]=d.getUint16(b+9,true)/32;
      v[a+11]=d.getUint8(b+11)/255;
      v[a+6]=v[a+9]===FACING?131:47;
      v[a+7]=v[a+9]===FACING?66:36;
      v[a+8]=v[a+9]===FACING?48:33;
      if(v[a+9]===FACING&&spec.frame?.tint)
        for(let k=0;k<3;k++)v[a+6+k]+=spec.frame.tint[k];
      continue;
    }
    const t=v[a+9]=d.getInt8(b+12)/127;
    if(plain){
      const aux=d.getUint8(b+13);
      const panel=id==='black'&&aux===panelTag&&onPanel(x,y,z);
      roundChart(spec.frame,v,a,x,y,z,panel?0:aux/255,rear,frontUV);
      if(panel&&roundChart===projectRound){fitQuarter(rear,3*j,x,y,z);hasQuarter=true;}
      continue;
    }
    if(t<0){
      v[a+10]=(588+z/.906)*W/1200;
      v[a+11]=(1079-(x-206)*962/872)*W/1200;
    }else{
      // Unroll the cap across the crown. A straight projection here
      // samples the background along the top of the photographed boot.
      const front=taper(753,800,x);
      const across=Math.min(1,Math.abs(z-15)/139);
      const bend=front*(1-taper(805,858,y))*(1-taper(.58,1,across));
      // The cap seam arches toward the nose in plan view. Bend its
      // existing stitches with that arc without adding a geometric ridge.
      const arch=baseline?0:20*taper(760,860,x)*(1-taper(878,964,x))*(1-across*across);
      v[a+10]=Math.min(x-side.x,side.w-2)-bend*(2+11*taper(913,1046,x))-arch;
      v[a+11]=y-side.y+bend*(32-.13*(z-15));
    }
    // Hardware and laces are physical pieces here. Fade the photographed
    // hooks out of the quarter so there is just one set at oblique angles.
    if(t>0&&x>449&&x<605&&y<655){
      const gap=Math.min(Math.hypot(x-500,y-500),Math.hypot(x-523,y-560),Math.hypot(x-545,y-604));
      v[a+9]*=taper(19,36,gap);
    }
    // The modeled return replaces the same short black mark in the side
    // photo. Preserve the three lower rows where the two panels meet.
    if(trimmed&&t>0&&x>711&&x<810&&y>665&&y<796)
      v[a+9]*=1-taper(711,735,x)*(1-taper(771,810,x))*taper(665,727,y)*(1-taper(770,786,y));
    // A fixed, feathered projection on the heel. The image stays pinned
    // to the surface regardless of camera direction.
    const mix=d.getUint8(b+13)/255;
    if(x<420){
      const h=heelAt(y);
      const join=!baseline&&mix>0&&registerCounter(x,y,z,mix);
      if(join){
        v[a+10]+=join.u;v[a+11]+=join.v;
      }
      rear[j*3]=join?join.weight:mix;
      const offset=z-h.center,edge=taper(44,94,Math.abs(offset));
      rear[j*3+1]=(h.col-offset*(1-.105*edge)-crop.x)*HEELS/crop.w;
      rear[j*3+2]=(h.row+(join?join.row:0)-crop.y)*W/crop.h;
    }else if(x>448&&x<=812){
      // Transfer only the bare leather of the open tongue. Stop above
      // the loose cords, which have a different route in this photo.
      const t=taper(423,736,y),u=Math.max(-1,Math.min(1,(z+16)/62));
      frontUV[j*3]=mix;
      frontUV[j*3+1]=381+t*23-u*(50-15*t)-frontCrop.x;
      frontUV[j*3+2]=368+102*t+7*u-frontCrop.y;
    }else if(x>812){
      // Keep the front reflection continuous across the tip. The four
      // rows of cap stitching stay in the side unwrap. Only sample the
      // smooth leather below the seam in the untied front view.
      const u=Math.min(637,Math.max(423,516+.38*(x-910)-.74*(z-18)));
      const start=737+.0037*(u-565)**2,end=872-.00165*(u-515)**2;
      const f=Math.min(1,Math.max(0,.6*(x-896)/151+.4*(y-781)/90));
      frontUV[j*3]=taper(891,946,x)*(1-taper(63,138,Math.abs(z-20)))*taper(.06,.50,t)*(1-taper(855,884,y));
      frontUV[j*3+1]=u-frontCrop.x;
      frontUV[j*3+2]=start+(end-start)*f-frontCrop.y;
    }
  }
  const finish=trimmed?makeFinish(v,plain,nap):null;
  if(finish)finish.tint=spec.frame?.tint;
  return {kind:'boot',fitted:true,spec,plain,hasQuarter,finish,mesh:{rx:872/550,v,i:new Uint16Array(buffer,8+14*n,len)},rear,frontUV,textures:[null,null,null,null]};
}
async function material(urlIn,slot,signal,plain=false,quarter=false){
  if(slot===1)return loadOutsole(urlIn,signal);
  const res=await fetch(urlIn,{mode:'cors',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal});
  if(!res.ok)throw Error('Material unavailable');
  const img=new Image(),url=URL.createObjectURL(await res.blob());
  const c=document.createElement('canvas');
  try{
    img.src=url;await img.decode();
    if(signal.aborted||img.naturalWidth!==img.naturalHeight)return null;
    c.width=[side.w,W,HEELS,frontCrop.w,256,seam.w*2][slot];c.height=[side.h,W,W,frontCrop.h,256,seam.h*2][slot];
    if(quarter&&slot===2)c.height+=inset.h;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    if(slot===0||slot===3){
      const area=slot===0?side:plain?{x:483,y:410,w:368,h:556}:frontCrop;
      const a=img.naturalWidth/1200;
      ctx.drawImage(img,area.x*a,area.y*a,area.w*a,area.h*a,0,0,c.width,c.height);
      if(slot===3&&!plain){
        const {x,y,w,h,u,v}=liningPatch;
        ctx.drawImage(img,x*a,y*a,w*a,h*a,u,v,w,h);
      }
    }else if(slot===5){
      if(img.naturalWidth<2400)return null;
      const a=img.naturalWidth/1200;
      ctx.drawImage(img,seam.x*a,seam.y*a,seam.w*a,seam.h*a,0,0,c.width,c.height);
    }else if(slot===4){
      const a=img.naturalWidth/1200;
      ctx.drawImage(img,(plain?876:818)*a,(plain?211:886)*a,256*a,256*a,0,0,256,256);
    }else if(slot===2){
      const a=img.naturalWidth/(plain?1200:760);
      const area=plain?{x:550,y:360,w:330,h:660}:crop;
      ctx.drawImage(img,area.x*a,area.y*a,area.w*a,area.h*a,0,0,HEELS,W);
      if(quarter)ctx.drawImage(img,inset.x*a,inset.y*a,inset.w*a,inset.h*a,0,W,inset.w,inset.h);
    }else ctx.drawImage(img,0,0,W,W);
    const data=ctx.getImageData(0,0,c.width,c.height).data;
    return slot===4?data:removeMatte(data,c.width);
  }finally{URL.revokeObjectURL(url);c.width=0;img.removeAttribute('src');}
}
export async function loadIron(baseline=false,previous=false){
  return loadFitted('iron',baseline,previous);
}
export async function loadFitted(id,baseline=false,previous=false){
  if(!hasFit(id)||(id!=='iron'&&(baseline||previous)))throw Error('Unknown model version');
  const res=await fetch(new URL(baseline?'assets/iron-v10.bin':previous?'assets/iron-v11.bin':'assets/'+id+'.bin?v=24',import.meta.url));
  if(!res.ok)throw Error('Mesh unavailable');
  const model=decodeIron(await res.arrayBuffer(),baseline,id);
  if(model.finish){
    try{
      const r=await fetch(new URL('assets/'+id+'-light.bin?v=24',import.meta.url));
      const map=r.ok&&new Uint8Array(await r.arrayBuffer());
      if(map.length===model.mesh.v.length/12)model.light=map;
    }catch{} // The procedural contact pass still works offline.
  }
  return model;
}
export async function finishIron(model,update,signal,heelFirst=false,slots=null,soleFirst=false){
  const {gallery,front,rear,grain}=model.spec??fits.iron;
  const views=[[0,gallery[0]],[3,front],[2,rear],[1,gallery[4]]];
  if(model.finish)views.push([4,grain]);
  // The active rear seam needs the heel exposure before the profile.
  if(heelFirst)views.unshift(...views.splice(2,1));
  else if(model.hasQuarter)[views[1],views[2]]=[views[2],views[1]];
  if(soleFirst)views.unshift(...views.splice(3,1));
  for(const [slot,urlIn] of views){
    if(signal.aborted)return;
    if(slot===4&&(!model.textures[0]||model.finish.photoGrain))continue;
    if((slots&&!slots.includes(slot))||model.textures[slot]||(slot===3&&!model.textures[0]))continue;
    try{
      if(slot===1&&soleFirst&&await soleDetail(model,signal)){update();continue;}
      if(signal.aborted)return;
      const rgba=await material(urlIn,slot,signal,model.plain,model.hasQuarter);
      if(signal.aborted)return;
      if(slot===4){
        if(rgba){model.finish.grain=grainFromPhoto(rgba);model.finish.photoGrain=true;}
      }else model.textures[slot]=rgba;
    }catch{}
    if(!signal.aborted)update();
  }
}
// One additional crop only for magnified inspection. Keep its two native
// samples per profile pixel, without retaining the full 2400px decode.
export async function seamDetail(model,signal){
  const finish=model.finish;
  if(!finish||!model.textures[0]||finish.seams||signal.aborted)return false;
  try{
    const rgba=await material((model.spec??fits.iron).gallery[0].replace('1200x1200','2400x2400'),5,signal);
    if(!rgba||signal.aborted||model.finish!==finish)return false;
    finish.seams=rgba;
    return true;
  }catch{return false;}
}
// Upgrade only when the underside is being inspected. Keep the original
// chart on any decode, orientation, network or cancellation failure.
export async function soleDetail(model,signal){
  const old=model.textures[1];
  if(signal.aborted||old?.scale>=2)return false;
  try{
    const map=await loadOutsole((model.spec??fits.iron).gallery[4],signal,true);
    if(signal.aborted||map.scale<2||old!==model.textures[1])return false;
    model.textures[1]=map;
    return true;
  }catch{return false;}
}
export function releaseIron(model){
  model.textures.fill(null);
  model.mesh.edges=null;
  model.depth=model.screen=model.samples=model.edgeRows=model.limits=null;
  model.groups=model.order=null;
  if(model.finish){
    model.finish.grain=model.finish.fallback;
    model.finish.seams=null;model.finish.photoGrain=false;
  }
}
// The interaction pass uses one sample per pixel. A resting boot gets a
// 2-by-2 grid of coverage, depth and shaded color samples, including on
// interior edges. Process strips so a phone never needs a 4x framebuffer.
const stripPixels=160*1024;
export function* refineIron(model,width,height,angle,tilt,size,out,dx=0,dy=0){
  const w=width*2,h=height*2;
  // When the boot fills the screen more samples need the full shader.
  // Yield sooner at close range without dropping any of the four samples.
  const budget=model.finish&&size>width*1.4?stripPixels/2:stripPixels;
  const rows=Math.min(height,Math.max(1,Math.floor(budget/(w*2))));
  const count=rows*w*2;
  prepare(model,w,h,angle,tilt,size*2,count,dx*2,dy*2);
  if(!model.samples||model.samples.length<count*4)model.samples=new Uint8ClampedArray(count*4);
  const src=model.samples,groups=groupFaces(model,w,h,2*rows);
  for(let row=0;row<height;row+=rows){
    const end=Math.min(row+rows,height);
    shade(model,w,2*row,2*end,src,true,groups,16*(row/rows));
    // Empty samples are transparent black. Sum premultiplied colors,
    // then divide by coverage to return straight-alpha ImageData.
    for(let y=row;y<end;y++){
      let p=4*y*width,a=(y-row)*w*8;
      for(let x=0;x<width;x++,p+=4,a+=8){
        const b=a+w*4;
        const alpha=src[a+3]+src[a+7]+src[b+3]+src[b+7];
        const scale=alpha===1020?.25:alpha?255/alpha:0;
        out[p]=(src[a]+src[a+4]+src[b]+src[b+4])*scale;
        out[p+1]=(src[a+1]+src[a+5]+src[b+1]+src[b+5])*scale;
        out[p+2]=(src[a+2]+src[a+6]+src[b+2]+src[b+6])*scale;
        out[p+3]=alpha*.25;
      }
    }
    if(end<height)yield;
  }
}
export function renderIron(model,w,h,angle,tilt,size,out,quality='still',dx=0,dy=0){
  if(quality==='still'){
    for(const _ of refineIron(model,w,h,angle,tilt,size,out,dx,dy)){}
    return;
  }
  prepare(model,w,h,angle,tilt,size,w*h,dx,dy);
  shade(model,w,0,h,out,quality!=='motion',quality==='motion'?null:groupFaces(model,w,h,h),0);
  if(quality==='motion'){
    softenEdges(model,out,w,h);
    if(model.finish||model.outsole)contour(model,out,w,h);
  }
}
// Resolve partial coverage at the silhouette with a symmetric 3x3
// footprint. Only opaque neighbors contribute RGB. A single-pixel lace
// keeps its actual color on both a pale and a dark background.
export function softenEdges(model,out,w,h){
  const stride=w*4;
  if(!model.edgeRows||model.edgeRows.length<3*stride)model.edgeRows=new Uint8ClampedArray(3*stride);
  const rows=model.edgeRows;
  rows.set(out.subarray(0,stride*2));
  for(let y=1;y<h-1;y++){
    const i=y*stride,prev=((y-1)%3)*stride,here=(y%3)*stride,next=((y+1)%3)*stride;
    rows.set(out.subarray(i+stride,i+2*stride),next);
    for(let x=4;x<stride-4;x+=4){
      const p=here+x,l=p-4,r=p+4,t=prev+x,b=next+x;
      const a=rows[p+3],edges=rows[l+3]+rows[r+3]+rows[t+3]+rows[b+3];
      if(a===0&&!edges)continue;
      const corners=rows[t-1]+rows[t+7]+rows[b-1]+rows[b+7];
      if(!a||edges+corners!==2040){
        const total=16*a+3*edges+corners;
        out[i+x+3]=total/32;
        if(!a)for(let k=0;k<3;k++){
          out[i+x+k]=255*(3*(rows[l+k]+rows[r+k]+rows[t+k]+rows[b+k])+
            rows[t-4+k]+rows[t+4+k]+rows[b-4+k]+rows[b+4+k])/total;
        }
      }else{
        const gain=Math.min(.13,(Math.max(Math.abs(rows[l+1]-rows[r+1]),Math.abs(rows[t+1]-rows[b+1]))-28)*.0018);
        if(gain>0)for(let k=0;k<3;k++){
          out[i+x+k]=rows[p+k]+gain*(rows[l+k]+rows[r+k]+rows[t+k]+rows[b+k]-4*rows[p+k]);
        }
      }
    }
  }
}
function prepare(model,w,h,angle,tilt,size,count,dx,dy){
  const {mesh:{v}}=model;
  if(!model.screen||model.screen.length<v.length)model.screen=new Float32Array(v.length);
  if(!model.depth||model.depth.length<count)model.depth=new Float32Array(count);
  const a=model.screen;
  const ca=Math.cos(angle),sa=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt);
  const mag=size/(1+.059*sa*sa),box=studioLight();
  // The profile photo contains a wide studio reflection across the flap.
  // Its contribution should fall off as we turn away from its source ray.
  model.chartGlare=model.partResponse&&!model.rawChart?1-Math.abs(ca*ct)**10:0;
  // The comparison viewer can fit the effective focal length and roll
  // separately for each exposure. The store keeps the original lens.
  const f=model.lens?.focal??.177,cr=Math.cos(model.lens?.roll||0),sr=Math.sin(model.lens?.roll||0);
  for(let j=0;j<v.length;j+=12){
    const z0=ca*v[j+2]-sa*v[j],z=z0*ct-v[j+1]*st,k=mag/(1-z*f);
    const u=ca*v[j]+sa*v[j+2],h0=ct*v[j+1]+st*z0;
    a[j]=w/2+dx+k*(cr*u-sr*h0);a[j+1]=h/2+dy+k*(sr*u+cr*h0);a[j+2]=z;
    const rx=ca*v[j+3]+sa*v[j+5],nz0=ca*v[j+5]-sa*v[j+3];
    const ry=ct*v[j+4]+st*nz0,nx=cr*rx-sr*ry,ny=sr*rx+cr*ry,nz=ct*nz0-st*v[j+4],sign=nz<0?-1:1;
    a[j+8]=model.light?.[j/12]/255||1;
    if(v[j+9]>1){a[j+5]=nx;a[j+6]=ny;a[j+7]=nz;continue;}
    if(model.finish||model.outsole){
      const off=3*((128+127*ny*sign|0)*256+(128+127*nx*sign|0));
      const rubber=v[j+9]<0;
      if(model.partResponse&&!rubber){
        // Reflect a broad studio light on the rounded toe. The highlight
        // follows the turning surface normal. Diffuse grain stays fixed.
        const x=642-550*v[j],y=703+550*v[j+1];
        const toe=taper(809,920,x)*(1-taper(863,900,y));
        const light=sign*(.397*nx-.575*ny+.715*nz);
        a[j+5]=toe*model.partResponse[0]*Math.max(0,light)**21;
      }
      a[j+3]=rubber?.61+.39*box[off]/180:box[off]/180;
      a[j+4]=(rubber?.115:1)*(box[off+1]+box[off+2]);
      continue;
    }
    const lum=sign*(-.37*nx-.56*ny+.74*nz);
    const metal=v[j+6]>218&&v[j+8]>168;
    const sp=Math.max(0,sign*(-.24*nx-.38*ny+.892*nz));
    // Broad key light on oiled leather. The small metal fittings reflect
    // a bright overhead strip and a darker band under it.
    const bounce=Math.max(0,sign*(.86*nx-.41*ny+.3*nz));
    const band=metal?Math.max(0,1-3.9*Math.abs(ny*sign+.27)):0;
    a[j+3]=metal?.28+.49*Math.max(0,lum)+.34*band:.73+.37*Math.max(0,lum)+.11*bounce;
    a[j+4]=metal?152*sp**19+92*band:17*sp**16+10*bounce**12;
  }
}
// Put each visible triangle in just the strips it touches, near to far.
// Reject hidden samples by depth before evaluating any of the materials.
// 16-bit face IDs cover this mesh. Larger meshes use the original scan.
function groupFaces(model,w,h,rows){
  const {mesh:{i,v},screen:a}=model,n=i.length/3;
  if(!model.finish||n>65535)return null;
  const strips=Math.ceil(h/rows),len=16*strips;
  const ends=new Uint32Array(len+1);
  if(!model.groups||model.groups.length<n*2)model.groups=new Int32Array(n*2);
  const groups=model.groups;
  for(let j=0;j<n;j++){
    const p=i[3*j]*12,b=i[3*j+1]*12,c=i[3*j+2]*12;
    const ax=a[p],bx=a[b],cx=a[c];
    groups[j*2]=-1;
    if(Math.max(ax,bx,cx)<.5||Math.min(ax,bx,cx)>w-.5)continue;
    const ay=a[p+1],by=a[b+1],cy=a[c+1];
    const top=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5));
    const bottom=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
    if(top>bottom)continue;
    // The raised facings blend back into the leather. Lay them down
    // after the upper so both use identical grain and lighting at the join.
    const bucket=v[p+9]===FACING?15:Math.max(0,Math.min(14,Math.floor(8-3*(a[p+2]+a[b+2]+a[c+2]))));
    const lo=16*Math.floor(top/rows)+bucket,hi=16*Math.floor(bottom/rows)+bucket;
    groups[j*2]=lo;groups[j*2+1]=hi;
    for(let k=lo;k<=hi;k+=16)ends[k]++;
  }
  let sum=0;
  for(let k=0;k<=len;k++){const size=ends[k];ends[k]=sum;sum+=size;}
  if(!model.order||model.order.length<sum)model.order=new Uint16Array(Math.ceil(sum*1.15));
  const cursor=ends.slice();
  for(let j=0;j<n;j++){
    const lo=groups[j*2];
    if(lo<0)continue;
    for(let k=lo;k<=groups[j*2+1];k+=16)model.order[cursor[k]++]=j;
  }
  return ends;
}
function shade(model,w,start,end,out,fine,groups,strip){
  const {mesh:{i},textures,rear,screen:a,depth,finish,partTone}=model;
  // The part-fit experiment carries the old surface charts along as the
  // shape moves. Projection and lighting still use the deformed mesh.
  const v=model.restShape||model.mesh.v;
  const withPanel=model.hasQuarter&&textures[2]?.length>4*HEELS*W;
  const seamY=model.legacyUpper?0:seamLevel[model.spec?.id]||0;
  const surface=finish&&!fine?movingFinish(finish):finish;
  depth.fill(-99,0,w*(end-start));out.fill(0,0,4*w*(end-start));
  const first=groups?groups[strip]:0,last=groups?groups[strip+16]:i.length/3;
  for(let jFace=first;jFace<last;jFace++){
    const k=3*(groups?model.order[jFace]:jFace);
    const p=i[k]*12,b=i[k+1]*12,c=i[k+2]*12;
    const ax=a[p],ay=a[p+1],bx=a[b],by=a[b+1],cx=a[c],cy=a[c+1];
    if(Math.max(ay,by,cy)<start+.5||Math.min(ay,by,cy)>end-.5)continue;
    const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
    if(Math.abs(det)<.000001)continue;
    const l=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),r=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5));
    const top=Math.max(start,Math.ceil(Math.min(ay,by,cy)-.5)),bottom=Math.min(end-1,Math.floor(Math.max(ay,by,cy)-.5));
    if(l>r||top>bottom)continue;
    const dx=(cy-ay)/det,dy=(ax-cx)/det,ex=(ay-by)/det,ey=(bx-ax)/det;
    const kind=v[p+9],trim=kind>1;
    const au=finish?.uv;
    const cover=finish&&(model.plain?(au[p/3+3]||au[b/3+3]||au[c/3+3]):
      v[p]<.39&&v[p]>-.235&&v[p+1]<.155);
    const hide=fine&&finish&&kind>=0&&!trim&&v[p+1]<.334&&v[p+1]>-.54;
    const cap=finish&&!model.plain&&kind>0&&!trim&&v[p]<-.318&&v[p]>-.506&&v[p+1]<.36;
    const fiber=finish?.nap&&(au[p/3+2]||au[b/3+2]||au[c/3+2]);
    const sole=v[p+9]<0,tex=textures[sole?1:0],stride=sole?W:side.w;
    // With the actual outsole present, its stitches supersede the
    // fallback thread geometry. Do not draw a second offset seam.
    if(textures[1]?.data&&kind===0&&v[p+6]===192&&v[p+7]===139&&v[p+8]===107)continue;
    let chart;
    if(sole&&tex?.data){
      const du=v[b+10]-v[p+10],dv=v[c+10]-v[p+10],df=v[b+11]-v[p+11],dg=v[c+11]-v[p+11];
      const span=Math.max(Math.abs(dx*du+ex*dv),Math.abs(dy*du+ey*dv),Math.abs(dx*df+ex*dg),Math.abs(dy*df+ey*dg));
      chart=soleLevel(tex,span*tex.scale*1200/W);
    }
    const hi=fine&&!sole&&tex&&finish?.seams;
    const rp=p/4,rb=b/4,rc=c/4;
    const quarter=model.hasQuarter&&rear[rp+2]>W&&(rear[rp]||rear[rb]||rear[rc]);
    const front=!quarter&&(v[p]<.36||model.frontUV[rp]||model.frontUV[rb]||model.frontUV[rc]);
    const auxWidth=front?frontCrop.w:HEELS,uv=front?model.frontUV:rear;
    const detail=(uv[rp]||uv[rb]||uv[rc])?(front?textures[3]:textures[2]):null;
    for(let y=top;y<=bottom;y++){
      let s=(l+.5-ax)*dx+(y+.5-ay)*dy,t=(l+.5-ax)*ex+(y+.5-ay)*ey;
      for(let x=l;x<=r;x++,s+=dx,t+=ex){
        const q=1-s-t;if(q<-.00001||s<-.00001||t<-.00001)continue;
        const pix=(y-start)*w+x,z=q*a[p+2]+s*a[b+2]+t*a[c+2];
        if(depth[pix]>z)continue;
        let ao=1;
        if(cover&&(!trim||kind===FACING)){
          const l=q*au[p/3]+s*au[b/3]+t*au[c/3],h=q*au[p/3+1]+s*au[b/3+1]+t*au[c/3+1];
          ao=shadow(finish,l,h);
          if(model.plain)ao=1-(1-ao)*(q*au[p/3+3]+s*au[b/3+3]+t*au[c/3+3]);
        }
        const visibility=q*a[p+8]+s*a[b+8]+t*a[c+8];
        let ambient=1-(1-visibility)*(sole?.27:trim?.68:.81);
        if(trim){
          const nx=q*a[p+5]+s*a[b+5]+t*a[c+5],ny=q*a[p+6]+s*a[b+6]+t*a[c+6],nz=q*a[p+7]+s*a[b+7]+t*a[c+7];
          const u=q*v[p+10]+s*v[b+10]+t*v[c+10],f=q*v[p+11]+s*v[b+11]+t*v[c+11];
          const blend=kind===FACING&&f>(seamY?.56:.698)&&out[pix*4+3];
          if(blend&&f>=.952)continue;
          const red=out[pix*4],green=out[pix*4+1],blue=out[pix*4+2];
          trimPixel(surface,out,pix*4,kind,u,f,nx,ny,nz,ao,fine);
          if(model.partResponse&&(kind===FACING||kind===CORD)){
            const fill=kind===FACING?model.partResponse[1]*ao:model.partResponse[2];
            for(let ch=0;ch<3;ch++)out[4*pix+ch]+=fill;
          }
          for(let ch=0;ch<3;ch++)out[4*pix+ch]*=ambient;
          if(blend){
            const sx=642-550*(q*v[p]+s*v[b]+t*v[c]),sy=703+550*(q*v[p+1]+s*v[b+1]+t*v[c+1]);
            const bend=model.plain?836+.001*(sx-735)**2:775+.0024*(sx-685)**2;
            const lineY=withPanel&&v[p+2]>0?789+.0017*(sx-694)**2:quarterThread(seamY,sx);
            const edge=seamY?Math.max(taper(.70,.932,f),taper(lineY-12,lineY,sy)):
              Math.max(taper(.82,.952,f),taper(bend-7,bend+2,sy));
            out[4*pix]+=edge*(red-out[4*pix]);
            out[4*pix+1]+=edge*(green-out[4*pix+1]);
            out[4*pix+2]+=edge*(blue-out[4*pix+2]);
          }
          depth[pix]=z;out[4*pix+3]=255;
          continue;
        }
        const light=q*a[p+3]+s*a[b+3]+t*a[c+3],spec=q*a[p+4]+s*a[b+4]+t*a[c+4];
        let mix=tex?Math.abs(q*v[p+9]+s*v[b+9]+t*v[c+9]):0;
        // Retain the photographed light stitches through the blend.
        if(seamY&&mix>0&&!sole&&v[p]<.08&&v[p]>-.35){
          const sx=642-550*(q*v[p]+s*v[b]+t*v[c]);
          const sy=703+550*(q*v[p+1]+s*v[b+1]+t*v[c+1]);
          const dy=sy-quarterThread(seamY,sx);
          if(dy>-18&&dy<29){
            const sz=Math.abs(550*(q*v[p+2]+s*v[b+2]+t*v[c+2]));
            const band=taper(642,691,sx)*(1-taper(782,794,sx))*taper(65,92,sz)*
              taper(-18,-6,dy)*(1-taper(14,29,dy));
            mix=Math.max(mix,.96*band);
          }
        }
        // Do not flash the opposite seam before the matching photo arrives.
        if(quarter&&!withPanel)mix*=1-(q*rear[rp]+s*rear[rb]+t*rear[rc]);
        let u=q*v[p+10]+s*v[b+10]+t*v[c+10],f=q*v[p+11]+s*v[b+11]+t*v[c+11];
        if(cap){
          // Replace the side-on seam underneath the wrap with adjacent
          // leather. Its original projection stretches across the crown.
          const offset=u-679+.178*Math.max(0,f-403);
          if(offset>-7&&offset<45)u+=offset<17?-7-offset-(offset+7)*.44:45-offset+(45-offset)*.42;
        }
        // Trace the actual primary thread in the source UV chart. Keep
        // its white fibers and the dark stitch holes. Attenuate the broad
        // reflection on the neighboring leather at oblique views.
        let glint=0,thread=0;
        if(model.chartGlare&&!sole&&v[p+2]<0&&u>430&&u<660&&f>337&&f<497){
          const sideX=u+168,sideY=f+392;
          const center=seamY===804?813+.00234*(sideX-662)**2:783.6+.00194*(sideX-667)**2;
          const offset=sideY-center-.0045*Math.max(0,645-sideX)**2+
            (seamY===785?.016*Math.min(14,Math.max(0,sideX-749))**2:0);
          glint=model.chartGlare*taper(598,648,sideX)*(1-taper(755,823,sideX))*
            taper(-36,-12,offset)*(1-taper(15,44,offset));
          thread=(1-taper(1.6,3.9,Math.abs(offset)))*(1-taper(seamY===804?749:759,seamY===804?754:764,sideX));
        }
        let source=tex,line=stride;
        if(chart){
          source=chart.data;line=chart.width;
          u=Math.max(0,Math.min(line-1.001,u*(1200/W)*chart.scale-chart.left-.5));
          f=Math.max(0,Math.min(chart.height-1.001,f*(1200/W)*chart.scale-chart.top-.5));
        }else if(hi&&u>61&&u<610&&f>211&&f<518){
          source=hi;line=seam.w*2;
          u=(u-60)*2+.5;f=(f-210)*2+.5;
        }
        const j=4*((f|0)*line+(u|0)),du=u-(u|0),dv=f-(f|0);
        let reflection=1,texture=0,napMix=0,tuft=0,sheen=0;
        if(fiber){
          napMix=q*au[p/3+2]+s*au[b/3+2]+t*au[c/3+2];
          const nz=Math.abs(q*a[p+7]+s*a[b+7]+t*a[c+7]);
          sheen=(1-Math.min(1,nz))**2;
        }
        if(hide||fiber||(seamY&&!sole)){
          const lateral=550*(q*v[p+2]+s*v[b+2]+t*v[c+2]);
          const px=474-550*(q*v[p]+s*v[b]+t*v[c]),py=311+550*(q*v[p+1]+s*v[b+1]+t*v[c+1]);
          // Near the opening, the side and depth gradients can cancel.
          // Use the width of the tongue and the inside of the heel.
          const across=py<165&&Math.abs(lateral+17)<70&&(px<151||px>250);
          const m=((across?3.7*lateral:px*3.4+2.7*lateral)|0)&255;
          const n=((across?py*3.6:py*3.5-lateral*1.6)|0)&255;
          if(hide)texture=finish.grain[n*256+m]*(model.plain?.39:cover?.66:.38);
          if(seamY&&px>263&&py>165&&py<526){
            const weight=taper(263,360,px)*taper(165,260,py)*(1-taper(462,526,py));
            reflection-=.52*weight;
            if(hide){
              const g=grainAt(finish.grain,px,py,lateral,
                q*v[p+3]+s*v[b+3]+t*v[c+3],q*v[p+4]+s*v[b+4]+t*v[c+4],q*v[p+5]+s*v[b+5]+t*v[c+5]);
              texture+=weight*(.35*g-texture);
            }
          }
          if(fiber)tuft=surface.nap[(((py*2.46)|0)&255)*256+(((lateral*2.12+px*.41)|0)&255)]-128;
        }
        const coverage=!mix||sole?1:(((1-du)*source[j+3]+du*source[j+7])*(1-dv)+
          ((1-du)*source[j+4*line+3]+du*source[j+4*line+7])*dv)/255;
        let hm=0,hj=0,hu=0,hv=0;
        if(detail){
          hm=q*uv[rp]+s*uv[rb]+t*uv[rc];
          const xh=q*uv[rp+1]+s*uv[rb+1]+t*uv[rc+1];
          const yh=q*uv[rp+2]+s*uv[rb+2]+t*uv[rc+2];
          hj=4*((yh|0)*auxWidth+(xh|0));hu=xh-(xh|0);hv=yh-(yh|0);
          if(hj<0||hj+4*auxWidth+7>=detail.length)hm=0;
          if(quarter){
            ao+=.8*hm*(1-ao);
            ambient+=.68*hm*(1-ambient);
            texture*=1-.53*hm;
            reflection*=1-.75*hm;
          }
        }
        let sx=0,sy=0,sz=0,remove=0;
        if(model.sewn&&!sole&&v[p]>.45&&Math.abs(v[p+1])<.44){
          sx=642-550*(q*v[p]+s*v[b]+t*v[c]);
          sy=703+550*(q*v[p+1]+s*v[b+1]+t*v[c+1]);
          sz=550*(q*v[p+2]+s*v[b+2]+t*v[c+2]);
          remove=counterStrip(sx,sy,sz,model.spec.id==='black');
        }
        const gloss=model.partResponse&&!sole?q*a[p+5]+s*a[b+5]+t*a[c+5]:0;
        for(let ch=0;ch<3;ch++){
          const o=6+ch,base=q*v[p+o]+s*v[b+o]+t*v[c+o],k=j+ch;
          const sample=!mix?base:((1-du)*source[k]+du*source[k+4])*(1-dv)+((1-du)*source[k+4*line]+du*source[k+4*line+4])*dv;
          let value=base+((remove&&mix?patchThread(source,k,line,du,dv,sample,remove):sample)-base*coverage)*mix;
          if(hm){
            const l=hj+ch;
            const leather=((1-hu)*detail[l]+hu*detail[l+4])*(1-hv)+((1-hu)*detail[l+4*auxWidth]+hu*detail[l+4*auxWidth+4])*hv;
            const opacity=(((1-hu)*detail[hj+3]+hu*detail[hj+7])*(1-hv)+
              ((1-hu)*detail[hj+4*auxWidth+3]+hu*detail[hj+4*auxWidth+7])*hv)/255;
            value+=((remove?patchThread(detail,l,auxWidth,hu,hv,leather,remove):leather)-value*opacity)*hm;
          }
          let lit=value*light+reflection*spec*(1-ch*.042)+texture+gloss;
          if(napMix>0){
            const soft=value*(light*(1+tuft*.0064)+sheen*.32)+(1-ch*.25)*(sheen*8+tuft*.15)+spec*.13;
            lit+=napMix*(soft-lit);
          }
          if(partTone&&!sole&&lit<170){
            const lift=q*partTone[rp+ch]+s*partTone[rb+ch]+t*partTone[rc+ch];
            lit+=lift*Math.min(1,(170-lit)/54);
          }
          out[4*pix+ch]=lit*ao*ambient;
        }
        if(glint>0){
          const ptr=4*pix,lum=(out[ptr]+out[ptr+1]+out[ptr+2])/3;
          const black=seamY===804,base=black?45:81;
          const preserve=thread*taper(base+21,base+60,lum);
          const lift=glint*(1-preserve)*Math.max(0,lum-base)*.89;
          for(let ch=0;ch<3;ch++)out[ptr+ch]-=lift;
        }
        if(sx)backstay(out,pix*4,sx,sy,sz,model.spec.id==='black');
        if(sx)counterThread(out,pix*4,sx,sy,sz,model.spec.id==='black');
        if(cap){
          const d=q*au[p/3+2]+s*au[b/3+2]+t*au[c/3+2];
          if(d>-6&&d<41)capThread(surface,out,pix*4,d,q*au[p/3+3]+s*au[b/3+3]+t*au[c/3+3]);
        }
        depth[pix]=z;out[4*pix+3]=255;
      }
    }
  }
}
