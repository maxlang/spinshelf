// Coordinates in the store are independent of viewport size. +z travels
// down the aisle, x crosses it. One rack is 4 columns by 4 levels.
export const BAY=920, WIDTH=1640, HEIGHT=1040, SLOTS=32;
export const bound=(x,a,b)=>Math.max(a,Math.min(b,x));
export const bayCount=n=>Math.max(1,Math.ceil(n/SLOTS));
export function windowBays(n,position,heading){
  const center=Math.round(position/BAY),dir=Math.cos(heading);
  const from=Math.max(0,center-(dir>.75?1:2)),end=Math.min(bayCount(n)-1,center+(dir<-.75?1:2));
  return Array.from({length:Math.max(0,end-from+1)},(_,k)=>k+from);
}
// Across the two sides of a bay, fill pairs of corresponding rows.
// Short final bays use the middle levels first.
export function slotOf(index,n){
  const bay=Math.floor(index/SLOTS),local=index%SLOTS;
  const count=Math.min(SLOTS,n-bay*SLOTS);
  // Share a short final bay across both walls. Walking down either side
  // should never trigger a half-turn at the end of the 100-pair demo.
  if(bay>0&&count<=4){
    const split=Math.ceil(count/2),left=local<split;
    return {bay,side:left?-1:1,row:1,col:1+(left?local:local-split)};
  }
  const side=local%8<4?-1:1;
  const row=Math.floor(local/8)+Math.floor((4-Math.ceil(count/8))/2);
  return {bay,side,row,col:local%4};
}
export function displaySequence(groups,limit=0){
  const rows=groups.flatMap(g=>g.items.map(r=>({r,family:g.title})));
  if(!rows.length||!limit)return rows;
  // Keep each source's order. Cycle alternate rows through the bays so
  // adjacent levels have different models. No generated sale data.
  return Array.from({length:limit},(_,i)=>rows[i%rows.length]);
}
