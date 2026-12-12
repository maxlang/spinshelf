// Offline pilot for round-toe boots on plain backgrounds. No network IO.
// A manifest row represents a single SKU. Different rows never share a fit.
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve,dirname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {fitForefoot,roundOutline} from '../dist/forefoot.js';
import {checkToe} from './check-toe.mjs';

const max=(xs)=>Math.max(...xs);
const median=xs=>xs.slice().sort((a,b)=>a-b)[xs.length>>1];

// Skip isolated pixels and neutral studio shadows. Check for a full object
// with a margin on every side. A leather macro is not an outsole.
export function trace({pixels,size},role){
  const side=role==='side',stride=side?size:1;
  const rows=[];
  for(let j=0;j<size;j++){
    let first=-1,last=-1,run=0;
    for(let i=0;i<size;i++){
      const p=4*((side?j:j*size)+i*stride);
      const r=pixels[p],g=pixels[p+1],b=pixels[p+2];
      const mask=pixels[p+3]>150&&(g<180||Math.max(r,g,b)-Math.min(r,g,b)>24);
      run=mask?run+1:0;
      if(run>=3){if(first<0)first=i-2;last=i;}
    }
    if(last>first)rows.push([j,first,last]);
  }
  if(rows.length<.53*size||rows[0][0]<.008*size||rows.at(-1)[0]>.992*size||
     rows.some(([j,a,b],i)=>a<2||b>size-3||(i&&j!==rows[i-1][0]+1)))
    throw Error('Missing or cropped '+role+' outline');
  const breadth=rows.map(([,a,b])=>b-a);
  const span=max(breadth)/rows.length;
  if(side){
    if(span<.35||span>1.14||median(breadth.slice(0,rows.length*.42))<1.35*median(breadth.slice(-rows.length*.2)))
      throw Error('Expected one upright boot facing right');
  }else{
    if(span<.24||span>.51||max(breadth.slice(0,rows.length*.5))<1.06*max(breadth.slice(rows.length*.55)))
      throw Error('Expected one vertical outsole with the toe at the top');
  }
  return rows;
}

export function fitPair(side,sole){
  const length=side.length-1,span=sole.length-1;
  const offset=side[0][0];
  // The largest descent near the front of the silhouette marks the end
  // of the leather, above a narrower, projecting welt.
  const gap=Math.max(2,Math.round(.006*length));
  let tip=0,drop=0;
  for(let x=Math.round(.915*length);x<.986*length;x++){
    const d=side[x+gap][1]-side[x-gap][1];
    if(d>drop){drop=d;tip=x;}
  }
  if(drop<.022*length)throw Error('Could not separate upper from sole');
  const low=median(side.slice(tip+gap,tip+2*gap+1).map(r=>r[1]))-.008*length;
  const base=x=>low+.07*length*(1-Math.max(0,(x/tip-.73)/.27)**1.7);
  const mid=median(sole.map(([,a,b])=>(a+b)/2));
  const scale=length/span;
  // Use sparse knots. Reserve all intervening scanlines for a residual
  // check. Low error here only establishes agreement with input contours.
  const plan=[],profile=[],checkPlan=[],checkSide=[];
  for(let i=0;i<=span;i++){
    const [,a,b]=sole[i];
    const step=i<span*.025?2:Math.max(3,Math.round(span/64));
    if(i%step===0||i===span)plan.push([i,(a-mid)*scale,(b-mid)*scale]);
    else if(i<span*.30)checkPlan.push([i/span,(a-mid)*scale,(b-mid)*scale]);
  }
  for(let i=Math.round(.70*tip);i<=tip-gap;i++){
    if(i%Math.max(3,Math.round(tip/40))===0||i===tip-gap||profile.length===0)profile.push([i,side[i][1]]);
    else checkSide.push([i,side[i][1]]);
  }
  const outline=roundOutline(plan);
  const point=fitForefoot({heel:0,tip,profile,base,outline:s=>outline(s).map(a=>a*.927)});
  const lateral=checkPlan.flatMap(([s,l,r])=>{
    const [c,w]=outline(s);
    return [Math.abs(c-w-l),Math.abs(c+w-r)];
  });
  const vertical=checkSide.map(([x,y])=>Math.abs(point(x,x,1)[1]-y));
  const p95=errors=>{
    if(!errors.length)throw Error('Too few independent scanlines');
    const px=errors.sort((a,b)=>a-b)[Math.floor(errors.length*.95)];
    return Math.round(10000*px/length)/100;
  };
  const sideP95=p95(vertical),soleP95=p95(lateral);
  if(Math.max(soleP95,sideP95)>1)throw Error('Contour error exceeds 1% of length');
  // Sample a separate open mesh of the front 30%. Unit length = one shoe.
  // A shared pole terminates the nose. Never export a guessed shaft or heel.
  const vertices=[],faces=[],N=40,M=32;
  for(let i=0;i<=M;i++){
    const x=tip*(1-.30*(1-i/M)**2);
    for(let k=0;k<=(i===M?0:N);k++){
      const theta=Math.PI*(k/N-.5);
      const [px,py,pz]=point(x,x+(tip-x)*Math.sin(theta)**2,Math.sign(theta));
      if(!Number.isFinite(px+py+pz))throw Error('Invalid surface');
      vertices.push([px/length,(low-py)/length,pz/length]);
      if(i<M&&k<N){
        const a=i*(N+1)+k,b=a+N+1;
        faces.push([a,a+1,i===M-1?M*(N+1):b]);
        if(i!==M-1)faces.push([a+1,b+1,b]);
      }
    }
  }
  const score=checkToe(vertices.map(([x,y,z])=>[x,-y,z]),faces,0,tip/length);
  const dent=+score.worstDent.toFixed(3),turn=+score.worstTurn.toFixed(1);
  if(score.worstDent>.25||score.worstTurn>15)throw Error('Uneven cross sections');
  return {vertices,faces,sideP95,soleP95,dent,turn,tip:offset+tip};
}

