// A phone has three stable headings per bay. Keep the logical destination
// separate from the moving camera so fast taps never round to the wrong bay.
import {BAY,SLOTS,bayCount,bound,slotOf} from './aisle-plan.js?v=7';
export function stopAt(bay,face,count){
  bay=bound(bay,0,bayCount(count)-1);
  const last=Math.min(bay*SLOTS+4,count-1);
  const right=last>=0&&slotOf(last,count).side===1;
  face=bound(face,-1,1);
  if(face===1&&!right)face=0;
  return {bay,face,right,pos:(bay-(face?0:.78))*BAY,yaw:face*Math.PI/2};
}
export function beginSwipe(id,time){
  return {id,time,x:0,y:0,axis:null};
}
export function trackSwipe(g,dx,dy,w,h){
  g.x+=dx;g.y+=dy;
  if(!g.axis&&Math.hypot(g.x,g.y)>=9)g.axis=Math.abs(g.x)>Math.abs(g.y)?'x':'y';
  const distance=g.axis?-g[g.axis]:0;
  const span=bound(g.axis==='x'?w*.56:h*.48,115,320);
  const delta=bound(distance/span,-1,1);
  return {delta,distance};
}
export function destination(here,g,progress,count,elapsed,cancel=false){
  const {delta,distance}=progress;
  if(!g.axis||cancel||!delta)return here;
  const step=Math.sign(delta);
  const target=g.axis==='x'?stopAt(here.bay,here.face+step,count):stopAt(here.bay+step,here.face,count);
  if(g.axis==='x'&&here.face===0&&step>0&&!here.right)return here;
  if(elapsed==null)return target;
  const flick=Math.abs(distance)>=20&&Math.abs(distance)/Math.max(40,elapsed)>.38;
  return (Math.abs(delta)>=.24||flick)?target:here;
}
