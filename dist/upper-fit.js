import {taper} from './iron-heel.js?v=17';
// The lower facing rolls over the vamp. Keep the free lip at the tongue.
// The outside corner returns to the pale thread in each side photograph.
const offsets={
  '3345':[0,0],
  '3340':[13,0],
  '3343':[14,-6]
};
export function fitCut(shape,p,f,a,sign,fold){
  const offset=offsets[shape.sku];
  if(!offset)return p;
  const w=f*taper(.46,.99,a);
  p[0]+=w*offset[0];p[1]+=w*offset[1];
  if(shape.sku!=='3345'){
    p[1]+=f*(3-2*taper(.5,.79,a));
    if(sign<0)p[2]+=f*taper(.48,.84,a)*4;
  }
  // Follow the shoulder between the last eyelet and the folded edge.
  const support=taper(.025,.34,f)*(1-taper(.59,.975,f));
  const rise=taper(.56,.83,a)*support;
  const black=shape.sku==='3345';
  p[2]+=sign*rise*(black?(sign>0?4:1):(sign>0?8:5));
  p[1]-=rise*(black?1:3);
  if(black&&sign>0)p[2]-=2.8*taper(.68,.93,f)*taper(.52,.73,a)*(1-taper(.82,.98,a));
  // On 3345 the far cut ends higher and farther toward the heel.
  // Ease the corner back to the first stitch without moving the tongue.
  if(black&&sign>0){
    const corner=f*taper(.36,.75,a);
    p[0]-=17*corner;
    p[1]-=8*corner;
    p[2]-=3*corner;
  }
  // Tuck the flesh side inside the shell before the pale seam.
  const tuck=fold*taper(.60,.85,a);
  p[2]-=sign*tuck*1.28;
  p[0]-=tuck*.6;
  return p;
}

// Offline only. Match the ring sampling in iron-build. Black Prairie
// has 28 extra samples in the throat, outside the smoothing band.
// Relax a broad shoulder while anchoring the boundary to the original
// last, then diffuse the narrow bulge below it. The opening, hardware,
// heel, toe and welt retain their independent constraints.
export function fitUpper(shape,n,m,sample){
  if(!shape?.facing||!offsets[shape.sku])return sample;
  const raw=Array.from({length:m+1},(_,r)=>Array.from({length:n},(_,i)=>sample(i/n,r/m,i)));
  const active=[];
  for(let r=1;r<m;r++)for(let i=1;i<n-1;i++){
    const p=raw[r][i],[x,y,z]=p;
    const bed=taper(13,21,r)*(1-taper(52,67,r))*taper(388,508,x)*(1-taper(850,941,x));
    if(!bed)continue;
    const angle=Math.abs(i-n/2);
    const near=Math.max(0,angle-(n-140)/2);
    const band=taper(7,14,near);
    const w=bed*(.26+.74*band);
    const outer=bed*taper(723,794,y)*(1-taper(621,789,x))*taper(72,102,Math.abs(z));
    active.push({r,i,w,outer,p});
  }
  const shoulderPasses=26,sidePasses=84;
  let points=raw;
  for(let k=0;k<shoulderPasses+sidePasses;k++){
    const next=points.map(line=>line.slice());
    for(const {i,r,w,outer,p} of active){
      const a=points[r],b=points[r-1][i],c=points[r+1][i];
      if(k>=shoulderPasses&&!outer)continue;
      const start=k<shoulderPasses?p:a[i],gain=k<shoulderPasses?w:outer;
      next[r][i]=start.map((v,j)=>v+gain*(.45*a[i][j]+.215*(b[j]+c[j])+.06*(a[i-1][j]+a[i+1][j])-v));
    }
    points=next;
  }
  // Bring the vamp up to the fold. Match the two sides separately
  // because the sole profile places the instep off center.
  for(const {r,i} of active){
    const p=points[r][i],[x,y,z]=p;
    const reach=taper(626,765,x)*(1-taper(794,925,x));
    const zz=Math.abs(z);
    if(shape.sku==='3345'){
      p[1]-=reach*taper(18,25,r)*(1-taper(28,39,r))*(1-taper(49,101,zz))*6;
      continue;
    }
    const c=shape.sku==='3343'?1:0;
    const q=reach*taper(20,28,r)*(1-taper(792,878,y));
    const shoulder=taper(-75,88,z);
    const bell=1-taper(39,115,zz);
    const lift=(10+4*bell)*(1-shoulder)+(1+10*bell)*shoulder;
    p[1]-=q*(lift+0.8*c);
    p[2]+=q*(-8+8*shoulder-1.4*c*(1-shoulder));
  }
  // Bridge the throat across the last lace. The old ring order
  // doubled back before emerging under the free lips.
  for(let i=1;i<n-1;i++){
    const a=points[21][i],b=points[29][i];
    const w=1-taper(44,82,Math.abs(a[2]));
    if(!w)continue;
    for(let j=22;j<29;j++){
      const t=(j-21)/8,p=points[j][i];
      p[0]+=w*(a[0]+t*(b[0]-a[0])-p[0]);
      p[1]+=w*(a[1]+t*(b[1]-a[1])+1.4*Math.sin(t*Math.PI)-p[1]);
    }
  }
  return (_,t,i,j)=>points[j][i];
}