export async function fitRecord(record,read){
  if(record.family!=='round')throw Error('Use a different toe template');
  const side=trace(await read(record.side),'side');
  const sole=trace(await read(record.sole),'sole');
  return fitPair(side,sole);
}

export async function batch(rows,dest,source){
  const sharp=createRequire(import.meta.url)('sharp');
  const results=[],ids=new Set();
  for(const {id} of rows){
    if(typeof id!=='string'||!/^[a-z0-9_-]+$/i.test(id)||ids.has(id.toLowerCase()))throw Error('Expected unique product IDs');
    ids.add(id.toLowerCase());
  }
  mkdirSync(dest,{recursive:true});
  if(readdirSync(dest).length)throw Error('Choose an empty output directory for this run');
  const size=1200;
  async function read(path){
    const img=sharp(await source(path),{limitInputPixels:24e6});
    const info=await img.metadata();
    if(Math.max(info.width,info.height)<400)throw Error('Image too small');
    const pixels=await img.rotate().resize(size,size,{fit:'contain',background:'#ffffff'})
      .toColourspace('srgb').ensureAlpha().raw().toBuffer();
    return {pixels,size};
  }
  for(const record of rows){
    const {id}=record;
    let result;
    try{result=await fitRecord(record,read);}
    catch(e){results.push({id,status:'review',reason:e.message});continue;}
    const {vertices,faces,sideP95,soleP95,dent,turn}=result;
    const obj=[...vertices.map(p=>'v '+p.map(x=>x.toFixed(6)).join(' ')),...faces.map(t=>'f '+t.map(i=>i+1).join(' '))].join('\n');
    writeFileSync(join(dest,id+'.obj'),obj+'\n',{flag:'wx'});
    results.push({id,status:'candidate',sideP95,soleP95,dent,turn});
  }
  writeFileSync(join(dest,'report.json'),JSON.stringify(results,null,2)+'\n');
  console.table(results);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv.length!==4)throw Error('Usage: node tools/fit-toes.mjs manifest.json output-directory');
  const file=resolve(process.argv[2]);
  await batch(JSON.parse(readFileSync(file,'utf8')),resolve(process.argv[3]),path=>resolve(dirname(file),path));
}
