// Calibrated loft for a single Iron Ranger 8111. All distances are in pixels
// of the manufacturer's 1200px side view. x runs from heel to toe, y down.
// The last and shaft interpolate constraints. They are not a metric scan.
import fs from 'node:fs';
const {plan,instep,colors}=JSON.parse(fs.readFileSync(new URL('./iron-fit.json',import.meta.url)));
const V=[],I=[];
const {cos,sin,PI,abs,pow,max,min,hypot}=Math,TAU=PI*2;
const mix=(a,b,t)=>a+(b-a)*t,clamp=(a,l=0,h=1)=>max(l,min(h,a));
function curve(rows,x,k=1){
  if(x<=rows[0][0])return rows[0][k];
  for(let i=1;i<rows.length;i++)if(x<=rows[i][0]){
    const a=rows[i-1],b=rows[i];return mix(a[k],b[k],(x-a[0])/(b[0]-a[0]));
  }
  return rows.at(-1)[k];
}
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const plus=(a,b,t=1)=>a.map((x,i)=>x+b[i]*t);
const norm=a=>a.map(x=>x/(hypot(...a)||1));
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
const color=(rgb,k=1,w=0)=>[...rgb.map(c=>clamp(c*k,0,255)),w];
// Pool the five full-upper views, with extra weight on the single profile.
// The close-ups supply the seam and tongue tones.
const leather=colors[0].map((c,j)=>(c*3+colors[1][j]+colors[2][j]+colors[3][j]+colors[6][j])/7);
const dark=colors[7],brass=[198,186,156],rubber=[66,43,37],welt=[175,96,56];
function grid(n,m,point,paint,closed=false,wrap=false){
  const idx=V.length,N=closed?n:n+1,M=wrap?m:m+1;
  const at=(i,j)=>idx+(wrap?(j+M)%M:clamp(j,0,m))*N+(closed?(i+N)%N:clamp(i,0,n));
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){
    const p=point(i/n,j/m,i,j);
    V.push({p,c:typeof paint==='function'?paint(p,i/n,j/m):paint});
  }
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){
    const v=V[at(i,j)];
    const a=sub(V[at(i+1,j)].p,V[at(i-1,j)].p),b=sub(V[at(i,j+1)].p,V[at(i,j-1)].p);
    v.n=norm(cross(a,b));
    if(j<m&&i<n)I.push(at(i,j),at(i+1,j),at(i,j+1),at(i+1,j),at(i+1,j+1),at(i,j+1));
  }
}
function tube(path,r,col,N=10,R=5,loop=false){
  const axes=[];
  for(let j=0;j<=N;j++){
    const t=j/N,dir=norm(sub(path(min(1,t+.001)),path(max(0,t-.001))));
    const a=norm(cross(dir,abs(dir[1])<.94?[0,1,0]:[1,0,0]));
    axes.push([a,cross(a,dir)]);
  }
  grid(R,N,(u,t,i,j)=>{
    const [a,b]=axes[j];
    return plus(plus(path(t),a,cos(TAU*u)*r),b,sin(TAU*u)*r);
  },col,true,loop);
}
// Independent medial and lateral boundaries. Smooth outsole edge ridges but
// keep the heel centered to the inside of the forefoot.
function foot(t){
  const y=1079-962*t;
  const side=k=>[0,-4,4,-8,8].reduce((sum,d)=>sum+curve(plan,y+d*min(1,t*110,(1-t)*110),k),0)/5;
  const a=side(1),b=side(2);
  return [(a+b-1176)*.453,(b-a)*.453*clamp(min(t,1-t)*140)];
}
const seam=[[206,879],[250,885],[330,892],[440,897],[495,899],[565,908],[638,923],[706,934],[764,937],[830,933],[910,920],[973,904],[1033,883],[1078,864]];
const ySole=x=>curve(seam,x);
const lower=x=>ySole(x)+34;
const base=(t,z,y,inset=0)=>{
  const [center,r]=foot(t),x=206+872*t;
  return [mix(x,642,inset),y(x),center+z*r*(1-inset)];
};
function loop(u,h=1){
  if(h<1){ // The heel block ends in a straight breast at the arch.
    if(u<.43)return [h*(1-cos(PI*u/.43))*.5,1];
    if(u<.57)return [h,1-2*(u-.43)/.14];
    return [h*(1+cos(PI*(u-.57)/.43))*.5,-1];
  }
  return [(.5-.5*cos(TAU*u)),u<.5?1:-1];
}
function band(y1,y2,c,face=1,inset=0){
  grid(112,1,(u,v)=>{
    const [t,z]=loop(u,face);
    return base(t,z,v?y2:y1,inset);
  },c,true);
}
const heelEnd=(1079-816)/962;
const heelBottom=x=>974-13*pow(clamp((315-x)/110),2);
band(x=>ySole(x)-4,x=>ySole(x)+3,color(welt,1.14),1,.008);
band(x=>ySole(x)+3,x=>ySole(x)+9,color(welt));
band(x=>ySole(x)+9,x=>lower(x)-3,color(rubber,1.20));
band(x=>lower(x)-3,lower,color(rubber,.80));
band(lower,heelBottom,color([67,43,36]),heelEnd);
for(let i=0;i<5;i++)band(x=>923+i*8,x=>924+i*8,color(rubber,.78),heelEnd,.0005);
// Curved ground-facing tread and separate heel. The stitched welt stays
// level across its width and rises independently along the length.
for(const [a,b,y,c] of [[0,1,x=>ySole(x)-3,color(welt)],[heelEnd,1,lower,color(rubber,1,-1)],[0,heelEnd,heelBottom,color(rubber,1,-1)]]){
  grid(84,5,(u,v)=>base(mix(a,b,.5-.5*cos(u*PI)),v*2-1,y),c);
}
// Relief traced in outsole coordinates. Keep rubber lugs even if the live
// texture is unavailable. Coordinates are in the rotated 1000x420 crop
// whose origin lies at (809,100) in the fifth gallery image.
function pad(points,height,heel=false){
  const center=[0,1].map(i=>points.reduce((s,p)=>s+p[i],0)/points.length);
  grid(points.length,3,(_,v,i,j)=>{
    const factor=[1,1,.9,0][j];
    const u=mix(center[0],points[i][0],factor),b=mix(center[1],points[i][1],factor);
    const x=1078-(u-17)*872/962,z=(221-b)*.906;
    const y=heel?heelBottom(x):lower(x);
    return [x,y+[-1,height-2,height,height][j],z];
  },(_,u,v)=>color([72,48,41],v<.65?.56:1.18,-.9),true);
}
const blocks=[
  [90,149,134,133,181,181,163,195],[139,132,184,115,199,175,184,183],
  [190,114,245,104,249,178,221,181],[253,104,307,99,306,180,279,174],
  [315,99,379,109,352,199,324,187],[389,112,445,148,414,219,382,208],
  [449,152,489,182,470,237,433,224],[92,203,90,170,173,201,171,211],
  [96,247,94,211,169,213,174,224],[133,269,101,252,178,223,191,235],
  [171,293,137,273,189,234,205,244],[227,318,178,296,211,236,242,250],
  [289,339,234,325,266,255,298,268],[358,350,300,342,317,269,354,276],
  [428,349,365,350,378,275,413,273],[497,331,435,345,444,271,478,262]
];
for(const [a,b,c,d,e,f,g,h] of blocks){
  const cut=(u,t)=>[mix(mix(a,c,u),mix(g,e,u),t),mix(mix(b,d,u),mix(h,f,u),t)];
  for(const o of [0,.54]){
    pad([[0,0],[.46,0],[.46,.48],[.36,.61],[.46,.72],[.46,1],[0,1],[0,.72],[.1,.61],[0,.48]].map(([u,t])=>cut(u+o,t)),8);
  }
}
for(const [a,b] of [[203,205],[249,219],[282,201],[303,236],[339,224],[376,247],[422,247]]){
  pad(Array.from({length:16},(_,i)=>{
    const t=TAU*i/16,r=i%4===0?22:i%2?17:11;
    return [a+r*cos(t),b+r*sin(t)];
  }),8);
}
for(const [a,b] of [[754,169],[797,165],[841,166],[884,175],[921,201],[938,241],[923,282],[890,309],[848,320],[803,324],[760,324]]){
  pad(Array.from({length:8},(_,i)=>[a+5*cos(i*PI/4),b+5*sin(i*PI/4)]),3,true);
}
// Recessed stitching follows the different lengths of the two edges.
for(let j=0;j<136;j++){
  const path=u=>{
    const [t,z]=loop((j+.65*u)/136);
    const p=base(t,z,lower,.044);p[1]=lower(p[0])+1.5;
    return p;
  };
  if(path(.5)[0]>465)tube(path,2,color([192,139,107]),1,4);
}
for(let j=0;j<130;j++){
  const path=u=>{const [t,z]=loop((j+.72*u)/130);return base(t,z,x=>ySole(x)-4,.019);};
  tube(path,1.8,color([232,199,156]),1,4);
}
// The perimeter of each upper ring follows the side outline from its
// padded collar through the instep, toe bump and sole line.
const rows=[
 [252,522,430,482,101,0],[249,531,473,506,103,0],[249,549,522,549,102,0],
 [251,565,569,586,99,0],[250,589,616,624,97,.01],[246,634,649,666,98,.04],
 [239,684,675,696,99,.10],[233,731,700,720,103,.2],[229,769,720,741,105,.34],
 ...instep.slice(7).map(([x,y],i)=>[max(211,224-i*2),x,742+i*11,y,110+5*i,[.49,.59,.66,.72,.78,.84,.88,.91,.94][i]]),
 [211,1048,844,848,150,.95],[214,1049,858,859,151,.98],[221,1045,870,868,151,1],[228,1039,878,876,150,1]
];
const end=rows.length-1;
function ring(level,theta){
  const j=clamp(Math.floor(level),0,end-1),f=level-j;
  const [back,toe,y0,y1,wide,blend]=rows[j].map((x,k)=>mix(x,rows[j+1][k],f));
  const t=.5+.5*cos(theta),x=mix(back,toe,t);
  const [center,r]=foot(t);
  const sign=sin(theta)>=0?1:-1;
  const c=mix(-22+6*t,center,blend);
  const z=c+sign*mix(wide*pow(abs(sin(theta)),.88),r*(.9+.055*sin(PI*blend)),blend);
  const drop=clamp((level-7)/5)*clamp((end-level)/5)*clamp((x-450)/300);
  const crown=drop*pow(abs(sin(theta)),2.25)*46;
  const y=mix(mix(y0,y1,t*t)+crown,ySole(x)+1,clamp((level-(end-4))/4));
  const dip=clamp(1-abs(theta)/.42)*clamp((8.8-level)/.5);
  return [x-(dip*9),y-8*pow(dip,2)*clamp(1-level),z];
}
const skin=(u,v)=>ring(v*end,(2*u-1)*PI);
grid(100,end*2,skin,([x,y,z],u,v)=>{
  const theta=abs((2*u-1)*PI),tongue=theta<.43&&v*end<8.6;
  const weight=.98*clamp((theta-(v*end<8?.83:.58))/.25)*clamp((3.13-theta)/.42)*clamp((ySole(x)-y-6)/17)*clamp(v*22);
  return color(tongue?dark:leather,(1.12-.24*clamp((v-.77)/.24))*(x>856?1.15:1),weight);
},true);
// Rolled collar, open well and progressively darker lining.
function inside(a,t){
  const [x,y,z]=ring(0,a);
  return [mix(x,388,.045+t*.23),y+192*t,mix(z,-22,.055+t*.28)];
}
grid(64,1,(u,v)=>v?inside((2*u-1)*PI,0):skin(u,0),color([169,97,57]),true);
grid(64,4,(u,t)=>inside((2*u-1)*PI,t),(_,u,t)=>color([104,58,37],1-.89*t),true);
grid(64,1,(u,t)=>t?[386,680,-22]:inside((2*u-1)*PI,1),color([16,9,8]),true);
tube(t=>skin(t,0),2.6,color([121,70,50]),64,5,true);
for(const lev of [.32,1.44]){
  tube(t=>ring(lev,mix(-PI,PI,t)),1.35,color([52,28,24]),64,4,true);
}
// Cap toe stitching wraps over the top. Heel strip and its two seams.
for(const x0 of [834,844,864,873]){
  tube(t=>{
    const a=(2*t-1)*Math.acos(2*(x0-228)/(1039-228)-1);
    let lo=7,hi=end;
    for(let j=0;j<13;j++){
      const k=(lo+hi)*.5;
      if(ring(k,a)[0]<x0+13*(1-(k-9)/12))lo=k;else hi=k;
    }
    return ring(hi,a);
  },1.8,color([64,34,29]),130,4);
}
for(const s of [-1,1]){
  tube(t=>ring(t*end,(PI-.093)*s),1.7,color([74,37,28]),32,4);
  tube(t=>ring(t*end,(PI-.070)*s),1.1,color([181,120,78]),32,4);
  tube(t=>ring(t*8.55,.42*s),2.6,color(dark,.7),24,5);
}
// Tongue projects above the collar and sits behind seven crossed laces.
grid(20,6,(u,v)=>{
  const a=(u-.5)*.96,[x,y,z]=ring(0,a);
  return [x-(1-v)*29,y-(1-v)*(27+15*sin(PI*u)),z];
},color(leather,1.09));
const laceLevels=[.87,2.23,3.48,4.56,5.72,6.85,7.98];
for(const [index,level] of laceLevels.entries()){
  for(const side of [1,-1]){
    const a=side*.61,pt=ring(level,a);
    const tangent=norm(sub(ring(level,a+.02),ring(level,a-.02)));
    const down=norm(sub(ring(level+.05,a),ring(level-.05,a)));
    let normal=norm(cross(tangent,down));if(normal[0]<0)normal=normal.map(x=>-x);
    const up=cross(normal,tangent);
    const center=plus(pt,normal,2);
    const circle=(u,r,d)=>plus(plus(plus(center,normal,d),tangent,cos(TAU*u)*r),up,sin(TAU*u)*r);
    grid(14,6,(u,v)=>circle(u,10+2.4*cos(TAU*v),2.7*sin(TAU*v)),color(brass,1.28),true,true);
    if(index<3){
      grid(14,4,(u,v)=>circle(u,[6,6,12,11,0][Math.round(v*4)],v*14),color(brass,1.18),true);
    }else grid(14,1,(u,v)=>circle(u,10*v,1),color([26,15,12]),true);
    if(index===laceLevels.length-1&&side===-1)continue;
    const other=laceLevels[index+1]??level;
    const cord=t=>{
      const at=mix(level,other,t),theta=side*.61*(1-2*t);
      const p=ring(at,theta);
      const height=5+sin(PI*t)*(side>0?12:17);
      return [p[0]+height*.77,p[1]-height*clamp((at-1)/5)*.67,p[2]];
    };
    tube(cord,5.2,color([39,28,27]),16,6);
  }
}
// Panel edges are traced on the loft, so the stitching remains present
// when a host does not permit in-memory surface reads.
for(const sign of [-1,1]){
  for(const profile of [
    [[0,3],[3,2.98],[5,2.92],[7,2.75],[8,2.51],[9,2.17],[10,1.97],[12,1.92],[15,1.97],[end,1.92]],
    [[8.6,.43],[9.55,.79],[10.3,1.04],[11.2,1.18],[12.5,1.38],[15,1.53],[end,1.66]]
  ]){
    const line=t=>{
      const v=mix(profile[0][0],profile.at(-1)[0],t);
      return ring(v,curve(profile,v)*sign);
    };
    tube(line,3.1,color(colors[5],.82),36,5);
    for(let j=0;j<28;j++)tube(t=>plus(line((j+t*.52)/28),[0,-1,3*sign]),1.2,color([212,158,123]),1,4);
  }
}
// 14 bytes per vertex. Coordinates use quarter pixels, normals use signed
// normalized bytes and a signed material weight selects profile or outsole.
const count=V.length;
if(count>=65535)throw Error('Too many vertices');
const bin=Buffer.alloc(8+count*14+I.length*2);
bin.writeUInt32LE(count,0);bin.writeUInt32LE(I.length,4);
for(let j=0;j<count;j++){
  const {p,n,c}=V[j],at=8+j*14;
  for(let k=0;k<3;k++){
    bin.writeInt16LE(Math.round(p[k]*4),at+k*2);
    bin.writeInt8(Math.round(n[k]*127),at+6+k);
    bin.writeUInt8(Math.round(c[k]),at+9+k);
  }
  bin.writeInt8(Math.round(127*c[3]),at+12);
}
I.forEach((idx,j)=>bin.writeUInt16LE(idx,8+count*14+j*2));
fs.writeFileSync(new URL('../dist/assets/iron.bin',import.meta.url),bin);
console.log({vertices:count,triangles:I.length/3,bytes:bin.length});
