// The bootstrap only exports geometry and foreground masks to the private
// work directory. The renderer reads unchanged v25 gallery sources.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {loadModel,paired,wholeViews,sourcesIn,fits,sharp,raw} from '../patch-render.mjs';
import {renderIron} from '../../dist/iron.js';
import {refit} from '../../dist/refit.js';
import {views} from '../../dist/fit-data.js';
import {alignment,framing,measure,marks} from '../../dist/fit-camera.js';
import {handles,applyParts} from '../../dist/fit-parts.js';
import {fittingContacts} from '../check-eyelets.mjs';
import {auditUpper,findings} from '../check-upper.mjs';

import {collect,solveTones,solveResponse,rgbError,quarterGlare} from './fit-shade.mjs';

const partFits={};
const [inputs,work,task='prepare']=process.argv.slice(2);
if(!inputs||!work)throw Error('Provide a photo source directory and a private output directory');
if(!['prepare','check','bake'].includes(task))throw Error('Choose prepare, check or bake');
const file=sourcesIn(inputs);
mkdirSync(work,{recursive:true});
const save=(name,data)=>writeFileSync(join(work,name),data);
const read=name=>JSON.parse(readFileSync(join(work,name)));
function metal(v){
  const sites=[];
  for(let p=12;p<v.length;p+=12)if(v[p+9]===3&&v[p-3]===7){
    const hook=v[p+12*18+10]===0,start=p/12+(hook?18*8+30*4:32*3);
    sites.push([start,hook?30:32,Math.sign(v[p+2])]);
  }
  return sites;
}
function overlap(a,b){
  let count=0,total=0;
  for(let i=0;i<b.length;i++){
    const p=a[i*4+3]>127,q=b[i]>127;
    if(p||q)total++;if(p&&q)count++;
  }
  return count/total;
}
for(const id of ['black','briar']){
  const base=await loadModel(fits[id],file),ref=refit(await loadModel(fits[id],file));
  const regs=views.map(view=>alignment(base,view));
  if(task==='prepare'){
    save(id+'.v',ref.mesh.v);save(id+'.i',ref.mesh.i);
    save(id+'.json',JSON.stringify({handles,metal:metal(ref.mesh.v),regs}));
    for(const view of views){
      const shot=wholeViews(fits[id]).find(v=>v.key===view);
      const {photo}=await paired(base,shot,file);
      save(id+'-'+view+'.a',photo.filter((v,i)=>i%4===3));
    }
    continue;
  }
  const {stages:data,heldout,hold_markers}=read(id+'-fit.json'),v=ref.mesh.v.slice();
  if(task==='bake'&&(heldout||hold_markers||data.length!==7||data.some(s=>s.errors.length!==3)))
    throw Error('Release requires the six-step solve on all three views');
  partFits[id]=data;
  const photos=[];
  if(task==='bake'){
    for(const view of views){
      const shot=wholeViews(fits[id]).find(p=>p.key===view);
      photos.push((await paired(base,shot,file)).photo);
    }
  }
  function render(f){
    ref.lens=f.lens;
    const out=new Uint8ClampedArray(1024*1024*4);
    renderIron(ref,1024,1024,f.yaw,f.pitch,f.scale,out,'motion',f.x,f.y);
    return out;
  }
  for(const [stage,state] of data.entries()){
    applyParts(ref,v,state);
    state.seats=fittingContacts(ref).map(hit=>Math.max(0,Math.ceil(1000*(hit.high+.1))/1000));
    applyParts(ref,v,state);
    state.iou=[];
    state.fixed=[];
    const before=[];
    if(task==='bake'&&stage===data.length-1){
      const samples=[];
      for(const j of views.keys()){
        const f=framing(ref,state.cameras[j]),out=render(f);
        collect(samples,photos[j],out,f,ref.depth);
        before.push(rgbError(photos[j],out));
      }
      state.tones=solveTones(samples);
      applyParts(ref,v,state);
      state.response=solveResponse(photos,(j,response)=>{
        ref.partResponse=response;
        return render(framing(ref,state.cameras[j]));
      });
      ref.partResponse=state.response;
    }
    const row={id,stage};
    if(heldout)row.heldout=heldout;
    if(hold_markers)row.heldoutMarkers=[4,7];
    for(const [j,view] of views.entries()){
      const reg=regs[j];
      const f=framing(ref,state.cameras[j]);
      const out=render(f);
      if(view==='quarter'&&state.response){
        ref.rawChart=true;
        const reference=render(f);
        ref.rawChart=false;
        row.glare=quarterGlare(photos[j],reference,out);
      }
      const {error,forward}=measure(ref,reg,f);
      const mask=readFileSync(join(work,id+'-'+view+'.a'));
      row[view]=[+error.toFixed(2),forward,+(100*overlap(out,mask)).toFixed(2)];
      state.iou.push(row[view][2]);
      if(task==='bake'){
        const locked=stage?render(framing(ref,reg.camera)):out;
        state.fixed.push(+(100*overlap(locked,mask)).toFixed(2));
      }
      const pts=marks(ref,reg,f);
      row[view].push(+((pts[3].distance+pts[6].distance)/2).toFixed(3));
      if(photos.length)row[view].push(before[j]??null,rgbError(photos[j],out));
      if(stage===0||stage===data.length-1){
        await sharp(out,{raw}).png().toFile(join(work,id+'-'+view+(stage?'-final':'-start')+'.png'));
      }
    }
    const hits=fittingContacts(ref);
    row.rims=[Math.max(...hits.map(h=>h.high)).toFixed(2),Math.min(...hits.map(h=>h.minCrown)).toFixed(2)];
    row.panels=auditUpper(ref.mesh).map(q=>[q.bend.toFixed(2),findings(q)]);
    console.log(JSON.stringify(row));
    if(task==='bake'&&(hits.length!==14||hits.some(h=>h.open||h.minCrown<=1||h.maxInset>=0)||
        row.panels.some(([,flags])=>flags.length)))throw Error('Geometry audit failed for '+id);
  }
}

if(task==='bake')save('fit-coefficients.js',
  '// Generated by tools/comparison/fit-parts.mjs bake. Each row is an accepted fit.\n'+
  'export const partFits={\n'+Object.entries(partFits).map(([id,stages])=>
    '  '+id+':[\n    '+stages.map(s=>JSON.stringify(s)).join(',\n    ')+'\n  ]').join(',\n')+'\n};\n');
