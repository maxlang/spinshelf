// A tiny material renderer for the moving parts of the pocket objects.
// Normals sample a soft box, a warm floor and two narrow studio reflectors.
// Keep the grain on each part as it rotates by storing its texture coordinates.
import {product} from './solids.js';

const {sin,cos,max,min,abs,sqrt,exp}=Math;
const LIMIT=136,S=LIMIT-1,studio={};
const clamp=x=>min(1,max(0,x));
const spot=(x,y,s)=>exp(-(x*x+y*y)*s);
function lighting(type){
  if(studio[type])return studio[type];
  const table=()=>new Float32Array(LIMIT*LIMIT*4);
  const gold=studio.gold=table(),steel=studio.steel=table(),glass=studio.glass=table();
  const leather=studio.leather=table(),black=studio.black=table(),satin=studio.satin=table(),matte=studio.matte=table();
  for(let i=0;i<LIMIT*LIMIT;i++){
    let x=(i%LIMIT)/S*2-1,y=(i/LIMIT|0)/S*2-1;
    const z=sqrt(max(0,1-x*x-y*y));
    const facing=clamp(.63*z-.4*x-.67*y),sky=clamp(.25-.65*y+.25*z);
    const diffuse=.59+.48*facing+.17*sky-.065*y;
    const edge=(1-z)**3;
    const spec=spot(x+.34,y+.43,17);
    const strip=exp(-((x+.52+.13*y)**2)*111)*clamp(.76-.71*y);
    const fill=spot(x-.7,y-.065,46);
    const a=i*4;
    const wave=clamp(.47+.36*sin(x*9-y*3+.1)+.14*cos(y*13+x));
    const horizon=.5+.5*sin(15*y+6*x+2);
    gold[a]=steel[a]=.40*diffuse+.125+wave*.42+horizon*.12;
    const c=154*spec+115*strip+124*fill+44*edge+18*wave;
    steel[a+1]=steel[a+2]=gold[a+1]=c;
    steel[a+3]=1.05*c;gold[a+2]=.86*c;gold[a+3]=.64*c;
    const v=spot(x+.17,y+.15,69),w=spot(x-.16,y-.22,140);
    const reflection=spot(x+.46,y-.013,132);
    glass[a]=.94*diffuse;
    glass[a+1]=93*v+67*w+105*spec+55*edge+36*fill+78*reflection;
    glass[a+2]=64*v+43*w+102*spec+69*edge+43*fill+52*reflection;
    glass[a+3]=128*v+48*w+132*spec+102*edge+66*fill+104*reflection;
    const sheen=93*spec+85*strip+58*fill+67*edge;
    surface(leather,a,diffuse,sheen*.54,edge);
    surface(black,a,diffuse,sheen*.24,edge);
    surface(satin,a,diffuse,sheen*.49,edge);
    surface(matte,a,diffuse,sheen*.08,edge);
  }
  return studio[type];
}
function surface(table,a,diffuse,sheen,edge){
  table[a]=diffuse;table[a+1]=sheen;table[a+2]=sheen+2*edge;table[a+3]=sheen+8*edge;
}

// Fixed, independent of visit and frame order.
const fleck=new Int8Array(256**2);
let seed=3901;
for(let i=0;i<fleck.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)|0;
  fleck[i]=seed>>24;
}

// Transform small meshes once at construction. An assembled camera body,
// for instance, then needs one matrix and one vertex buffer per frame.
export class Parts{
  constructor(){this.points=[];this.faces=[];this.colors=[];}
  add(mesh,m){
    const {v,i,paint}=mesh,offset=this.points.length/9;
    const color=this.colors.push(paint)-1;
    for(let k=0;k<v.length;k+=7){
      const X=v[k],Y=v[k+1],Z=v[k+2],u=v[k+3],b=v[k+4],n=v[k+5];
      const x=m[0]*X+m[1]*Y+m[2]*Z+m[3],y=m[4]*X+m[5]*Y+m[6]*Z+m[7],z=m[8]*X+m[9]*Y+m[10]*Z+m[11];
      this.points.push(x,y,z,m[0]*u+m[1]*b+m[2]*n,m[4]*u+m[5]*b+m[6]*n,m[8]*u+m[9]*b+m[10]*n,v[k+6],
        256+(x+.74*z)*5.1,256+(y-.43*z)*5.1);
    }
    for(let j=0;j<i.length;j+=3)this.faces.push(i[j]+offset,i[j+1]+offset,i[j+2]+offset,color);
  }
  finish(){
    this.points=Float32Array.from(this.points);
    this.faces=Uint32Array.from(this.faces);
    return this;
  }
}

