// Always admit the first frame. With no previous timestamp a minimum-interval
// test could otherwise keep the slower software path from ever starting.
export function frameStep(now,previous,accelerated,spinAll){
  const minMs=accelerated ? 14 : (spinAll ? 40 : 30);
  if(!previous)return 1/60;
  if(now-previous<minMs)return null;
  return Math.min((now-previous)/1000,.08);
}
export function position(t,multiple=false) {
  const phase=t*2*Math.PI/8.2;
  // Give each of the four cameras a more legible moment on screen.
  if(multiple)return phase-.132*Math.sin(2*phase)-.12*Math.sin(4*phase);
  return phase-.391*Math.sin(2*phase);
}
