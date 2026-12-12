import {project} from './fusion.js';
import {add,oval,geometry,camera,projectPoint,drawSolids,move,rz} from './solids.js';
import {clamp} from './dynamics.js';
const {abs,min,max,cos,sin,PI}=Math;
// Find a long dark horizontal seam in the central band of the front panel.
// This is intentionally a limited prior, not a claim to detect every zipper.
export function findTrack(photo){
  const {crop,W}=photo,side=W/2;
  let peak=0,t=.558;
  const luma=(x,y)=>{
    const i=4*(Math.round(x*side)+Math.round(y*side)*W);
    return .25*crop[i]+.6*crop[i+1]+.15*crop[i+2];
  };
  for(let y=.39;y<.761;y+=1/side){
    let score=0;
    for(let j=0;j<42;j++){
      const x=.235+.53*j/41;
      score+=clamp(min(luma(x,y-.028),luma(x,y+.028))-luma(x,y),0,110);
    }
    if(score>peak){peak=score;t=y;}
  }
  return {y:t-.5,confidence:peak/42};
}
function preparePack(item,rig){
  const {rx,rz,v}=item.mesh;
  const line=findTrack(item.photo);
  rig.track=item.daypack?.057:line.y;
  rig.estimate=!item.daypack&&line.confidence<21;
  const half=rig.half=rx*.284;
  const profile=new Float32Array(51);
  for(let j=0;j<v.length;j+=9){
    if(abs(v[j+1]-rig.track)>.016 || v[j+2]<0)continue;
    const k=Math.round((v[j]/half+1)*25);
    if(k>=0&&k<=50)profile[k]=max(profile[k],v[j+2]);
  }
  for(let j=0;j<51;j++)if(!profile[j])profile[j]=profile[j-1]||rz*.47;
  for(let pass=0;pass<3;pass++)for(let j=1;j<50;j++)profile[j]=.25*profile[j-1]+.5*profile[j]+.25*profile[j+1];
  rig.z=t=>{
    const u=clamp(t*50,0,49.999),k=Math.floor(u);
    return profile[k]+(profile[k+1]-profile[k])*(u-k)+.014;
  };
  const indices=[];
  for(let j=0;j<v.length;j+=9){
    const s=(v[j]/half+1)*.5,y=v[j+1]-rig.track;
    if(s<=0||s>=1||y<0||y>.344)continue;
    const a=clamp((v[j+2]-rig.z(s)+.12)/.087,0,1)*clamp(1-y/.34,0,1);
    if(a>.001)indices.push({j,s,a});
  }
  rig.bend=indices;
  if(item.daypack){
    // The demo has a photographed pull. Substitute nearby fabric for its
    // footprint in the working texture and attach a freely moving pull.
    const {W,crop}=item.photo,pixels=crop.slice();
    for(let y=284;y<365;y++)for(let x=103;x<136;x++){
      const a=(y*W+x)*4,b=(y*W+144+(x-103)%18)*4;
      if(y>292 || x>108)for(let k=0;k<3;k++)pixels[a+k]=crop[b+k];
    }
    // Keep only the physical slider on both side projections as well.
    for(const side of [0,1])for(let y=76;y<399;y++)for(let x=0;x<512;x++){
      const r=side?511-x:x,a=4*((y+side*512)*W+512+x);
      if(r<164&&min(crop[a],crop[a+1],crop[a+2])>225){
        const b=4*((y+side*512)*W+512+(side?490:21));
        for(let k=0;k<3;k++)pixels[a+k]=crop[b+k];
      }
      if(y>282&&y<363&&r>437&&r<505){
        const b=4*((y+side*512)*W+512+(side?10:501));
        for(let k=0;k<3;k++)pixels[a+k]=crop[b+k];
      }
    }
    rig.photo={...item.photo,crop:pixels};
  }
}
export function makeRig(item){
  if(!item.mesh.rx||!['pack','audio'].includes(item.kind))return null;
  const r={rest:item.mesh.v,mesh:{...item.mesh,v:item.mesh.v.slice()},kind:item.kind,photo:item.photo,source:item.mesh};
  if(item.kind==='pack')preparePack(item,r);
  return r;
}
export function poseCups(rig,body,fold=0){
  const {mesh,rest}=rig,v=mesh.v;
  const pivot=mesh.rx*.45;
  const params=body.cups.map((q,k)=>{
    const s=k?1:-1,a=clamp(q.p+s*fold*.115,-.29,.29),b=s*clamp(body.twist.p+fold*.72,-.94,.94);
    return [s*pivot,cos(a),sin(a),cos(b),sin(b)];
  });
  for(let j=0;j<v.length;j+=9){
    const y=rest[j+1]+.04;
    if(y<-.025)continue;
    const [ax,c,s,u,t]=params[+(rest[j]>0)];
    const weight=clamp((y+.025)*13,0,1);
    const x=rest[j]-ax,z=rest[j+2],a=x*u+z*t;
    v[j]=rest[j]+(a*c-y*s-x)*weight;
    v[j+1]=rest[j+1]+(a*s+y*(c-1))*weight;
    v[j+2]=z+(-x*t+z*(u-1))*weight;
    const nx=rest[j+5],ny=rest[j+6],nz=rest[j+7],side=nx*u+nz*t;
    v[j+5]=side*c-ny*s;v[j+6]=side*s+ny*c;v[j+7]=nz*u-nx*t;
  }
}
const tape=[27,32,42,.05],black=[13,18,29,.09],metal=[140,147,157,.65,.64],thread=[253,178,14,.26];
const cord=oval(.006,.052,.005,thread,.66,10,7);
const knot=oval(.014,.011,.012,thread,.76,16,8);
const slider=oval(.018,.017,.011,metal,.51,14,9),tab=oval(.011,.025,.007,[223,140,7,.31],.48,14,8);
const depth=p=>clamp(.23+p*.82,.28,1);
function sag(s,p){
  if(s<=0||s>=p||p<.001)return 0;
  return sin(PI*s/p)**.79*p*depth(p);
}
export function posePocket(rig,progress){
  const {bend,rest,mesh:{v}}=rig;
  for(let k=0;k<bend.length;k++){
    const {j,s,a}=bend[k],d=sag(s,progress)*a;
    v[j+1]=rest[j+1]+.117*d;
    v[j+2]=rest[j+2]+.112*d;
  }
}
function sewing(rig,p,pendulum){
  const parts=[],half=rig.half,y=rig.track;
  const band=(paint,first,last,edge=0,aoTop=1,aoBottom=1)=>{
    const v=[],i=[],N=74;
    for(let k=0;k<=N;k++){
      const s=k/N,amount=sag(s,p),x=half*(2*s-1);
      for(const [boundary,ao] of [[first,aoTop],[last,aoBottom]]){
        const [offset,lip]=boundary;
        const a=amount*lip;
        v.push(x,y+offset+a*.117,rig.z(s)+.112*a+edge,0,-a*.34,1,ao);
      }
      const a=k*2;
      if(k)i.push(a-2,a-1,a,a,a-1,a+1);
    }
    add(parts,geometry(v,i,paint));
  };
  band(black,[-.007,0],[.007,1],.003);
  band([34,44,62,.05],[0,0],[.003,1],.005,.26,1.12);
  band(tape,[-.014,0],[0,0],.008);
  band(tape,[0,1],[.013,1],.008);
  band([251,99,39,.12],[.013,1],[.017,1],.008);
  const v=[],i=[];
  for(let k=0;k<47;k++)for(const lip of [0,1]){
    const s=(k+.41+lip*.24)/47,a=lip*sag(s,p);
    const x=half*(s*2-1),yy=y+(lip?.003:-.003)+.117*a,z=rig.z(s)+.112*a+.011;
    const start=v.length/7;
    for(let j=0;j<4;j++)v.push(x+(j%2?.0024:-.0024),yy+(j>1?.0025:-.0025),z,0,-.2,.98,j>1?.66:1);
    i.push(start,start+1,start+2,start+2,start+1,start+3);
  }
  add(parts,geometry(v,i,[85,93,104,.14]));
  const x=half*(p*2-1),z=rig.z(p)+.018;
  add(parts,slider,move(x,y,z));
  for(const j of [-1,1])add(parts,cord,move(x,y,z+.015),rz(pendulum),move(j*.005,.073,.004));
  add(parts,tab,move(x,y,z+.011),rz(pendulum),move(0,.022,0));
  for(const j of [0,1])add(parts,knot,move(x,y,z+.021),rz(pendulum),move(0,.114+j*.012,0));
  return parts;
}
export function sliderPoint(rig,yaw,pitch,p){
  return projectPoint(camera(yaw,pitch),rig.half*(2*p-1),rig.track,rig.z(p)+.024);
}
export function renderRig(rig,body,progress,w,h,yaw,pitch,size,out){
  if(rig.kind==='audio')poseCups(rig,body,progress);
  else posePocket(rig,progress);
  const depth=project(rig,w,h,yaw,pitch,size,out);
  if(rig.kind==='pack')drawSolids(sewing(rig,progress,body.cord.p),out,w,h,size,camera(yaw,pitch),depth);
}
