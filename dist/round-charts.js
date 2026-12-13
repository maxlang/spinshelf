// Reproject the round last into the variant's OWN original photographs.
// Side coordinates use native gallery units, while the tread coordinates
// are in the same 640-unit virtual square as the shared sampling code.
import {taper,heelAt,backstayArc} from './iron-heel.js?v=17';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Per-SKU measurements in 1200px gallery coordinates. In the side
// view, rim and collar are the lip and its stitch at x=320, sideThread
// is the light thread at x=300. In the back quarter, topThread is the
// collar stitch at x=710, cross is the light thread at the panel edge,
// and edge holds outer stay x positions every 20px from y=500 to 880.
const profiles={
  '3343':{rim:481,collar:510,topThread:515,cross:715,sideThread:729,
    edge:[733,733,734,734,735,738,741,745,749,753,755,760,762,761,759,758,756,751,745,739]},
  '3340':{rim:478,collar:508,topThread:516,cross:706,sideThread:717,
    edge:[726,726,725,725,726,729,733,737,742,745,748,752,755,755,754,753,749,745,739,730]},
  '3345':{rim:503,collar:531,topThread:528,cross:723,sideThread:738,wrap:6,
    edge:[751,751,751,752,754,757,760,764,768,773,776,779,785,787,786,782,779,774,767,760]}
};
function edgeAt(profile,row){
  const t=clamp((row-500)/20,0,profile.edge.length-1),n=Math.floor(t);
  return profile.edge[n]+(t-n)*((profile.edge[n+1]??profile.edge[n])-profile.edge[n]);
}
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
    // At the wide heel, a pixel measured across the boot spans more
    // than one pixel of curved leather. Unroll the panel locally so the
    // two stitch tracks stay the same width down to the welt.
    const inset=radius*Math.sin(arc/radius)-shift;
    const fan=taper(657,831,y);
    const inside=(inset-4*fan)*(1+fan*(1/Math.cos(arc/radius)-1));
    const profile=profiles[frame.sku];
    const spread=arc-35;
    const rim=profile?.rim??504;
    const collar=profile?1-taper(profile.collar+9,profile.collar+49,Y):0;
    const limit=7+3*collar;
    const offset=inside>18?17+limit*Math.tanh((inside-18)/limit):.945*inside;
    const baseRow=p[2]+k*(q[2]-p[2]);
    const edge=profile?edgeAt(profile,baseRow):p[1]+k*(q[1]-p[1])-10;
    // Above the shaft, continue the upper row around the curved corner,
    // matching the height in both photographs before feathering them.
    // In the Black Prairie exposure the bright thread turns farther
    // around the heel. Move both edges together over the whole bend.
    const wrap=profile?.wrap?profile.wrap*(1-taper(15,110,Math.abs(Y-715))):0;
    const u=edge+offset+wrap-.51*collar*Math.max(0,X-277);
    const topRow=profile?profile.topThread+.055*(u-710)+(Y-profile.collar):baseRow;
    const row=baseRow+collar*(topRow-baseRow);
    // Preserve the original crossing on an uncalibrated last until
    // matching side coordinates have been measured for that exposure.
    const fade=profile?1:taper(3,12,Math.abs(row-(frame.vamp?704:712)));
    const core=taper(17,29,inside)*fade;
    const across=1-taper(51+.68*spread,94+.47*spread,shift);
    rear[j]=aux*across*taper(rim-3,rim+5,Y)*(1-taper(873,897,Y));
    rear[j]*=1-core*.94*(1-collar);
    rear[j+1]=clamp((u-550)*320/330,0,318);
    rear[j+2]=clamp((row-360)*640/660,0,638);
    v[a+9]*=(1-rear[j]*(1-collar))*(1-core);
    if(profile&&aux){
      v[a+11]-=collar*.099*(X-320)*(1-taper(321,354,X));
      // Across the middle of the broad heel panel, the quarter view
      // foreshortens the light thread into a bright strip. Carry the
      // corresponding stitches from the same boot's side view across it.
      const gap=row-profile.cross+.21*clamp(inside,-30,36);
      if(inside>4&&Math.abs(gap)<60){
        const dx=z-h.center;
        v[a+10]=300+dx-168;
        v[a+11]=profile.sideThread+.346*dx+.00096*dx*dx+gap-392;
        v[a+9]=core*(1-taper(9,27,Math.abs(gap)))*aux;
      }
    }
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
