// The prototype's one pre-fitted model. No photo bytes in the mesh.
// t>0 samples leather, t<0 samples the calibrated bottom of the boot.
import {gallery,rearView} from './iron-sources.js?v=8';
import {heelAt,taper} from './iron-heel.js';
const W=640,HEELS=W/2;
// Keep the full resolution of the upper without keeping its white margins.
const side={x:168,y:392,w:912,h:608};
const frontCrop={x:304,y:340,w:368,h:556};
const crop={x:380,y:84,w:330,h:660};
export function decodeIron(buffer,baseline=false){
  const d=new DataView(buffer),n=d.getUint32(0,true),len=d.getUint32(4,true);
  if(8+14*n+2*len!==buffer.byteLength||n>65535)throw Error('Unexpected fit data');
  const v=new Float32Array(n*12),rear=new Float32Array(n*3),frontUV=new Float32Array(n*3);
  for(let j=0;j<n;j++){
    const a=j*12,b=8+14*j;
    const x=d.getInt16(b,true)*.25,y=d.getInt16(b+2,true)*.25,z=d.getInt16(b+4,true)*.25;
    v[a]=(642-x)/550;v[a+1]=(y-703)/550;v[a+2]=z/550;
    for(let k=0;k<3;k++){
      v[a+3+k]=d.getInt8(b+6+k)/127*(k===0?-1:1);
      v[a+6+k]=d.getUint8(b+9+k);
    }
    const t=v[a+9]=d.getInt8(b+12)/127;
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
    // A fixed, feathered projection on the heel. The image stays pinned
    // to the surface regardless of camera direction.
    const mix=d.getUint8(b+13)/255;
    if(x<420){
      const h=heelAt(y);
      rear[j*3]=mix;
      const offset=z-h.center,edge=taper(44,94,Math.abs(offset));
      rear[j*3+1]=(h.col-offset*(1-.105*edge)-crop.x)*HEELS/crop.w;
      rear[j*3+2]=(h.row-crop.y)*W/crop.h;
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
  return {kind:'boot',fitted:true,mesh:{rx:872/550,v,i:new Uint16Array(buffer,8+14*n,len)},rear,frontUV,textures:[null,null,null,null]};
}
async function material(urlIn,slot,signal){
  const res=await fetch(urlIn,{mode:'cors',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal});
  if(!res.ok)throw Error('Material unavailable');
  const img=new Image(),url=URL.createObjectURL(await res.blob());
  const c=document.createElement('canvas');
  try{
    img.src=url;await img.decode();
    if(signal.aborted||img.naturalWidth!==img.naturalHeight)return null;
    c.width=[side.w,W,HEELS,frontCrop.w][slot];c.height=[side.h,W,W,frontCrop.h][slot];
    const ctx=c.getContext('2d',{willReadFrequently:true});
    if(slot===0||slot===3){
      const area=slot===0?side:frontCrop;
      const a=img.naturalWidth/1200;
      ctx.drawImage(img,area.x*a,area.y*a,area.w*a,area.h*a,0,0,c.width,c.height);
    }else if(slot===2){
      const a=img.naturalWidth/760;
      ctx.drawImage(img,crop.x*a,crop.y*a,crop.w*a,crop.h*a,0,0,HEELS,W);
    }else ctx.drawImage(img,0,0,W,W);
    return ctx.getImageData(0,0,c.width,c.height).data;
  }finally{URL.revokeObjectURL(url);c.width=0;img.removeAttribute('src');}
}
export async function loadIron(baseline=false){
  const res=await fetch(new URL(baseline?'assets/iron-v10.bin':'assets/iron.bin?v=11',import.meta.url));
  if(!res.ok)throw Error('Mesh unavailable');
  return decodeIron(await res.arrayBuffer(),baseline);
}
export async function finishIron(model,update,signal,heelFirst=false,slots=null){
  const views=[[0,gallery[0]],[3,gallery[6]],[2,rearView],[1,gallery[4]]];
  if(heelFirst)views.unshift(...views.splice(2,1));
  for(const [slot,urlIn] of views){
    if(signal.aborted)return;
    if((slots&&!slots.includes(slot))||model.textures[slot]||(slot===3&&!model.textures[0]))continue;
    try{
      const rgba=await material(urlIn,slot,signal);
      if(signal.aborted)return;
      model.textures[slot]=rgba;
    }catch{}
    if(!signal.aborted)update();
  }
}
// The interaction pass uses one sample per pixel. A resting boot gets a
// 2-by-2 grid of coverage, depth and shaded color samples, including on
// interior edges. Process strips so a phone never needs a 4x framebuffer.
const stripPixels=160*1024;
export function* refineIron(model,width,height,angle,tilt,size,out,dx=0,dy=0){
  const w=width*2,h=height*2;
  const rows=Math.min(height,Math.max(1,Math.floor(stripPixels/(w*2))));
  const count=rows*w*2;
  prepare(model,w,h,angle,tilt,size*2,count,dx*2,dy*2);
  if(!model.samples||model.samples.length<count*4)model.samples=new Uint8ClampedArray(count*4);
  const src=model.samples;
  for(let row=0;row<height;row+=rows){
    const end=Math.min(row+rows,height);
    shade(model,w,2*row,2*end,src);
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
  shade(model,w,0,h,out);
  if(quality==='motion')softenEdges(model,out,w,h);
}
// Limit the small motion filter to curved silhouettes and high-contrast
// diagonal edges. Leave texture and straight cuts alone.
function softenEdges(model,out,w,h){
  const stride=w*4;
  if(!model.edgeRows||model.edgeRows.length<3*stride)model.edgeRows=new Uint8ClampedArray(3*stride);
  const rows=model.edgeRows;
  rows.set(out.subarray(0,stride*2));
  for(let y=1;y<h-1;y++){
    const i=y*stride,prev=((y-1)%3)*stride,here=(y%3)*stride,next=((y+1)%3)*stride;
    rows.set(out.subarray(i+stride,i+2*stride),next);
    for(let x=4;x<stride-4;x+=4){
      const p=here+x,l=p-4,r=p+4,t=prev+x,b=next+x;
      const ax=rows[l+3]-rows[r+3],ay=rows[t+3]-rows[b+3];
      if(ax&&ay){
        const a=l+(ax<0?8:0),c=ay<0?b:t;
        if(!rows[p+3]){
          for(let k=0;k<3;k++)out[i+x+k]=(rows[a+k]+rows[c+k])*.5;
        }
        out[i+x+3]=rows[p+3]?202:53;
      }else if(!ax&&!ay&&rows[p+3]&&rows[l+3]&&rows[t+3]){
        const dx=rows[l]-rows[r],dy=rows[t]-rows[b];
        if(Math.abs(dx)>40&&Math.abs(dy)>40){
          const a=Math.abs(rows[l]-rows[p])>Math.abs(rows[r]-rows[p])?l:r;
          const c=Math.abs(rows[t]-rows[p])>Math.abs(rows[b]-rows[p])?t:b;
          for(let k=0;k<3;k++)out[i+x+k]=rows[p+k]*.74+(rows[a+k]+rows[c+k])*.13;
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
  const mag=size/(1+.059*sa*sa);
  for(let j=0;j<v.length;j+=12){
    const z0=ca*v[j+2]-sa*v[j],z=z0*ct-v[j+1]*st,k=mag/(1-z*.177);
    a[j]=w/2+dx+k*(ca*v[j]+sa*v[j+2]);a[j+1]=h/2+dy+k*(ct*v[j+1]+st*z0);a[j+2]=z;
    const nx=ca*v[j+3]+sa*v[j+5],nz0=ca*v[j+5]-sa*v[j+3];
    const ny=ct*v[j+4]+st*nz0,nz=ct*nz0-st*v[j+4],sign=nz<0?-1:1;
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
function shade(model,w,start,end,out){
  const {mesh:{v,i},textures,rear,screen:a,depth}=model;
  depth.fill(-99,0,w*(end-start));out.fill(0,0,4*w*(end-start));
  for(let k=0;k<i.length;k+=3){
    const p=i[k]*12,b=i[k+1]*12,c=i[k+2]*12;
    const ax=a[p],ay=a[p+1],bx=a[b],by=a[b+1],cx=a[c],cy=a[c+1];
    if(Math.max(ay,by,cy)<start+.5||Math.min(ay,by,cy)>end-.5)continue;
    const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
    if(Math.abs(det)<.000001)continue;
    const l=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),r=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5));
    const top=Math.max(start,Math.ceil(Math.min(ay,by,cy)-.5)),bottom=Math.min(end-1,Math.floor(Math.max(ay,by,cy)-.5));
    if(l>r||top>bottom)continue;
    const dx=(cy-ay)/det,dy=(ax-cx)/det,ex=(ay-by)/det,ey=(bx-ax)/det;
    const sole=v[p+9]<0,tex=textures[sole?1:0],stride=sole?W:side.w;
    const rp=p/4,rb=b/4,rc=c/4;
    const front=v[p]<.36,auxWidth=front?frontCrop.w:HEELS,uv=front?model.frontUV:rear;
    const detail=(uv[rp]||uv[rb]||uv[rc])?(front?textures[3]:textures[2]):null;
    for(let y=top;y<=bottom;y++){
      let s=(l+.5-ax)*dx+(y+.5-ay)*dy,t=(l+.5-ax)*ex+(y+.5-ay)*ey;
      for(let x=l;x<=r;x++,s+=dx,t+=ex){
        const q=1-s-t;if(q<-.00001||s<-.00001||t<-.00001)continue;
        const pix=(y-start)*w+x,z=q*a[p+2]+s*a[b+2]+t*a[c+2];
        if(depth[pix]>z)continue;
        const light=q*a[p+3]+s*a[b+3]+t*a[c+3],spec=q*a[p+4]+s*a[b+4]+t*a[c+4];
        let mix=tex?Math.abs(q*v[p+9]+s*v[b+9]+t*v[c+9]):0;
        const u=q*v[p+10]+s*v[b+10]+t*v[c+10],f=q*v[p+11]+s*v[b+11]+t*v[c+11];
        const j=4*((f|0)*stride+(u|0)),du=u-(u|0),dv=f-(f|0);
        if(mix&&tex[j+1]>187)mix=0;
        let hm=0,hj=0,hu=0,hv=0;
        if(detail){
          hm=q*uv[rp]+s*uv[rb]+t*uv[rc];
          const xh=q*uv[rp+1]+s*uv[rb+1]+t*uv[rc+1];
          const yh=q*uv[rp+2]+s*uv[rb+2]+t*uv[rc+2];
          hj=4*((yh|0)*auxWidth+(xh|0));hu=xh-(xh|0);hv=yh-(yh|0);
          hm*=detail[hj+3]/255;
        }
        for(let ch=0;ch<3;ch++){
          const o=6+ch,base=q*v[p+o]+s*v[b+o]+t*v[c+o],k=j+ch;
          const sample=!mix?base:((1-du)*tex[k]+du*tex[k+4])*(1-dv)+((1-du)*tex[k+4*stride]+du*tex[k+4*stride+4])*dv;
          let value=base+(sample-base)*mix;
          if(hm){
            const l=hj+ch;
            const leather=((1-hu)*detail[l]+hu*detail[l+4])*(1-hv)+((1-hu)*detail[l+4*auxWidth]+hu*detail[l+4*auxWidth+4])*hv;
            value+=(leather-value)*hm;
          }
          out[4*pix+ch]=value*light+spec;
        }
        depth[pix]=z;out[4*pix+3]=255;
      }
    }
  }
}
