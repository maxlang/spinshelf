// The prototype's one pre-fitted model. No photo bytes in the mesh.
// t>0 samples leather, t<0 samples the calibrated bottom of the boot.
import {gallery} from './iron-sources.js';
const W=640;
export function decodeIron(buffer){
  const d=new DataView(buffer),n=d.getUint32(0,true),len=d.getUint32(4,true);
  if(8+14*n+2*len!==buffer.byteLength||n>65535)throw Error('Unexpected fit data');
  const v=new Float32Array(n*12);
  for(let j=0;j<n;j++){
    const a=j*12,b=8+14*j;
    const x=d.getInt16(b,true)*.25,y=d.getInt16(b+2,true)*.25,z=d.getInt16(b+4,true)*.25;
    v[a]=(642-x)/550;v[a+1]=(y-703)/550;v[a+2]=z/550;
    for(let k=0;k<3;k++){
      v[a+3+k]=d.getInt8(b+6+k)/127*(k===0?-1:1);
      v[a+6+k]=d.getUint8(b+9+k);
    }
    const t=v[a+9]=d.getInt8(b+12)/127;
    v[a+10]=(t<0?588+z/.906:x)*W/1200;
    v[a+11]=(t<0?1079-(x-206)*962/872:y)*W/1200;
  }
  return {kind:'boot',fitted:true,mesh:{rx:872/550,v,i:new Uint16Array(buffer,8+14*n,len)},textures:[null,null]};
}
async function material(index,signal){
  const res=await fetch(gallery[index],{mode:'cors',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal});
  if(!res.ok)throw Error('Material unavailable');
  const img=new Image(),url=URL.createObjectURL(await res.blob());
  const c=document.createElement('canvas');
  try{
    img.src=url;await img.decode();
    if(signal.aborted||img.naturalWidth!==img.naturalHeight)return null;
    c.width=c.height=W;
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(img,0,0,W,W);
    return ctx.getImageData(0,0,W,W).data;
  }finally{URL.revokeObjectURL(url);c.width=0;img.removeAttribute('src');}
}
export async function loadIron(){
  const res=await fetch(new URL('assets/iron.bin',import.meta.url));
  if(!res.ok)throw Error('Mesh unavailable');
  return decodeIron(await res.arrayBuffer());
}
export async function finishIron(model,update,signal){
  for(const [slot,index] of [[0,0],[1,4]]){
    if(signal.aborted)return;
    if(model.textures[slot])continue;
    try{
      const rgba=await material(index,signal);
      if(signal.aborted)return;
      model.textures[slot]=rgba;
    }catch{}
    if(!signal.aborted)update();
  }
}
// A small z-buffer keeps laces, lining, heel and rubber in the correct
// depth order from every direction. The source of each texel stays fixed.
export function renderIron(model,w,h,angle,tilt,size,out){
  const {mesh:{v,i},textures}=model;
  if(!model.screen)model.screen=new Float32Array(v.length);
  if(!model.depth||model.depth.length<w*h)model.depth=new Float32Array(w*h);
  const a=model.screen,depth=model.depth;
  depth.fill(-99,0,w*h);out.fill(0);
  const ca=Math.cos(angle),sa=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt);
  for(let j=0;j<v.length;j+=12){
    const z0=ca*v[j+2]-sa*v[j],z=z0*ct-v[j+1]*st,k=size/(1-z*.062);
    a[j]=w/2+k*(ca*v[j]+sa*v[j+2]);a[j+1]=h/2+k*(ct*v[j+1]+st*z0);a[j+2]=z;
    const nx=ca*v[j+3]+sa*v[j+5],nz0=ca*v[j+5]-sa*v[j+3];
    const ny=ct*v[j+4]+st*nz0,nz=ct*nz0-st*v[j+4],sign=nz<0?-1:1;
    const lum=sign*(-.37*nx-.56*ny+.74*nz);
    const metal=v[j+6]>191;
    const sp=Math.max(0,sign*(-.24*nx-.38*ny+.892*nz));
    a[j+3]=(metal?.56:.70)+(metal?.57:.44)*Math.max(0,lum);
    a[j+4]=(metal?95:23)*Math.pow(sp,metal?27:16);
  }
  for(let k=0;k<i.length;k+=3){
    const p=i[k]*12,b=i[k+1]*12,c=i[k+2]*12;
    const ax=a[p],ay=a[p+1],bx=a[b],by=a[b+1],cx=a[c],cy=a[c+1];
    const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
    if(Math.abs(det)<.000001)continue;
    const l=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),r=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5));
    const top=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),bottom=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
    if(l>r||top>bottom)continue;
    const dx=(cy-ay)/det,dy=(ax-cx)/det,ex=(ay-by)/det,ey=(bx-ax)/det;
    const tex=textures[v[p+9]<0?1:0];
    for(let y=top;y<=bottom;y++){
      let s=(l+.5-ax)*dx+(y+.5-ay)*dy,t=(l+.5-ax)*ex+(y+.5-ay)*ey;
      for(let x=l;x<=r;x++,s+=dx,t+=ex){
        const q=1-s-t;if(q<-.00001||s<-.00001||t<-.00001)continue;
        const pix=y*w+x,z=q*a[p+2]+s*a[b+2]+t*a[c+2];
        if(depth[pix]>z)continue;
        const light=q*a[p+3]+s*a[b+3]+t*a[c+3],spec=q*a[p+4]+s*a[b+4]+t*a[c+4];
        let mix=tex?Math.abs(q*v[p+9]+s*v[b+9]+t*v[c+9]):0;
        const u=q*v[p+10]+s*v[b+10]+t*v[c+10],f=q*v[p+11]+s*v[b+11]+t*v[c+11];
        const j=4*((f|0)*W+(u|0)),du=u-(u|0),dv=f-(f|0);
        if(mix&&tex[j+1]>187)mix=0;
        for(let ch=0;ch<3;ch++){
          const o=6+ch,base=q*v[p+o]+s*v[b+o]+t*v[c+o],k=j+ch;
          const sample=!mix?base:((1-du)*tex[k]+du*tex[k+4])*(1-dv)+((1-du)*tex[k+4*W]+du*tex[k+4*W+4])*dv;
          out[4*pix+ch]=(base+(sample-base)*mix)*light+spec;
        }
        depth[pix]=z;out[4*pix+3]=255;
      }
    }
  }
}