let screen=new Float32Array(0),depth=new Float32Array(0);
export function paint(parts,out,w,h,scale,view,zoom){
  out.fill(0);
  if(depth.length<w*h)depth=new Float32Array(w*h);
  depth.fill(-1e4,0,w*h);
  // At thumbnail sizes, avoid unresolved grain dancing around the piece.
  const texture=clamp(scale*.36-.2);
  let count=0;
  for(const [mesh] of parts)count+=mesh.points.length;
  if(screen.length<count)screen=new Float32Array(count);
  const a=screen;
  let offset=0,maxX=0,maxY=0;
  for(const [{points:v},pose] of parts){
    const m=product(view,pose);
    for(let j=0;j<v.length;j+=9){
      const X=v[j],Y=v[j+1],Z=v[j+2],u=v[j+3],b=v[j+4],n=v[j+5];
      const z=m[8]*X+m[9]*Y+m[10]*Z+m[11],k=scale/(1-.00105*z);
      a[offset+j]=k*(m[0]*X+m[1]*Y+m[2]*Z+m[3]);
      a[offset+j+1]=k*(m[4]*X+m[5]*Y+m[6]*Z+m[7]);a[offset+j+2]=z;
      maxX=max(maxX,abs(a[offset+j]));maxY=max(maxY,abs(a[offset+j+1]));
      a[offset+j+3]=S*.5*(1+m[0]*u+m[1]*b+m[2]*n);
      a[offset+j+4]=S*.5*(1+m[4]*u+m[5]*b+m[6]*n);
      a[offset+j+5]=m[8]*u+m[9]*b+m[10]*n;
      a[offset+j+6]=v[j+6];a[offset+j+7]=v[j+7];a[offset+j+8]=v[j+8];
    }
    offset+=v.length;
  }
  // A halfway-open wallet can have a large diagonal when flipped. Only
  // constrain it near the viewport edge, keeping the pivot stable.
  const fit=max(0,min(1,zoom*(w*.5-1.5)/(maxX||1),zoom*(h*.5-1.5)/(maxY||1)));
  for(let j=0;j<count;j+=9){
    a[j]=w*.5+a[j]*fit;a[j+1]=h*.5+a[j+1]*fit;
  }
  offset=0;
  for(const [{points:v,faces,colors}] of parts){
    let last=-1,R,G,B,map,grain;
    for(let j=0;j<faces.length;j+=4){
      const p=offset+faces[j]*9,b=offset+faces[j+1]*9,c=offset+faces[j+2]*9;
      if(max(a[p+5],a[b+5],a[c+5])<-.08)continue;
      const ax=a[p],ay=a[p+1],bx=a[b],by=a[b+1],cx=a[c],cy=a[c+1];
      const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
      if(abs(det)<1e-6)continue;
      const x0=max(0,Math.ceil(min(ax,bx,cx)-.5)),x1=min(w-1,Math.floor(max(ax,bx,cx)-.5));
      const y0=max(0,Math.ceil(min(ay,by,cy)-.5)),y1=min(h-1,Math.floor(max(ay,by,cy)-.5));
      if(x1<x0||y1<y0)continue;
      if(last!==faces[j+3]){
        last=faces[j+3];
        const color=colors[last];
        R=color[0];G=color[1];B=color[2];map=lighting(color[3]||'matte');
        grain=texture*(color[4]||0)/128;
      }
      const dx=(cy-ay)/det,dy=(ax-cx)/det,ex=(ay-by)/det,ey=(bx-ax)/det;
      const crop=x1-x0>=13,tx=-(dx+ex),pdx=1/dx,pex=1/ex,ptx=1/tx;
      for(let y=y0;y<=y1;y++){
        let r=(x0+.5-ax)*dx+(y+.5-ay)*dy,s=(x0+.5-ax)*ex+(y+.5-ay)*ey;
        let left=x0,right=x1;
        // Restrict long, thin triangles to their exact horizontal span.
        // A bounding-box scan would walk the camera's whole face once
        // per lens segment as soon as the model is turned diagonally.
        if(crop){
          const er=(-.00001-r)*pdx,es=(-.00001-s)*pex,et=(r+s-1.00001)*ptx;
          const lo=Math.ceil(max(0,dx>0?er:0,ex>0?es:0,tx>0?et:0));
          const hi=Math.floor(min(x1-x0,dx<0?er:1e6,ex<0?es:1e6,tx<0?et:1e6));
          if(lo>hi)continue;
          left+=lo;right=x0+hi;r+=lo*dx;s+=lo*ex;
        }
        for(let x=left;x<=right;x++,r+=dx,s+=ex){
          const t=1-r-s;if(r<-.000011||s<-.000011||t<-.000011)continue;
          const at=y*w+x,z=t*a[p+2]+r*a[b+2]+s*a[c+2];
          if(depth[at]>z)continue;
          depth[at]=z;
          const mx=(t*a[p+3]+r*a[b+3]+s*a[c+3]+.5)|0;
          const my=(t*a[p+4]+r*a[b+4]+s*a[c+4]+.5)|0;
          const f=(mx+LIMIT*my)*4,ao=t*a[p+6]+r*a[b+6]+s*a[c+6];
          let grainLevel=0;
          if(grain){
            const u=(t*a[p+7]+r*a[b+7]+s*a[c+7])|0;
            const v=(t*a[p+8]+r*a[b+8]+s*a[c+8])|0;
            grainLevel=grain*(fleck[(u&255)+((v&255)<<8)]+.45*fleck[((u>>3)&255)+(((v>>3)&255)<<8)]);
          }
          const l=map[f];
          out[4*at]=ao*(l*R+map[f+1]+grainLevel);
          out[4*at+1]=ao*(l*G+map[f+2]+grainLevel);
          out[4*at+2]=ao*(l*B+map[f+3]+grainLevel);
          out[4*at+3]=255;
        }
      }
    }
    offset+=v.length;
  }
}
