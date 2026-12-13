import {heelAt} from './iron-heel.js';
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
export function stitch(m){
 const {v}=m.mesh,r=m.rear;
 if(m.spec.id!=='black')return;
 // Height of the white counter stitch in the rear exposure. The stay edge
 // is at u=785, the outside panel starts at ~u=750. Coordinates at 1200.
 for(let p=0;p<v.length;p+=12){
   const k=p/4,x=642-550*v[p],y=703+550*v[p+1];
   if(x>313||y<600||y>812||r[k+1]<1||v[p+9]>1)continue;
   const dz=550*v[p+2]-heelAt(y).center,t=Math.abs(dz);
   const u=550+r[k+1]*330/320,row=360+r[k+2]*330/320;
   const band=1-smooth(22,60,Math.abs(row-717));
   if(!band)continue;
   // Continue over the rounded middle using the tangent of the rear
   // exposure. No cusp in the middle, no duplicate colored photograph.
   if(t<73){
     const dx=dz+8;
     const target=709.55+.00198*t*t;
     const ySide=738+.34*dx+.00115*dx*dx;
     const alone=1-smooth(32,44,t);
     v[p+10]=308+dz-168;
     v[p+11]=ySide+row-target-392;
     const f=1-smooth(10,25,Math.abs(row-target));
     v[p+9]=alone*f;
     r[k]+=band*(1-alone-r[k]);
     r[k+2]+=band*((716.5-.214*(u-785))-target)*320/330;
   }else if(t<108){
     // Only feather through a zone where the two threads coincide.
     const dx=v[p+10]+168-300;
     const slope=738+.34*dx+.00115*dx*dx;
     const corrected=slope+row-(716.5-.214*(u-785));
     v[p+11]+=(corrected-392-v[p+11])*band*(1-smooth(89,105,t));
   }
 }
}

