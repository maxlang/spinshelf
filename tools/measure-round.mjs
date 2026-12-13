// All annotated positions refer to the unscaled 1200-square catalog photos.
// The shared last uses an 872-unit length. Save the inverse registration
// with the mesh so a texture cannot silently use another shoe's coordinates.
import {trace} from '../dist/outline.js';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const rounded=x=>Math.round(x*1000)/1000;
const median=a=>a.sort((x,y)=>x-y)[a.length>>1];
export function measureRound(side,sole,anchors,registrationHints={}){
  if(side.size!==anchors.width||sole.size!==anchors.width||anchors.family!=='round'||
     anchors.style!=='plain'||anchors.hooks.length!==3||anchors.eyes.length!==4)
    throw Error('Review camera or construction before fitting');
  const inside=p=>p.every(v=>Number.isFinite(v)&&v>=0&&v<anchors.width);
  const ordered=(rows,key)=>rows.every((p,i)=>inside(p)&&(!i||p[key]>rows[i-1][key]));
  if(!ordered([...anchors.hooks,...anchors.eyes],1)||!ordered(anchors.heelBand,0)||
     anchors.heelBand.length<2||![anchors.tongue,anchors.top,anchors.cut,[anchors.heelEnd,anchors.tip]].every(inside))
    throw Error('Review landmark coordinates and ordering');
  if(anchors.facing&&(!Array.isArray(anchors.facing)||anchors.facing.length<4||
    anchors.facing[0][0]!==.3||anchors.facing.at(-1)[0]!==1.08||
    !anchors.facing.every((p,i)=>p.length===4&&p.every(Number.isFinite)&&
      (!i||p[0]>anchors.facing[i-1][0]&&p[2]>anchors.facing[i-1][2]))))
    throw Error('Review facing controls');
  if(anchors.tongueBack&&!['short-nap','smooth'].includes(anchors.tongueBack))throw Error('Review tongue material');
  const pattern=anchors.tread;
  if(!pattern||!inside(pattern.origin)||!pattern.lugs.length||
      !pattern.lugs.every(p=>p.length===8&&inside(p))||!pattern.centers.every(p=>p.length===2&&inside(p)))
    throw Error('Review tread landmarks');
  const columns=trace(side,'side'),rows=trace(sole,'sole');
  const left=columns[0][0],len=columns.at(-1)[0]-left;
  const top=rows[0][0],span=rows.at(-1)[0]-top;
  const {floor=974,weltSamples}=registrationHints;
  const scale=872/len,X=x=>206+(x-left)*scale,Y=y=>974+(y-floor)*scale;
  const origin=median(rows.slice(Math.floor(.71*span),Math.floor(.90*span)).map(([,a,b])=>(a+b)/2))+20;
  const plan=rows.filter((_,i)=>i<22||span-i<22||i%12===0).map(([y,a,b])=>
    [117+(y-top)*962/span,588+(a-origin)*962/span,588+(b-origin)*962/span].map(rounded));
  // Sample the last continuous warm-colored strip above the black sole.
  // A lone bright stitch cannot pull the welt upwards.
  const welt=weltSamples??[];
  if(!weltSamples)for(let x=left+9;x<left+len-6;x+=3){
    let count=0,last=0;
    for(let y=995;y>=840;y--){
      const p=4*(y*side.size+x);
      const r=side.pixels[p],g=side.pixels[p+1];
      if(r>g+19&&r>52){count++;last=y;}
      else if(count>=4)break;
      else count=0;
    }
    if(count>=4&&last>849)welt.push([x,last]);
  }
  if(welt.length<.22*len)throw Error('Cannot locate a continuous welt');
  // Local regression preserves toe spring. An edge-on view also sees the
  // top of the welt near the tip, which can shift the traced height by a
  // stitch width. Smooth that change of slope before revolving the edge.
  function smooth(points,x,sigma){
    let n=0,u=0,v=0,uu=0,uv=0;
    for(const [a,b] of points){
      const t=(a-x)/sigma;
      if(Math.abs(t)>3)continue;
      const w=Math.exp(-.5*t*t);
      n+=w;u+=w*t;v+=w*b;uu+=w*t*t;uv+=w*t*b;
    }
    if(n*uu-u*u<1e-5)throw Error('Too few samples near landmark');
    return (v*uu-u*uv)/(n*uu-u*u);
  }
  const seam=[];
  for(let k=0;k<=32;k++){
    const x=left+len*k/32;
    const near=welt.filter(([p])=>Math.abs(p-x)<19);
    if(near.length<2)throw Error('Review the welt edge');
    seam.push([rounded(X(x)),rounded(Y(smooth(welt,x,len*.046)+2))]);
  }
  const profile=x=>median(columns.slice(x-left-2,x-left+3).map(p=>p[1]));
  const {top:[rear,yr,front,yf],tongue,tip,heelEnd,cut}=anchors;
  if(Math.abs(profile(tongue[0])-tongue[1])>9||tip>left+len-10||
      Math.abs(profile(registrationHints.collarX??(front-100))-yr)>24)throw Error('Profile landmarks do not match the source');
  const instep=[.32,.38,.46,.54,.61,.65,.68,.705,.73,.755,.78,.81,.84,.86,.88,.90,.915,.929,.94,.95,.958]
    .map(s=>Math.round(left+s*len)).filter(x=>x<tip).map(x=>[rounded(X(x)),rounded(Y(x>left+.755*len&&x<left+.916*len?smooth(columns,x,len*.018):profile(x)))]);
  const stations=[[X(rear),X(front),Y(yr),Y(yf),102,0]];
  // The photographed fittings specify the local section where each
  // eyelet is mounted. Derive the heel silhouette from the same height.
  const mounts=[...anchors.hooks,...anchors.eyes];
  const back=y=>columns.find(([,a,b])=>a<y&&b>y)[0]+2;
  for(let i=0;i<mounts.length;i++){
    const [x,y]=mounts[i];
    const h=y-15,a=X(back(h)),t=(1+Math.cos(.61))/2;
    const lift=Math.max(0,Math.min(1,(i-2)/3));
    const b=a+(X(x)-a-7+3*lift)/t;
    stations.push([a,b,Y(h),Y(h)+(Y(y)+2+5*lift-Y(h))/(t*t),102+i*.85,[0,0,0,.01,.04,.1,.21][i]]);
  }
  const offset=floor-974;
  stations.push([X(back(771+offset)),X(cut[0]),Y(771+offset),Y(774+offset),111,.34]);
  const end=instep.slice(7);
  for(const [i,[x,y]] of end.entries()){
    const t=i/(end.length-1),v=.49+.45*(1-(1-t)**1.72);
    stations.push([X(back(785+offset+64*t)),x,Y(785+offset+64*t),y,114+40*t,v]);
  }
  const nose=X(tip);
  for(const [i,[a,b,c,d]] of [[1,852,858,.95],[0,865,866,.98],[4,875,876,1],[10,882,882,1]].entries())
    stations.push([X([212,217,224,235][i]),nose-a,Y(b+offset),Y(c+offset),151,d]);
  const sample=[[],[],[]];
  for(let x=rear+50;x<front-87;x+=3)for(let y=yr+42;y<yr+146;y+=3)
    for(let c=0;c<3;c++)sample[c].push(side.pixels[4*(y*side.size+x)+c]);
  const leather=sample.map(median);
  // The crop axes run along the sole from toe to heel, then across
  // toward decreasing source x. Store the transform alongside the relief.
  const tread={...anchors.tread,scale:rounded(872/span),
    x:rounded(1078-(anchors.tread.origin[1]-top)*872/span),
    z:rounded((anchors.tread.origin[0]-origin)*872/span)};
  const shape={sku:anchors.sku,seam,tread,stations:stations.map(r=>r.map(rounded)),heelEnd:rounded((heelEnd-left)/len),tip:rounded(nose),
    tongue:[X(tongue[0]),Y(tongue[1])].map(rounded),cut:[X(cut[0]),Y(cut[1])].map(rounded)};
  const registration={sku:anchors.sku,left,len,top,span,origin,heelBand:anchors.heelBand,mounts};
  if(floor!==974)registration.floor=floor;
  // Optional authored controls are offsets in the common boot frame.
  // A new variant has to opt in to the exposed flesh side of the tongue.
  if(anchors.facing)shape.facing=anchors.facing;
  if(anchors.tongueBack)shape.tongueBack=anchors.tongueBack;
  return {registration,fit:{plan,instep,colors:Array.from({length:8},(_,i)=>i===7?leather.map(v=>v+7):leather),shape}};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const config=JSON.parse(readFileSync(new URL('./plain-anchors.json',import.meta.url)));
  const record=JSON.parse(readFileSync(new URL('./toe-pilot.json',import.meta.url))).find(x=>x.id===config.sku);
  const sharp=createRequire(import.meta.url)('sharp');
  async function read(name,key){
    const bytes=readFileSync(name);
    if(createHash('sha256').update(bytes).digest('hex')!==record[key].sha256)throw Error('Source changed. Review '+key);
    const {data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    if(info.width!==info.height)throw Error('Expected square photo');
    return {size:info.width,pixels:data};
  }
  const {registration,fit}=measureRound(await read(process.argv[2],'side'),await read(process.argv[3],'sole'),config);
  writeFileSync(new URL('./black-fit.json',import.meta.url),JSON.stringify(fit)+'\n');
  writeFileSync(new URL('../dist/black-frame.js',import.meta.url),'// Generated by tools/measure-round.mjs\nexport const frame='+JSON.stringify(registration)+';\n');
  console.log(registration,fit.shape,fit.colors[0]);
}
