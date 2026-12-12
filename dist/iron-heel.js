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