// Estimate fitting directions from concentric rings, independently for
// both sides. Coordinates here are in last units (872 per boot length).
export function axes(v){
 const axes=[];
 for(let p=12;p<v.length;p+=12)if(v[p+9]===3&&v[p-3]===7){
  const hook=v[p+12*18+10]===0,n=hook?18:32;
  const avg=(r,k)=>{let t=0;for(let j=0;j<n;j++)t+=550*v[p+12*(n*r+j)+k];return t/n};
  const x=avg(0,0),y=avg(0,1),z=avg(0,2),dx=avg(3,0)-x,dy=avg(3,1)-y,dz=avg(3,2)-z,h=Math.hypot(dx,dy);
  axes.push({x,y,z,u:dx/h,v:dy/h,n:Math.atan2(Math.abs(dz),h),index:axes.length>>1,side:Math.sign(z)})
 }
 return axes;
}
// A smoothly weighted local frame along the row of fittings. Rotate the
// leather and its trim together. Fade the rotation at the center of the
// tongue and extend the inner lip separately from the lace crossing it.
function bend(m){
 const {v}=m.mesh,sites=axes(v);
 const gain=.94,width=9,near=.51;
 function map(x,y,z,kind){
  if(x>272||y>180||x< -264||Math.abs(z)>165)return [x,y,z]
  const center=m.spec.id==='black'?-9:-5,side=z>center?1:-1;
  let sum=0,lx=0,ly=0,lz=0,u=0,v=0,k=0,n=0;
  let min=1e9,dist=0;
  for(const a of sites){
    if(a.side!==side)continue;
    const q=(x-a.x)**2+(y-a.y)**2;
    const w=Math.exp(-q/1730);
    sum+=w;dist+=w*q;lx+=w*a.x;ly+=w*a.y;lz+=w*a.z;
    u+=w*a.u;v+=w*a.v;k+=w*a.index;n+=w*a.n;
    min=Math.min(min,q)
  }
  if(min>125*125)return [x,y,z];
  const norm=Math.hypot(u,v);u/=norm;v/=norm;k/=sum;n/=sum;lx/=sum;ly/=sum;lz/=sum;
  const h=(x-lx)*u+(y-ly)*v,t=side*(z-lz);
  const fade=smooth(0,43,Math.abs(z-center));
  const mask=(1-smooth(38,115,Math.sqrt(dist/sum)))*(1-smooth(24,74,t));
  const back=side>0, black=m.spec.id==='black';
  const lo=smooth(2,3.5,k),toe=smooth(4,6,k),cap=1-smooth(0,2.9,k);
  const sx=back?(black?7+6*toe:6+15*cap):black?8:-2;
  const sy=back?(black?7-11*lo:14-9*lo+2*cap):black?9:8;
  const lateral=back?width:black?9:8;
  const theta=(side>0?gain:near)*((.97-.18*smooth(1,6,k))-n);
  const rot=theta*mask*fade;
  const R=Math.pow(1+(h/24)**6+(t/22)**6,-1/6);
  const dr= ((Math.cos(rot)-1)*h-Math.sin(rot)*t)*R;
  const dl= ((Math.cos(rot)-1)*t+Math.sin(rot)*h)*R;
  const spine=(1-fade)*(1-smooth(36,121,Math.sqrt(dist/sum)));
  const lift=mask*(1-smooth(4.9,6,k))*smooth(-56,-30,t)*(1-smooth(-24,-9,t))*(back?9.6:1);
  const extra=kind===2?lift*.07:lift;
  return [x+(dr+extra)*u+mask*fade*sx-(black?8:4)*spine,y+(dr+extra)*v+mask*fade*sy-(black?16:8)*spine,z+side*(dl+mask*fade*lateral)]
 }
 for(let p=0;p<v.length;p+=12){
 const x=v[p]*550,y=v[p+1]*550,z=v[p+2]*550;
 const a=map(x,y,z,v[p+9]); if(a[0]===x&&a[1]===y&&a[2]===z)continue;
 // Apply the cofactor of the deformation gradient to each normal.
 const J=[map(x+.05,y,z,v[p+9]),map(x,y+.05,z,v[p+9]),map(x,y,z+.05,v[p+9])]
    .map(row=>row.map((v,i)=>v-a[i]));
 const normal=[0,1,2].map(i=>{
 let val=0;for(let j=0;j<3;j++)val+=v[p+3+j]*(J[(j+1)%3][(i+1)%3]*J[(j+2)%3][(i+2)%3]-J[(j+1)%3][(i+2)%3]*J[(j+2)%3][(i+1)%3]);
 return val});
 const len=Math.hypot(...normal);
 for(let j=0;j<3;j++){v[p+j]=a[j]/550;if(len>1e-9)v[p+3+j]=normal[j]/len}
 }
}

