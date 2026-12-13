// Structural checks in fit coordinates. One boot length is 872 units.
// Run on the decoded release assets so quantization is part of the test.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {decodeIron} from '../dist/iron.js';
import {CORD,FACING} from '../dist/iron-trim.js';
import {seamLevel} from '../dist/upper-grain.js';

const position=(v,j)=>[642-v[j*12]*550,703+v[j*12+1]*550,v[j*12+2]*550];
export function readMesh(id,previous=false){
  const bytes=readFileSync(new URL('../dist/assets/'+id+(previous?'-v22':'')+'.bin',import.meta.url));
  return decodeIron(Uint8Array.from(bytes).buffer,false,id).mesh;
}

// Use connectivity, not part offsets. The largest component of this
// last is the continuous upper. Exclude the lining, flap return and trim.
export function shell({v,i}){
  const roots=Int32Array.from({length:v.length/12},(_,j)=>j);
  function root(p){
    while(roots[p]!==p)p=roots[p]=roots[roots[p]];
    return p;
  }
  for(let t=0;t<i.length;t+=3)roots[root(i[t])]=roots[root(i[t+1])]=root(i[t+2]);
  const size=new Map();
  for(let j=0;j<roots.length;j++){
    const k=root(j);
    size.set(k,(size.get(k)||0)+1);
  }
  const main=[...size].sort((a,b)=>b[1]-a[1])[0][0];
  const tris=[],points=Array.from(roots,(_,j)=>position(v,j));
  for(let t=0;t<i.length;t+=3){
    if(root(i[t])!==main)continue;
    const a=points[i[t]],b=points[i[t+1]],c=points[i[t+2]];
    tris.push([a,b,c]);
  }
  return tris;
}

