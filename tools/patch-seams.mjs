import {traceThread} from './patch-metrics.mjs';

// Trace once in original BACK-QUARTER gallery pixels. Anchors follow the
// photographed line, independent of the rendered mesh. Do not assume a
// second SKU shares the placement just because it shares a template.
export const traces={
  '3343':{
    collar:[[620,507],[730,514]],
    stay:[[738,502],[741,536],[743,602],[755,659],[769,706],[776,742],[775,796],[766,839],[745,878]],
    crossing:[[603,771],[657,740],[703,722],[748,710],[799,699]]
  },
  '3340':{
    collar:[[620,507],[726,516]],
    stay:[[738,502],[741,536],[743,602],[755,659],[769,706],[776,742],[775,796],[766,839],[745,878]],
    crossing:[[604,763],[657,733],[703,716],[748,705],[795,697]]
  },
  '3345':{
    collar:[[650,521],[748,525]],
    stay:[[760,511],[762,538],[766,607],[777,660],[790,717],[798,744],[797,802],[787,841],[766,877]],
    crossing:[[626,774],[676,750],[731,731],[782,717],[821,711]]
  },
  '8111':{
    collar:[[628,496],[762,484]],
    stay:[[780,479],[778,547],[775,629],[768,675],[757,697]],
    crossing:[[611,745],[666,728],[718,714],[746,702],[760,690]]
  }
};
function sample(knots,{x0,y0,left,top,sx,sy},horizontal){
  const line=knots.map(([x,y])=>[x0+(x-left)*sx,y0+(y-top)*sy]);
  const axis=horizontal?0:1,points=[];
  let i=1;
  for(let t=line[0][axis];t<=line.at(-1)[axis];t+=8){
    while(line[i][axis]<t)i++;
    const a=line[i-1],b=line[i],u=(t-a[axis])/(b[axis]-a[axis]);
    points.push(a.map((v,k)=>Math.round(v+(b[k]-v)*u)));
  }
  return points;
}
export function seamChecks(sku,photo,render,n,origin,policy){
  if(!traces[sku])return [];
  return Object.entries(traces[sku]).map(([key,knots])=>{
    const horizontal=key!=='stay';
    const points=sample(knots,origin,horizontal);
    return {key,...traceThread(photo,render,n,points,
      {horizontal,pair:!horizontal,radius:horizontal?12:27},policy)};
  });
}
