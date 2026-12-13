import {projectedBounds,frameBounds} from './inspection.js?v=25';
import {fitData,views} from './fit-data.js';
import {axes} from './refit.js';

// All comparisons share the original 1024-square audit frame. Only the
// final viewport changes for a phone, a close inspection or a wide screen.
export const span=1024;
export function alignment(model,view){
  const {spec,mesh}=model;
  const {yaw,pitch,crop}=spec.poses[[2,1,0][views.indexOf(view)]];
  const box=frameBounds(projectedBounds(mesh.v,yaw,pitch),span,span);
  const [left,top,w,h]=crop.box;
  const k=Math.min(box.w/w,box.h/h)*(crop.scale??1);
  const width=Math.round(w*k),height=Math.round(h*k);
  const x=Math.floor((span-width)/2),y=Math.floor((span-height)/2);
  const {pins,camera,calibrated}=fitData[spec.id][view];
  const targets=pins.map(([u,v])=>[x+(u-left)*width/w,y+(v-top)*height/h]);
  return {view,base:[yaw,pitch,.177,0],camera,calibrated,crop,x,y,width,height,targets};
}
export function framing(model,camera){
  const [yaw,pitch,focal,roll]=camera;
  const lens={focal,roll};
  const b=frameBounds(projectedBounds(model.mesh.v,yaw,pitch,lens),span,span);
  return {...b,lens,yaw,pitch,mag:b.scale/(1+.059*Math.sin(yaw)**2),cx:512+b.x,cy:512+b.y};
}
export function projectPoint([x,y,z],frame){
  const {yaw,pitch,mag,cx,cy,lens:{focal,roll}}=frame;
  const u=Math.cos(yaw)*x+Math.sin(yaw)*z,t=Math.cos(yaw)*z-Math.sin(yaw)*x;
  const v=Math.cos(pitch)*y+Math.sin(pitch)*t,d=Math.cos(pitch)*t-Math.sin(pitch)*y;
  const k=mag/(1-focal*d),c=Math.cos(roll),s=Math.sin(roll);
  return [cx+k*(c*u-s*v),cy+k*(c*v+s*u),d];
}
// Centers of the seven exposed rings. Also measure whether their axes
// face the camera. A near-zero or negative dot means an edge-on fitting.
export function marks(model,reg,frame){
  const {v}=model.mesh,sites=axes(v);
  const side=reg.view==='back-quarter'?1:-1;
  const result=[];
  for(let p=12,index=0;p<v.length;p+=12){
    if(v[p+9]!==3||v[p-3]!==7)continue;
    const site=sites[index++];
    if(site.side!==side)continue;
    const hook=v[p+12*18+10]===0,n=hook?30:32,start=p+12*(hook?18*8+30*4:32*3);
    const center=[0,0,0];
    for(let j=0;j<n;j++)for(let k=0;k<3;k++)center[k]+=v[start+j*12+k]/n;
    const [u,w,depth]=projectPoint(center,frame);
    const {yaw,pitch}=frame;
    const dot=Math.cos(pitch)*(Math.cos(yaw)*side*Math.sin(site.n)-Math.sin(yaw)*Math.cos(site.n)*site.u)
       -Math.sin(pitch)*Math.cos(site.n)*site.v;
    const [x,y]=reg.targets[result.length];
    result.push({x,y,u,w,depth,dot,distance:Math.hypot(x-u,y-w)});
  }
  return result;
}
export function measure(model,reg,frame){
  const pts=marks(model,reg,frame);
  return {error:pts.reduce((sum,p)=>sum+p.distance,0)/pts.length,forward:pts.filter(p=>p.dot>0).length};
}