function sole(m){
 const {v}=m.mesh,black=m.spec.id==='black';
 for(let p=0;p<v.length;p+=12){
  const x=642-v[p]*550,y=703+v[p+1]*550;
  // Increase forefoot depth without shifting the welt or heel pivot.
  const foot=smooth(550,808,x)*(1-smooth(831,black?1065:1017,x));
  const toe=smooth(835,948,x);
  const dy=foot*(black?5:8)*smooth(878,968,y)
    +toe*(black?0:11)*(1-smooth(816,924,y))
    +(black?0:6)*smooth(810,910,x)*(1-smooth(930,1020,x))*(1-smooth(823,900,y));
  v[p+1]+=dy/550;
 }
}
function tone(m){
 const f=m.finish;
 f.braid=f.braid.slice();f.nickel=f.nickel.slice();
 for(let i=0;i<f.braid.length;i+=4){
  for(let k=0;k<3;k++)f.braid[i+k]=f.braid[i+k]*(m.spec.id==='black'?1.03:1.2)+[2,5,10][k];
 }
 for(let i=0;i<f.nickel.length;i+=3)for(let c=0;c<3;c++)f.nickel[i+c]*=[1.14,1.21,1.12][c];
}
// Thickness and tapered return of the tongue underneath the lowest lace.
// Cast the edge into the actual triangulated vamp. The returned leather
// runs below the shell at the two ends and at both longitudinal margins.
function tongueEdge(m){
  if(m.spec.id!=='briar')return;
  const {v,i}=m.mesh,faces=[];
  if(v.length!==28910*12)throw Error('Check the 3340 upper before adding the cut');
  for(let j=0;j<i.length;j+=3){
    // The first 5,777 vertices are sole, welt and heel. The next 79
    // rings of 140 points are the continuous 3340 upper.
    if(i[j]<5777||i[j]>=16837)continue;
    const points=[0,1,2].map(k=>{
      const a=i[j+k]*12;return [642-v[a]*550,v[a+2]*550,703+v[a+1]*550];
    });
    if(points.some(([x,z,y])=>x>723&&x<817&&y<786&&Math.abs(z)<74))faces.push(points);
  }
  function surface(x,z){
    let top=Infinity;
    for(const [[a,b,c],[d,e,f],[g,h,j]] of faces){
      const det=(d-a)*(h-b)-(e-b)*(g-a);
      if(!det)continue;
      const s=((x-a)*(h-b)-(z-b)*(g-a))/det,t=((d-a)*(z-b)-(e-b)*(x-a))/det;
      if(s>=-1e-5&&t>=-1e-5&&s+t<=1.00001)top=Math.min(top,c+s*(f-c)+t*(j-c));
    }
    if(!Number.isFinite(top))throw Error('Unregistered tongue');
    return top;
  }
  const points=[],indices=[],base=v.length/12;
  const section=[[-21,-1,44,20,17,0],[-10,1.45,59,31,27,.15],[-4,3.3,69,39,38,.21],[-1,4.4,88,51,46,.26],
    [0,4.6,132,64,40,.62],[.4,4.1,164,86,48,1],[.4,1.5,123,58,34,1],[.15,.85,75,32,18,.91],
    [1,.42,35,13,12,.46],[3,.14,42,19,18,.3],[5,-.75,62,32,29,.2]];
  const span=section.length;
  for(let j=0;j<=52;j++){
    const t=j/26-1,z=-5+61*t,x=778-6*t*t,drop=7*Math.abs(t)**8;
    const grain=1+.09*Math.sin(j*43.73)+.067*Math.sin(j*5.4);
    for(let k=0;k<span;k++){
      const [along,height,r,g,b,f]=section[k],y=surface(x+along,z)-height*.91+drop;
      const p=base+j*span+k;
      points.push((642-x-along)/550,(y-703)/550,z/550,-f,-Math.sqrt(1-f*f),.31*t,r*grain,g*grain,b*grain,0,0,0);
      if(j&&k)indices.push(p-span-1,p-span,p,p,p-1,p-span-1);
    }
  }
  function extend(values,count,tail){
    const a=new values.constructor(values.length+count);
    a.set(values);if(tail)a.set(tail,values.length);return a;
  }
  const count=points.length/12;
  m.mesh.v=extend(v,points.length,points);m.mesh.i=extend(i,indices.length,indices);
  m.rear=extend(m.rear,count*3);m.frontUV=extend(m.frontUV,count*3);
  m.finish.uv=extend(m.finish.uv,count*4);
  if(m.light){
    const light=new Uint8Array(base+count).fill(246);
    light.set(m.light);m.light=light;
  }
}

// Only the fit viewer opts in. Never change a cached baseline mesh, photo,
// or shared material. Apply before uploading geometry or making draw lists.
export function refit(m){
  if(!['black','briar'].includes(m.spec.id))throw Error('No photo fit for this boot');
  if(m.photoFit)return m;
  if(axes(m.mesh.v).length!==14)throw Error('Check fitted hardware topology');
  stitch(m);
  bend(m);
  sole(m);
  tone(m);
  tongueEdge(m);
  m.photoFit=true;
  return m;
}
