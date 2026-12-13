import {inset} from '../dist/black-quarter.js';
// Black Prairie, photo #4. Centers of the visible cream dashes, in the
// uncropped 1200px reference. Never derive these from the release UVs.
export const quarterStitches=[
  [319,794],[329,790],[338,789],[349,788],[361,787],[371,786],[383,787],
  [393,788],[404,789],[415,792],[425,797],[435,804],[444,812],[454,823],
  [462,835],[470,848],[477,860],[486,873],[493,885]
];
const percentile=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.floor((a.length-1)*p)];
const round=v=>Math.round(v*100)/100;
const tolerance=3;

// Sweep across the row normal at each station. A tangent window spans a
// single dash and its gaps. Search well beyond the tolerance so a shifted
// row is measured rather than silently snapped back to the expected path.
function scan(rgba,n,x,y,tx,ty,radius){
  const energy=[],bands=[];
  for(let d=-radius-11;d<=radius+11;d++){
    const row=[];
    for(let u=-5;u<=5;u++){
      const i=Math.round(x+tx*u-ty*d),j=Math.round(y+ty*u+tx*d);
      if(i<0||j<0||i>=n||j>=n)return null;
      const k=(j*n+i)*4;
      if(rgba[k+3]<200)return null;
      row.push(.2126*rgba[k]+.7152*rgba[k+1]+.0722*rgba[k+2]);
    }
    energy.push(row.reduce((sum,v)=>sum+Math.max(0,v-110),0));
    bands.push(row);
  }
  let center=11;
  for(let i=12;i<energy.length-11;i++)if(energy[i]>energy[center])center=i;
  if(energy[center]<90)return null;
  let mass=0,moment=0;
  for(let i=center-2;i<=center+2;i++){mass+=energy[i];moment+=energy[i]*(i-radius-11);}
  const flank=[];
  for(let i=5;i<=11;i++)flank.push(...bands[center-i],...bands[center+i]);
  return {offset:moment/mass,mass,highlight:percentile(flank,.95)};
}

// Offset is measured in 1024-frame pixels. Compare leather at each row's
// own center, so a displaced white dash cannot itself count as a ridge.
export function checkStitches(photo,render,n,points){
  const stations=points.map(([x,y],i)=>{
    const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);
    if(!(l>0))throw Error('Duplicate quarter landmarks');
    const ref=scan(photo,n,x,y,dx/l,dy/l,4),test=scan(render,n,x,y,dx/l,dy/l,22);
    const observed=!!ref&&Math.abs(ref.offset)<=2.5;
    const error=observed&&test?Math.abs(test.offset-ref.offset):null;
    const excess=observed&&test?Math.max(0,test.highlight-ref.highlight):null;
    const aligned=error!==null&&error<=tolerance&&test.mass>=.32*ref.mass;
    const flare=excess!==null&&excess>30;
    return {x:Math.round(x),y:Math.round(y),observed,aligned,flare,
      error:error===null?null:round(error),excess:excess===null?null:round(excess)};
  });
  const total=stations.length,visible=stations.filter(p=>p.observed).length;
  const aligned=stations.filter(p=>p.aligned).length,flares=stations.filter(p=>p.flare).length;
  const errors=stations.map(p=>p.error).filter(e=>e!==null);
  const max=errors.length===total?Math.max(...errors):null;
  return {total,visible,aligned,tolerance,flares,max,flagged:!total||aligned!==total||flares>0,stations};
}
export function checkQuarter(photo,render,n,{x0,y0,left,top,sx,sy}){
  if(n!==1024)throw Error('Review the Black Prairie stitch scale');
  const points=quarterStitches.map(([x,y])=>[x0+(x-left+.5)*sx-.5,y0+(y-top+.5)*sy-.5]);
  return checkStitches(photo,render,n,points);
}

export function stitchPositions({mesh:{v,i},rear}){
  const triangles=[];
  for(let k=0;k<i.length;k+=3){
    const tri=Array.from(i.subarray(k,k+3));
    if(!tri.some(j=>rear[3*j]>0&&rear[3*j+2]>640))continue;
    // No interpolation from the other side or the heel atlas island.
    for(const j of tri){
      if(v[12*j+2]<=0||v[12*j+9]<0||v[12*j+9]>1)throw Error('Quarter crossed to another material');
      if(rear[3*j+1]<1||rear[3*j+1]>=inset.w-1)throw Error('Quarter U crossed the crop');
      if(rear[3*j+2]<641||rear[3*j+2]>=640+inset.h-1)throw Error('Quarter V crossed the crop');
    }
    triangles.push(tri.map(j=>[rear[3*j+1]+inset.x,rear[3*j+2]-640+inset.y,rear[3*j],j]));
  }
  // Intersect the gallery landmarks with the actual mesh in UV space.
  // A visible dash must have one surface, with a dominant photo weight.
  return quarterStitches.map(([x,y])=>{
    const xyz=[];
    for(const [a,b,c] of triangles){
      const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1];
      const det=dx*ey-dy*ex;
      if(Math.abs(det)<1e-6)continue;
      const u=((x-a[0])*ey-(y-a[1])*ex)/det,t=(dx*(y-a[1])-dy*(x-a[0]))/det,w=1-u-t;
      if(Math.min(u,t,w)<0||w*a[2]+u*b[2]+t*c[2]<.85)continue;
      xyz.push([0,1,2].map(d=>550*(w*v[12*a[3]+d]+u*v[12*b[3]+d]+t*v[12*c[3]+d])));
    }
    if(xyz.length!==1)throw Error('Expected one upper at '+x+', '+y+', found '+xyz.length);
    return xyz[0];
  });
}

// Independent of the object's displayed image. Project the same material
// points through nearby cameras, then look for actual thread in the pixels.
export function checkTurn(rgba,n,locations,yaw,pitch,frame){
  const c=Math.cos(yaw),s=Math.sin(yaw),ct=Math.cos(pitch),st=Math.sin(pitch);
  const points=locations.map(([x,y,z])=>{
    const d=c*z-s*x;
    const mag=frame.scale/(1+.059*s*s)/(550-.177*(d*ct-y*st));
    return [(n-1)/2+frame.x+mag*(c*x+s*z),(n-1)/2+frame.y+mag*(ct*y+st*d)];
  });
  const offsets=points.map(([x,y],i)=>{
    const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);
    const hit=l>0&&scan(rgba,n,x,y,dx/l,dy/l,4);
    return hit?round(Math.abs(hit.offset)):null;
  });
  const tracked=offsets.filter(d=>d!==null&&d<=tolerance).length;
  return {yaw,pitch,tracked,offsets,flagged:tracked!==quarterStitches.length};
}
