// Offline ambient visibility for double-sided shoe meshes. The more
// exposed hemisphere wins, since panel winding varies across the seams.
// Costs one byte per vertex on a phone. No texture or brand information.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {decodeIron} from '../dist/iron.js';

export function bakeLight({v,i},directions=64,width=704){
  const count=v.length/12;
  const x=new Float32Array(count),y=x.slice(),z=x.slice(),sum=x.slice(),reverse=x.slice(),zbuf=new Float32Array(width*width);
  let extent=0;
  for(let p=0;p<v.length;p+=12)extent=Math.max(extent,Math.hypot(v[p],v[p+1],v[p+2]));
  const scale=(width-6)/(2*extent);
  for(let j=0;j<directions;j++){
    const a=j*2.39996323,ca=Math.cos(a),sa=Math.sin(a),st=2*(j+.5)/directions-1,ct=Math.sqrt(1-st*st);
    for(let n=0,p=0;n<count;n++,p+=12){
      const d=ca*v[p+2]-sa*v[p];
      x[n]=width/2+scale*(ca*v[p]+sa*v[p+2]);
      y[n]=width/2+scale*(ct*v[p+1]+st*d);
      z[n]=scale*(ct*d-st*v[p+1]);
    }
    zbuf.fill(-1e6);
    for(let p=0;p<i.length;p+=3){
      const A=i[p],B=i[p+1],C=i[p+2];
      const dx=x[B]-x[A],dy=y[B]-y[A],ex=x[C]-x[A],ey=y[C]-y[A];
      const det=dx*ey-dy*ex;
      if(Math.abs(det)<1e-5)continue;
      const l=Math.ceil(Math.min(x[A],x[B],x[C])),r=Math.floor(Math.max(x[A],x[B],x[C]));
      const top=Math.ceil(Math.min(y[A],y[B],y[C])),end=Math.floor(Math.max(y[A],y[B],y[C]));
      const du=ey/det,dv=-dy/det;
      for(let row=top;row<=end;row++){
        let u=(l-x[A])*du-(row-y[A])*ex/det,t=(l-x[A])*dv+(row-y[A])*dx/det;
        for(let col=l;col<=r;col++,u+=du,t+=dv){
          if(u<0||t<0||u+t>1)continue;
          const k=row*width+col,d=z[A]+u*(z[B]-z[A])+t*(z[C]-z[A]);
          if(d>zbuf[k])zbuf[k]=d;
        }
      }
    }
    for(let n=0,p=0;n<count;n++,p+=12){
      const dot=ct*(ca*v[p+5]-sa*v[p+3])-st*v[p+4];
      const dz=zbuf[Math.round(y[n])*width+Math.round(x[n])]-z[n];
      if(dz*Math.abs(dot)>1.15)(dot>0?sum:reverse)[n]+=Math.abs(dot);
    }
  }
  const result=new Uint8ClampedArray(count);
  for(let n=0;n<count;n++)result[n]=255*(1-.47*Math.min(.92,Math.min(sum[n],reverse[n])*4/directions));
  return result;
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const bin=readFileSync(new URL('../dist/assets/iron.bin',import.meta.url));
  const light=bakeLight(decodeIron(Uint8Array.from(bin).buffer).mesh);
  writeFileSync(new URL('../dist/assets/iron-light.bin',import.meta.url),light);
  console.log(light.length,'bytes of ambient visibility');
}
