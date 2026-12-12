import {project} from './fusion.js';
// Same mesh, depth buffer and UVs for browsers with WebGL disabled.
// The fallback limits its output area at the call site.
let depth=new Float32Array(0), xy=new Float32Array(0);
export function raster(item,w,h,angle,tilt,size,out) {
  if(item.mesh.rx) return project(item,w,h,angle,tilt,size,out);
  const {mesh:{v,i},photo:{crop,W,H,edge,lid},kind}=item;
  const flat=kind==='cutout', metal=kind==='can', cap=kind==='box'?edge:lid;
  const sa=Math.sin(angle),ca=Math.cos(angle),st=Math.sin(tilt),ct=Math.cos(tilt);
  const shine={can:1,bottle:.84,jar:.7,pouch:.31,box:.15,cutout:0}[kind];
  if(depth.length<w*h) depth=new Float32Array(w*h);
  if(xy.length<v.length) xy=new Float32Array(v.length);
  depth.fill(-100,0,w*h);out.fill(0);
  for(let a=0;a<v.length;a+=9) {
    const z=ca*v[a+2]-sa*v[a], zz=z*ct-v[a+1]*st, s=size/(1-zz*.085);
    const nx=ca*v[a+5]+sa*v[a+7],nz0=ca*v[a+7]-sa*v[a+5];
    const ny=ct*v[a+6]+st*nz0,nz=ct*nz0-st*v[a+6];
    xy[a]=(ca*v[a]+sa*v[a+2])*s+w*.5;
    xy[a+1]=(v[a+1]*ct+st*z)*s+h*.5;
    xy[a+2]=zz;xy[a+3]=v[a+3]*W-.5;xy[a+4]=v[a+4]*H-.5;
    xy[a+5]=flat?(v[a+8]<0?.65:v[a+8]>.4?.85:.99):v[a+8]>1.5?.97:
      .73+.29*Math.max(0,-.43*nx-.41*ny+.8*nz)+.035*Math.max(nz,0);
    xy[a+6]=shine*(12*Math.pow(Math.max(0,-.36*nx-.08*ny+.93*nz),28)+
      24*Math.exp(-(((nx+.48)*11)**2))*Math.max(0,nz)+50*Math.exp(-(((nx-.84)*14)**2))*Math.max(0,nz)+
      19*Math.pow(1-Math.max(0,nz),3));
    xy[a+7]=v[a+8];
  }
  for(let f=0;f<i.length;f+=3) {
    const a=i[f]*9,b=i[f+1]*9,c=i[f+2]*9;
    const ax=xy[a],ay=xy[a+1],bx=xy[b],by=xy[b+1],cx=xy[c],cy=xy[c+1];
    const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
    const top=xy[a+7]>1.5;
    if(Math.abs(det)<.0001 || (!flat && !top && det<0)) continue;
    // Skip the back-facing artwork. Boundary walls carry no text.
    if(flat && xy[a+7]===0 && ca*v[a+7]<0) continue;
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5));
    const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
    const dx=(cy-ay)/det,dy=(ax-cx)/det,ex=(ay-by)/det,ey=(bx-ax)/det;
    for(let y=y0;y<=y1;y++) {
      let r=(x0+.5-ax)*dx+(y+.5-ay)*dy, s=(x0+.5-ax)*ex+(y+.5-ay)*ey;
      for(let x=x0;x<=x1;x++,r+=dx,s+=ex) {
        const t=1-r-s;
        if(r<-.00001 || s<-.00001 || t<-.00001) continue;
        const k=y*w+x,z=xy[a+2]*t+xy[b+2]*r+xy[c+2]*s;
        if(depth[k]>z) continue;
        const u=Math.max(0,Math.min(W-1.001,xy[a+3]*t+xy[b+3]*r+xy[c+3]*s));
        const m=Math.max(0,Math.min(H-1.001,xy[a+4]*t+xy[b+4]*r+xy[c+4]*s));
        const l=4*((m|0)*W+(u|0)),l2=l+W*4;
        if(flat && xy[a+7]>=0 && crop[l+3]<100) continue;
        const fx=u-(u|0),fy=m-(m|0);
        const fade=(flat && xy[a+7]!==0)||crop[l+3]<90?1:xy[a+7]*t+xy[b+7]*r+xy[c+7]*s;
        const mult=xy[a+5]*t+xy[b+5]*r+xy[c+5]*s;
        const white=xy[a+6]*t+xy[b+6]*r+xy[c+6]*s;
        for(let channel=0;channel<3;channel++) {
          let value;
          if(top) value=metal?175+40*u/W:cap[channel];
          else {
            const p=l+channel,q=l2+channel;
            value=((crop[p]*(1-fx)+crop[p+4]*fx)*(1-fy)+(crop[q]*(1-fx)+crop[q+4]*fx)*fy)*(1-fade)+edge[channel]*fade;
          }
          out[4*k+channel]=value*mult+white;
        }
        out[4*k+3]=255;depth[k]=z;
      }
    }
  }
}
export function drawCPU(item,ctx,angle,pitch,size) {
  const {width:w,height:h}=ctx.canvas;
  if(!item.frame || item.frame.width!==w || item.frame.height!==h) item.frame=ctx.createImageData(w,h);
  raster(item,w,h,angle,pitch,size,item.frame.data);
  ctx.putImageData(item.frame,0,0);
}
