// Surface contact along the instep viewing direction. Distances are in
// profile units, +x toward the toe, +y down. Operate on the fitted mesh.
import {CORD,FACING} from '../../dist/iron-trim.js';
import {freeLaces} from '../../dist/fit-laces.js';
const min=Math.min,max=Math.max,abs=Math.abs;
function projected(v,first,along){
 const sin=along,cos=Math.sqrt(1-sin*sin);
 const pts=Array(v.length/12);
 for(let j=0;j<pts.length;j++){
   const p=12*j,x=642-v[p]*550,y=703+v[p+1]*550,z=v[p+2]*550;
   pts[j]={x:z,y:sin*x+cos*y,d:cos*x-sin*y,id:j,driver:Math.floor((j-first)/13)};
 }
 return pts;
}
function triangle(a,b,c){
 const ux=b.x-a.x,uy=b.y-a.y,vx=c.x-a.x,vy=c.y-a.y,det=ux*vy-uy*vx;
 if(abs(det)<1e-10)return null;
 return {points:[a,b,c],x0:min(a.x,b.x,c.x),x1:max(a.x,b.x,c.x),y0:min(a.y,b.y,c.y),y1:max(a.y,b.y,c.y),
         x:a.x,y:a.y,ux:vy/det,uy:-vx/det,vx:-uy/det,vy:ux/det};
}
// Extremal signed gap of two affine triangles over their overlap. A minimum
// occurs at a projected vertex or the intersection of two projected edges.
function intersect(a,b,visit){
 if(a.x1<b.x0||a.x0>b.x1||a.y1<b.y0||a.y0>b.y1)return;
 for(let flip=0;flip<2;flip++){
   const x=flip?a:b,y=flip?b:a;
   for(const p of y.points){
     const u=x.ux*(p.x-x.x)+x.uy*(p.y-x.y),v=x.vx*(p.x-x.x)+x.vy*(p.y-x.y);
     if(u>=-1e-8&&v>=-1e-8&&u+v<=1+1e-8)visit(p.x,p.y);
   }
 }
 for(let j=0;j<3;j++){
   const p=a.points[j],q=a.points[(j+1)%3],ux=q.x-p.x,uy=q.y-p.y;
   for(let k=0;k<3;k++){
     const r=b.points[k],s=b.points[(k+1)%3],vx=s.x-r.x,vy=s.y-r.y;
     const det=ux*vy-uy*vx;
     if(Math.abs(det)<1e-7)continue;
     const t=((r.x-p.x)*vy-(r.y-p.y)*vx)/det,h=((r.x-p.x)*uy-(r.y-p.y)*ux)/det;
     if(t>0&&t<1&&h>0&&h<1)visit(p.x+ux*t,p.y+uy*t);
   }
 }
}
function at(a,x,y){
 const u=a.ux*(x-a.x)+a.uy*(y-a.y),v=a.vx*(x-a.x)+a.vy*(y-a.y);
 const [A,B,C]=a.points,t=1-u-v;
 return [A.d*t+B.d*u+C.d*v,A.driver*t+B.driver*u+C.driver*v];
}
const STRIDE=64;
const insert=(t,fn)=>{
 for(let y=Math.floor(t.y0/16);y<=Math.floor(t.y1/16);y++)for(let x=Math.floor(t.x0/16);x<=Math.floor(t.x1/16);x++)fn(x+y*STRIDE);
};
export function contacts({v,i},along=.6){
 const first=freeLaces(v)/12;
 const pts=projected(v,first,along),cells=new Map(),spans=[];
 for(let j=0;j<i.length;j+=3){
   const p=i[j],kind=v[p*12+9];
   if(kind!==CORD&&kind!==FACING&&(kind>1||kind<0))continue;
   const tri=triangle(pts[p],pts[i[j+1]],pts[i[j+2]]);
   if(!tri||tri.x1< -128||tri.x0>110)continue;
   tri.id=j/3;tri.kind=kind;tri.run=-1;
   if(kind===CORD){
     if(p<first)continue;
     tri.run=Math.floor(pts[p].driver/21);spans.push(tri);
   }
   insert(tri,k=>{
     if(!cells.has(k))cells.set(k,[]);
     cells.get(k).push(tri);
   });
 }
 const constraints=[];
 for(const a of spans){
   insert(a,k=>{
     for(const b of cells.get(k)||[]){
       if(b.run>=a.run||b.last===a.id)continue;
       b.last=a.id;
       intersect(a,b,(x,y)=>{
         const [d,u]=at(a,x,y),[z,v]=at(b,x,y);
         if(b.run<0&&d-z>27)return;
         const r=u-21*a.run,s=v-21*b.run;
         constraints.push({a:a.run,b:b.run,r,s,gap:d-z});
       });
     }
   });
 }
 return constraints;
}

// At the center of each X, the leg that starts on the left is on top.
// Two legs intentionally meet at their common eyelet, outside this test.
export function crossing(a,b,r){
  if(a>0&&a%2===0&&b===a-1)return true;
  return a===13&&(b===11||b===12)&&r>=6.5&&r<=13.5;
}
export function liftAt(rows,a,r){
  const j=Math.min(19,Math.max(0,Math.floor(r))),h=rows[a];return (h[j]+(h[j+1]-h[j])*(r-j))/100;
}
export function stats(list,rows){
 const failures=new Set(),badPairs=new Set();
 let through=0,checked=0,minimum=1e3,cross=1e3;
 for(const {a,b,r,s,gap} of list){
   const d=gap+(rows?liftAt(rows,a,r)-(b<0?0:liftAt(rows,b,s)):0);
   if(b===-1&&r>=2&&r<=18){
     checked++;
     if(d<0){failures.add(a);through++}
     minimum=Math.min(minimum,d);
   }
   if(crossing(a,b,r)){cross=Math.min(cross,d);if(d<0)badPairs.add([a,b].join('-'));}
 }
 return {failures:failures.size,through,checked,minimum:+minimum.toFixed(3),badPairs:[...badPairs],cross:+cross.toFixed(3)};
}
export function solve(list,coupled=true){
 const lifts=[];
 for(let j=0;j<14;j++){
   const lower=Array(21).fill(0);
   for(const {a,b,r,s,gap} of list){
     if(a!==j||r<1.5||r>18.5||!(b===-1||coupled&&crossing(a,b,r)))continue;
     const required=(b===-1 ? .7 : .62+liftAt(lifts,b,s))-gap;
     if(required<=0)continue;
     const k=Math.floor(r);
     lower[k]=Math.max(lower[k],required);
     lower[k+1]=Math.max(lower[k+1],required);
   }
   if(!coupled){
     lifts.push(lower.map(x=>Math.ceil(100*x)));continue;
   }
   // Diffuse each ring displacement subject to its contact lower bound.
   const h=lower.slice();
   for(let k=0;k<75;k++)for(let i=1;i<20;i++){
     h[i]=Math.max(lower[i],.49*(h[i-1]+h[i+1]));
   }
   lifts.push(h.map(x=>Math.ceil(100*x)));
 }
 return lifts;
}
