// Replays the v21 reference mapping for diagnostics only. Snapshot from ac74180.
// Reproject the round last into the variant's OWN original photographs.
// Side coordinates use native gallery units, while the tread coordinates
// are in the same 640-unit virtual square as the shared sampling code.
import {taper,heelAt,backstayArc} from './iron-heel.js?v=17';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function projectRound(frame,v,a,x,y,z,aux,rear,front){
  const {len,left,span,top,origin,heelBand,mounts}=frame;
  const t=v[a+9],j=a/4;
  if(t<0){
    v[a+10]=(origin+z*span/872)*640/1200;
    v[a+11]=(top+(1078-x)*span/872)*640/1200;
    return;
  }
  const X=left+(x-206)*len/872,Y=(frame.floor??974)+(y-974)*len/872;
  // Lift the toe color from within the vamp, away from its white margin.
  const tip=taper(755,836,X)*(1-taper(818,887,Y))*(1-taper(73,137,Math.abs(z-12)));
  v[a+10]=Math.min(910,X-168-11*tip);
  v[a+11]=Y-392+tip*22;
  // At grazing incidence keep the tint, but do not extrude the
  // side photograph's specular highlight across the whole vamp.
  if(t>0){
    const crown=(1-taper(30,169,Math.abs(z-12)))*(1-taper(806,899,Y));
    const ramp=taper(754,787,X)*(1-taper(915,977,X));
    const shine=ramp*(1-taper(848,924,Y));
    // Fade the side illumination before the modeled facing takes over,
    // while keeping the light stitches directly below the fold.
    const flap=taper(630,748,X)*(1-taper(766,812,X))*(1-taper(795,825,Y));
    v[a+9]*=1-.63*flap;
    v[a+9]*=(1-crown*taper(687,768,X)*(.94-.15*taper(840,968,X)))*(1-.68*shine);
  }
  if(t>0&&Y<789&&X>455&&X<766){
    let gap=100;
    for(const [cx,cy] of mounts)gap=Math.min(gap,Math.hypot(X-cx,Y-cy));
    v[a+9]*=taper(20,33,gap);
  }
  if(X<413){
    // The paired view shows one edge. Project the same flared edge used
    // by the mesh and keep the stitch width stable as the panel opens.
    let n=1;
    while(n<heelBand.length-1&&heelBand[n][0]<Y)n++;
    const p=heelBand[n-1],q=heelBand[n],k=clamp((Y-p[0])/(q[0]-p[0]),0,1);
    const h=heelAt(y),shift=Math.abs(z-h.center);
    const radius=h.width*(1-.063*taper(832,883,y)),arc=backstayArc(y);
    const inside=radius*Math.sin(arc/radius)-shift;
    const offset=inside>18?16.56+13*Math.tanh((inside-18)/15):.92*inside;
    const u=p[1]+k*(q[1]-p[1])-10+offset-(1-taper(594,743,Y))*(frame.vamp?8:4);
    const row=p[2]+k*(q[2]-p[2]);
    const spread=arc-35;
    rear[j]=aux*(1-taper(51+.68*spread,94+.47*spread,shift))*taper(495,515,Y)*(1-taper(873,897,Y));
    // At the center of the fan the photo is almost tangent to the
    // surface. A single stretched texel would read as horizontal ribs.
    // Retain the crossing thread and let the fitted hide show elsewhere.
    const crossing=1-taper(3,12,Math.abs(row-(frame.vamp?704:712)));
    const core=taper(15,35,inside)*(1-crossing);
    rear[j]*=1-core*.94;
    rear[j+1]=clamp((u-550)*320/330,0,318);
    rear[j+2]=clamp((row-360)*640/660,0,638);
    v[a+9]*=(1-rear[j])*(1-core);
  }else if(X>785&&frame.vamp){
    // Register a clean patch from the same SKU. The other angles may
    // show different lacing and the next shoe in the pair.
    const [cx,cy,rx,ry]=frame.vamp;
    const u=(z-15)/145,v=clamp(.72*taper(778,1052,X)+.28*(Y-786)/101,0,1);
    front[j]=.76*taper(775,872,X)*(1-taper(.34,.95,Math.abs(u)))*(1-taper(843,891,Y))*taper(.04,.47,t);
    front[j+1]=clamp(cx+rx*u-483,1,366);
    front[j+2]=clamp(cy+ry*(2*v-1)-410,1,554);
  }else if(X>785){
    // A broad feathered portion of the plain toe in the upper quarter.
    // Do not bring the loose edge of the quarter or the welt over the toe.
    const along=taper(781,999,X),lateral=(z-15)/145;
    const u=560+198*along+101*lateral;
    const floor=925-.0017*(u-682)**2;
    const ceiling=779+.0019*(u-747)**2;
    const f=clamp(.34+.23*along+.003*(Y-841),.1,.91);
    front[j]=.72*taper(777,870,X)*(1-taper(.36,.92,Math.abs(lateral)))*(1-taper(854,893,Y))*taper(.04,.47,t);
    front[j+1]=clamp(u-483,1,366);
    front[j+2]=clamp(ceiling+f*(floor-ceiling)-410,1,554);
  }
}
// A common chart for one upright, toe-up outsole on a studio background.
// Coordinates in a chart refer to the whole photo, in 1200px units.
import {trace} from './outline.js';

export function outsoleMap(pixels,size){
  if(!Number.isInteger(size)||size>2400||size<128||pixels.length!==4*size*size)
    throw Error('Invalid outsole photograph');
  const rows=trace({pixels,size},'sole');
  const scale=size/1200,pad=Math.ceil(6*scale);
  // Studio shadows beside a dark arch can pass the silhouette threshold.
  // Walk only through edge-connected neutral gray, and require a sharp
  // drop into darker rubber. Never key out a pale stitch inside the sole.
  function rubberEdge(y,x,step,span){
    const start=4*(y*size+x);
    const limit=Math.min(Math.ceil(22*scale),Math.floor(span*.16));
    for(let d=0;d<limit;d++){
      const i=start+4*d*step;
      const lo=Math.min(pixels[i],pixels[i+1],pixels[i+2]);
      if(lo<125){
        return pixels[start+1]-pixels[i+1]>34?x+d*step:x;
      }
      if(Math.max(pixels[i],pixels[i+1],pixels[i+2])-lo>24)return x;
    }
    return x;
  }
  for(const row of rows){
    const [y,l,r]=row;
    row[1]=rubberEdge(y,l,1,r-l);
    row[2]=rubberEdge(y,r,-1,r-l);
  }
  const left=Math.max(0,Math.min(...rows.map(r=>r[1]))-pad);
  const right=Math.min(size-1,Math.max(...rows.map(r=>r[2]))+pad);
  const width=right+1-left,height=rows.length,top=rows[0][0];
  const data=new Uint8ClampedArray(4*width*height);
  // Extend edge colors *before* minification. An interior white stitch
  // must stay white, while even a wide filter cannot pick up the backdrop.
  for(const [y,l,r] of rows){
    const trim=Math.min(Math.ceil(scale*2),(r-l)>>1);
    for(let x=0,j=4*width*(y-top);x<width;x++,j+=4){
      const k=4*(size*y+Math.min(r-trim,Math.max(l+trim,left+x)));
      data[j]=pixels[k];data[j+1]=pixels[k+1];data[j+2]=pixels[k+2];data[j+3]=255;
    }
  }
  return {rows,data,width,height,left,top,scale};
}
