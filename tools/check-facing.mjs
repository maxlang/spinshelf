// Compare the actual folded boundary, not a line baked into a texture.
// Only two eyelets set the scale, origin and roll. Crop coordinates in
// the fixture are full resolution. Flip is a profile measurement only.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {decodeIron} from '../dist/iron.js';
import {FACING,THROAT} from '../dist/iron-trim.js';
import {fold} from '../dist/quarter.js';
import {aim} from '../dist/iron-views.js';
const sub=(p,q)=>p.map((a,i)=>a-q[i]);
function distance([x,y],line){
  let best=Infinity;
  for(let i=1;i<line.length;i++){
    const [u,v]=line[i-1],[dx,dy]=sub(line[i],line[i-1]);
    const t=Math.min(1,Math.max(0,((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy||1)));
    best=Math.min(best,Math.hypot(x-u-t*dx,y-v-t*dy));
  }
  return best;
}
export function facingChecks(model,fixture=JSON.parse(readFileSync(new URL('./facing-checks.json',import.meta.url)))){
  if(fixture.sku!==model.spec.sku)throw Error('Review SKU');
  const {v}=model.mesh,eyes=[],cut=[];
  for(let i=0;i<v.length;i+=12){
    const point=[642-v[i]*550,703+v[i+1]*550,v[i+2]*550];
    // Each hole ends in a tiny ring at the axis.
    if(v[i+9]===THROAT&&v[i+11]>.13&&v[i+11]<.18){
      if(v[i-3]!==THROAT||v[i-1]>=.18)eyes.push([]);
      eyes.at(-1).push(point);
    }
    if(v[i+9]===FACING&&v[i+10]===fold&&point[2]<0&&v[i+11]<.92)cut.push(point);
  }
  if(eyes.length<4||cut.length<6)throw Error('Review eyelet and fold landmarks');
  const centers=eyes.map(ring=>ring.reduce((a,p)=>a.map((b,i)=>b+p[i]/ring.length),[0,0,0]));
  const landmarks={near:centers.at(-1),far:centers.at(-2),upper:centers.at(-3)};
  return fixture.checks.map(({view,yaw,pitch,flip,anchors,eyes,edge})=>{
    const project=p=>{
      const {x,y}=aim([null,yaw,pitch,...p],550);
      return [flip?x:-x,-y];
    };
    const [A,B]=anchors.map(name=>project(landmarks[name])),[P,Q]=eyes;
    const [u,v]=sub(B,A),[s,t]=sub(Q,P),d=u*u+v*v;
    const cos=(s*u+t*v)/d,sin=(t*u-s*v)/d;
    const line=cut.map(p=>{
      const [x,y]=sub(project(p),A);
      return [P[0]+cos*x-sin*y,P[1]+sin*x+cos*y];
    });
    const errors=edge.map(p=>distance(p,line));
    const mean=errors.reduce((a,b)=>a+b,0)/edge.length;
    return {view,points:errors.length,meanPx:mean,worstPx:Math.max(...errors),spacing:mean/Math.hypot(s,t),line};
  });
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const data=readFileSync(process.argv[2]||new URL('../dist/assets/black.bin',import.meta.url));
  const results=facingChecks(decodeIron(Uint8Array.from(data).buffer,false,'black'));
  for(const {view,points,meanPx,worstPx,spacing,line} of results){
    console.log(view,points,'marks, mean',meanPx.toFixed(2),'px, worst',worstPx.toFixed(2),'px,',
      (100*spacing).toFixed(1)+'% of anchor spacing');
    if(process.env.DETAIL)console.log(line.map(p=>p.map(Math.round).join(',')).join(' '));
  }
}
