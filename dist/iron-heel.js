// Landmarks measured on the right boot in Red Wing London's 8111 rear
// view, expressed in a 760px square. Each row gives the side-view height,
// corresponding rear-view row, center of the backstay, and half-width of
// the leather. These anchors follow the stitched panel, not the laces or
// the toe peeking out behind the heel. Positive z projects to the left.
const anchors=[
  [430,209,527,93],[441,221,527,93],[484,260,527,94],
  [540,313,527,98],[605,377,528,103],[638,410,528,105],
  [673,447,529,103],[690,466,529,102],[705,480,529,104],
  [718,488,530,106],[744,510,530,111],[800,565,530,114],
  [844,608,530,112],[860,623,530,108],[879,638,530,101],
  [888,647,530,101],[945,701,530,98],[968,718,530,94]
];
export function heelAt(y){
  let i=1;
  while(i<anchors.length-1&&y>anchors[i][0])i++;
  const a=anchors[i-1],b=anchors[i];
  const t=Math.max(0,Math.min(1,(y-a[0])/(b[0]-a[0])));
  const lerp=k=>a[k]+(b[k]-a[k])*t;
  return {row:lerp(1),col:lerp(2),width:lerp(3),center:-17-5*taper(440,845,y)};
}
export function taper(lo,hi,x){
  const t=Math.min(1,Math.max(0,(x-lo)/(hi-lo)));
  return t*t*(3-2*t);
}

// Half-width measured along the curved surface. Straight-on Blacksmith
// pairs show a narrow stay at the collar and a fan across the counter.
export function backstayArc(y){
  return 35+61*taper(558,889,y);
}

// The two sides of the 8111 heel sit at different heights in the rear
// photograph. Register the turn of the thread before blending exposures.
// Each station gives model x, corresponding side-photo x, side row offset,
// and rear row offsets on the left and right of the London image.
const join=[
  [245,245,0,0,0],[254,261,-4,2,4],[263,272,-5,3,7],
  [268,276,-5,2,8],[276,283,-2,.8,8.6],[285,292,1,0,9],
  [296,301,2,-1,8],[310,312,1,-2,6],[327,327,0,0,0]
];
export function registerCounter(x,y,z,weight){
  const band=taper(612,676,y)*(1-taper(745,798,y));
  if(!band||x<=245||x>=327)return;
  let i=1;
  while(x>join[i][0])i++;
  const a=join[i-1],b=join[i],t=(x-a[0])/(b[0]-a[0]);
  const at=k=>a[k]+(b[k]-a[k])*t;
  // Carry the higher-resolution side picture around to the point at
  // which both the light thread and its two dark borders agree.
  const feather=taper(254,267,x)*(1-taper(307,325,x))*band;
  return {u:(at(1)-x)*band,v:at(2)*band,row:at(z>0?3:4)*band,
    weight:weight+feather*(1-taper(270,290,x)-weight)};
}