const sub=(a,b)=>a.map((x,k)=>x-b[k]);
const add=(a,b,u)=>a.map((x,k)=>x+u*b[k]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=a=>a.map(x=>x/Math.hypot(...a));
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
// Closest point in the triangle's vertex, edge or interior region.
function near(p,[a,b,c]){
  const ab=sub(b,a),ac=sub(c,a),ap=sub(p,a);
  const d1=dot(ab,ap),d2=dot(ac,ap);
  if(d1<=0&&d2<=0)return a;
  const bp=sub(p,b),d3=dot(ab,bp),d4=dot(ac,bp);
  if(d3>=0&&d4<=d3)return b;
  const vc=d1*d4-d3*d2;
  if(vc<=0&&d1>=0&&d3<=0)return add(a,ab,d1/(d1-d3));
  const cp=sub(p,c),d5=dot(ab,cp),d6=dot(ac,cp);
  if(d6>=0&&d5<=d6)return c;
  const vb=d5*d2-d1*d6;
  if(vb<=0&&d2>=0&&d6<=0)return add(a,ac,d2/(d2-d6));
  const va=d3*d6-d5*d4;
  if(va<=0&&d4-d3>=0&&d5-d6>=0)return add(b,sub(c,b),(d4-d3)/(d4-d3+d5-d6));
  const inv=1/(va+vb+vc);
  return add(add(a,ab,vb*inv),ac,vc*inv);
}

// Probe the stitched part of the roll at 1/4-column spacing. The free
// curl next to the tongue and the buried tail are outside this interval.
function foldDistances(v,tris,side){
  const fold=[];
  for(let j=0;j<v.length;j+=12){
    if(v[j+9]===FACING&&v[j+10]===700&&side*v[j+2]>0&&v[j+11]>.38&&v[j+11]<.77)
      fold.push([v[j+11],position(v,j/12)]);
  }
  fold.sort((a,b)=>a[0]-b[0]);
  if(fold.length!==5||fold[0][0]>.41||fold.at(-1)[0]<.73)throw Error('Unregistered facing edge');
  const gaps=[];
  // Conservative bounding boxes keep the point-to-triangle scan local.
  const boxes=tris.map(tri=>({
    tri,lo:[0,1,2].map(j=>Math.min(...tri.map(p=>p[j]))),
    hi:[0,1,2].map(j=>Math.max(...tri.map(p=>p[j])))
  }));
  for(let k=0;k<=16;k++){
    const j=Math.min(3,k>>2),a=fold[j][1],b=fold[j+1][1];
    const p=add(a,sub(b,a),k/4-j);
    let min=Infinity,inside=false;
    for(const {tri,lo,hi} of boxes){
      const dx=Math.max(0,lo[0]-p[0],p[0]-hi[0]),dy=Math.max(0,lo[1]-p[1],p[1]-hi[1]);
      if(!dx&&!dy&&side*(side<0?lo[2]:hi[2])>side*p[2]){
        const z=depth(tri,p[0],p[1]);
        if(z!=null&&side*(z-p[2])>1e-5)inside=true;
      }
      const dz=Math.max(0,lo[2]-p[2],p[2]-hi[2]);
      if(dx*dx+dy*dy+dz*dz>=min)continue;
      const delta=sub(p,near(p,tri));
      min=Math.min(min,dot(delta,delta));
    }
    gaps.push(Math.sqrt(min)*(inside?-1:1));
  }
  return gaps;
}

// Outermost z at an x/y position. This also catches a buried facing.
function depth([a,b,c],x,y){
  const u=b[0]-a[0],w=b[1]-a[1],s=c[0]-a[0],h=c[1]-a[1],det=u*h-w*s;
  if(Math.abs(det)<1e-9)return null;
  const f=((x-a[0])*h-(y-a[1])*s)/det,g=((y-a[1])*u-(x-a[0])*w)/det;
  return f>=-1e-6&&g>=-1e-6&&f+g<=1.000001?a[2]+f*(b[2]-a[2])+g*(c[2]-a[2]):null;
}

// Look down through the throat between the two free lips. A double
// hit here means the upper has folded back under the last lace.
export function throat(mesh,tris=shell(mesh)){
  const top=tris.filter(t=>t.some(p=>p[0]>690&&p[0]<871&&Math.abs(p[2])<65&&p[1]<830))
    .map(t=>t.map(([x,y,z])=>[x,z,y]));
  const surface=(x,z)=>top.map(t=>depth(t,x,z)).filter(y=>y!==null&&y<830);
  let reversed=0,probes=0;
  for(let x=740.5;x<=824;x+=2)for(let z=-29.5;z<30;z+=3){
    const hits=surface(x,z);
    if(!hits.length)throw Error('Missing leather at throat');
    if(Math.max(...hits)-Math.min(...hits)>.01)reversed++;
    probes++;
  }
  // The lowest bar is the last cord in this pattern. Only sample its
  // center, away from the intended entry into the eyelets.
  const {v}=mesh;
  let clearance=Infinity,count=0;
  for(let j=v.length-12;j>=0&&v[j+9]===CORD&&j>=v.length-21*13*12;j-=12){
    const [x,y,z]=position(v,j/12);
    if(Math.abs(z)>32)continue;
    const heights=surface(x,z);
    if(!heights.length)throw Error('Missing leather under lace');
    clearance=Math.min(clearance,Math.min(...heights)-y);count++;
  }
  if(count<50)throw Error('Missing lower bar');
  return {probes,reversed,clearance:round(clearance)};
}

// Ratio of fastest to slowest grain sampling along a tangent plane.
// For blended charts measure RMS sampling speed, not perceived contrast.
export function stretch(normal,legacy=false){
  const n=unit(normal),a=unit(cross(n,Math.abs(n[0])<.9?[1,0,0]:[0,1,0])),b=cross(n,a);
  const [x,y,z]=n.map(v=>v**4);
  const project=legacy?([u,v,w])=>[3.4*u+2.7*w,3.5*v-1.6*w]:
    ([u,v,w])=>[u*Math.sqrt(y+z),v*Math.sqrt(x+z),w*Math.sqrt(x+y)];
  const p=project(a),q=project(b),product=(s,t)=>s.reduce((sum,v,k)=>sum+v*t[k],0);
  const A=product(p,p),B=product(q,q),D=Math.hypot(A-B,2*product(p,q));
  return Math.sqrt((A+B+D)/Math.max(1e-12,A+B-D));
}
function p95(list){
  list.sort((a,b)=>a-b);
  return list[Math.ceil(.95*list.length)-1];
}
function profile(tris,side,legacy){
  // Cast at fixed intervals in space, independent of vertex density.
  const cols=61,rows=37,grid=new Float64Array(cols*rows).fill(-Infinity);
  for(const tri of tris){
    const xs=tri.map(p=>(p[0]-520)/4),ys=tri.map(p=>(p[1]-716)/4);
    const right=Math.min(cols-1,Math.max(...xs)),bottom=Math.min(rows-1,Math.max(...ys));
    for(let u=Math.max(0,Math.ceil(Math.min(...xs)));u<=right;u++){
      for(let v=Math.max(0,Math.ceil(Math.min(...ys)));v<=bottom;v++){
        const z=depth(tri,520+4*u,716+4*v),i=u*rows+v;
        if(z!=null&&side*z>0)grid[i]=Math.max(grid[i],side*z);
      }
    }
  }
  const turn=[],grain=[];
  for(let u=2;u<cols-2;u++)for(let v=2;v<rows-2;v++){
    const i=u*rows+v;
    if(![0,-2,2,2*rows,-2*rows].every(j=>Number.isFinite(grid[i+j])))continue;
    const a=Math.atan2(grid[i]-grid[i-2],8),b=Math.atan2(grid[i+2]-grid[i],8);
    turn.push(Math.abs(a-b)*180/Math.PI);
    grain.push(stretch([grid[i-2*rows]-grid[i+2*rows],grid[i-2]-grid[i+2],side*16],legacy));
  }
  if(turn.length<1700)throw Error('Incomplete side panel');
  return {samples:turn.length,bend:p95(turn),grain:p95(grain)};
}

export function auditUpper(mesh,legacy=false){
  const tris=shell(mesh);
  return [-1,1].map(side=>{
    const gaps=foldDistances(mesh.v,tris,side);
    return {side,stations:gaps.length,min:Math.min(...gaps),max:Math.max(...gaps),...profile(tris,side,legacy)};
  });
}
const round=x=>Math.round(x*100)/100;
export function summarize(sides){
  return {
    min:round(Math.min(...sides.map(s=>s.min))),max:round(Math.max(...sides.map(s=>s.max))),
    bend:round(Math.max(...sides.map(s=>s.bend))),grain:round(Math.max(...sides.map(s=>s.grain))),
    samples:sides.reduce((sum,s)=>sum+s.samples,0),stations:sides.reduce((sum,s)=>sum+s.stations,0)
  };
}
// Review thresholds for this family, not physical tolerances. Check
// unrounded values independently on both sides before summarizing.
export function findings(side){
  const flags=[];
  if(!Object.values(side).every(Number.isFinite)||side.samples<1700||side.stations!==17)
    flags.push('coverage');
  if(side.min<=0)flags.push('intersection');
  if(side.max>872*.0125)flags.push('lift');
  if(side.bend>15)flags.push('bend');
  if(side.grain>2)flags.push('stretch');
  return flags;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const data={};
  for(const id of Object.keys(seamLevel)){
    const old=readMesh(id,true),mesh=readMesh(id);
    const previous=auditUpper(old,true),current=auditUpper(mesh);
    const before=throat(old),after=throat(mesh);
    data[id]={previous:{...summarize(previous),...before},current:{...summarize(current),...after}};
    console.log(id,'throat',before,'→',after);
    if((after.reversed||after.clearance<=0||after.clearance>3)&&process.argv.includes('--check'))process.exitCode=2;
    for(const [i,side] of current.entries()){
      const flags=findings(side);
      console.log(id,side.side,findings(previous[i]),'→',flags,summarize([side]));
      if(flags.length&&process.argv.includes('--check'))process.exitCode=2;
    }
  }
  if(!process.exitCode&&process.argv.includes('--export'))writeFileSync(new URL('../dist/upper-data.js',import.meta.url),
    '// Generated by tools/check-upper.mjs --export\nexport const upper='+JSON.stringify(data)+';\n');
}
