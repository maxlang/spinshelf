// Estimate just the outsole. The scan supplies its outline, and a matching
// side view supplies the rise at the toe, arch and heel. No logo detection,
// fixed heel length, stitching template, or dimensions specific to a SKU.
import {trace} from './outline.js';

export function contactProfile(image){
  const columns=trace(image,'side'),{pixels,size}=image;
  // Ignore detached cast shadows below the arch. At a given x, the boot
  // occupies a deeper continuous run than the shadow on the floor.
  const lower=columns.map(([x,top,bottom])=>{
    let best=0,run=0,last=bottom,gap=0;
    for(let y=top;y<=bottom;y++){
      const p=4*(y*size+x),r=pixels[p],g=pixels[p+1],b=pixels[p+2];
      if(pixels[p+3]>150&&(g<169||Math.max(r,g,b)-Math.min(r,g,b)>20)){
        run+=1+gap;gap=0;
        if(run>best||run>.032*size){best=run;last=y;}
      }else if(++gap>.004*size){run=0;gap=0;}
    }
    return last;
  });
  const n=lower.length,ground=lower.slice().sort((a,b)=>a-b)[Math.floor(n*.98)];
  if(lower.slice(Math.floor(n*.05),Math.floor(n*.93)).filter(y=>ground-y>.24*n).length>n*.02)
    throw Error('Side view does not show a continuous sole');
  return fraction=>{
    const x=Math.round(Math.min(.956,Math.max(.018,1-fraction))*(n-1));
    const r=Math.max(2,Math.floor(n*.013));
    const median=lower.slice(x-r,x+r+1).sort((a,b)=>a-b)[r];
    return Math.max(-.17,Math.min(.01,(median-ground)/n));
  };
}

export function fitOutsole(map,profile){
  const {rows,scale}=map,span=rows.length-1;
  const middle=rows.map(([,l,r])=>.5*(l+r)).sort((a,b)=>a-b)[span>>1];
  const points=[],triangles=[],stations=[];
  // Uniform arc parameter adds extra samples near the rounded ends.
  let last=-1;
  for(let i=0;i<=180;i++){
    const row=Math.round(span*(.5-.5*Math.cos(Math.PI*i/180)));
    if(row===last)continue;
    last=row;
    const s=row/span;
    const [y,l,r]=rows[row],radius=Math.min(row,span-row,Math.round(span*.004));
    let left=0,right=0;
    for(let j=-radius;j<=radius;j++){left+=rows[row+j][1];right+=rows[row+j][2];}
    const center=(l+r)*.5;
    const a=radius?left/(2*radius+1):center,b=radius?right/(2*radius+1):center;
    stations.push({s,y,a,b,height:profile(s)});
  }
  // A floor shadow can join the rubber at grazing angles. Outside the
  // heel breast, constrain changes in slope and soften the contact curve.
  for(let k=1;k<stations.length;k++){
    const a=stations[k-1],b=stations[k];
    const d=(b.s-a.s)*(b.s>.64&&b.s<.84?4:.39);
    b.height=Math.min(a.height+d,Math.max(a.height-d,b.height));
  }
  const heights=stations.map(p=>p.height);
  for(const p of stations){
    const radius=p.s>.68&&p.s<.83?.018:.045;
    let sum=0,value=0;
    for(const [j,q] of stations.entries()){
      const weight=Math.max(0,1-Math.abs(p.s-q.s)/radius)**2;
      sum+=weight;value+=heights[j]*weight;
    }
    p.height=value/sum;
  }
  const length=1.58,coords=x=>x/scale*640/1200;
  for(let i=0;i<stations.length;i++){
    const {s,y,a,b,height}=stations[i];
    const lo=stations[Math.max(0,i-1)],hi=stations[Math.min(stations.length-1,i+1)];
    const slope=(hi.height-lo.height)/(hi.s-lo.s),ny=1/Math.hypot(1,slope);
    for(let j=0;j<=6;j++){
      const x=a+(b-a)*j/6;
      points.push(length*(s-.5),length*height,length*(x-middle)/span,
        -slope*ny,ny,0,85,75,65,-1,coords(x+.5),coords(y+.5));
      if(i&&j){
        const p=i*7+j;
        triangles.push(p-8,p-7,p,p,p-1,p-8);
      }
    }
  }
  const v=new Float32Array(points),blank=new Float32Array(v.length/4);
  return {outsole:true,fitted:true,textures:[null,map,null,null],frontUV:blank,rear:blank,
    mesh:{rx:length,v,i:new Uint16Array(triangles)},stations,middle,span};
}
