import {clamp} from './dynamics.js';

export const maxZoom=5;

// Project just the positions to fit the *actual* silhouette and center it.
// Using the long side of the boot for every angle wastes most of a portrait
// screen at the heel. Limit the change of scale as the shoe turns end-on.
export function projectedBounds(v,yaw,pitch,lens){
  const f=lens?.focal??.177,cr=Math.cos(lens?.roll||0),sr=Math.sin(lens?.roll||0);
  const ca=Math.cos(yaw),sa=Math.sin(yaw),ct=Math.cos(pitch),st=Math.sin(pitch);
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(let j=0;j<v.length;j+=12){
    const z=ca*v[j+2]-sa*v[j],k=1/((1-f*(z*ct-v[j+1]*st))*(1+.059*sa*sa));
    const u=ca*v[j]+sa*v[j+2],h=ct*v[j+1]+st*z;
    const x=(cr*u-sr*h)*k,y=(sr*u+cr*h)*k;
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  return {cx:(left+right)/2,cy:(top+bottom)/2,w:right-left,h:bottom-top};
}
export function frameBounds(box,w,h){
  const scale=Math.min(.938*w/box.w,.898*h/box.h,w*1.29);
  return {scale,w:box.w*scale,h:box.h*scale,x:-box.cx*scale,y:-box.cy*scale};
}

export function magnify(from,z,anchor,point=anchor){
  const zoom=clamp(z,1,maxZoom),ratio=zoom/from.zoom;
  if(zoom===1)return {x:0,y:0,zoom};
  return {x:point.x-(anchor.x-from.x)*ratio,y:point.y-(anchor.y-from.y)*ratio,zoom};
}
// Once magnified either edge can be brought to the middle of the screen.
// Keep a portion of the product visible even at the extremes of the pan.
export function limitPan(view,box,w,h){
  const limit=(a,b)=>Math.min((view.zoom-1)*a*.5,Math.max(0,(view.zoom*a+b)/2-Math.min(b*.3,a*.5)));
  const dx=limit(box.w,w),dy=limit(box.h,h);
  view.x=clamp(view.x,-dx,dx);view.y=clamp(view.y,-dy,dy);
}
