// Run after audit-photos.mjs prepares a manifest and local source folder.
// Screenshots and contact sheets must stay outside the checkout.
import {readFileSync,writeFileSync,mkdirSync,realpathSync} from 'node:fs';
import {join,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {createHash} from 'node:crypto';
import {fits,sharp,raw,size,draw,wholeViews,loadModel,sourcesIn,paired} from './patch-render.mjs';
import {policy as defaults,compare,matte} from './patch-metrics.mjs';
import {seamChecks} from './patch-seams.mjs';
import {checkQuarter,checkTurn,stitchPositions} from './quarter-check.mjs';
import {report} from './patch-report.mjs';

const {positionals,values}=parseArgs({allowPositionals:true,options:{
  id:{type:'string'},'check-quarter':{type:'boolean'},policy:{type:'string'},baseline:{type:'string'},check:{type:'boolean'}
}});
if(positionals.length!==2)throw Error('Usage: node tools/patch-audit.mjs SOURCE_FOLDER REVIEW_FOLDER [--id copper] [--baseline metrics.json] [--policy policy.json] [--check] [--check-quarter]');
const [input,output]=positionals.map(s=>resolve(s)),file=sourcesIn(input);
mkdirSync(output,{recursive:true});
const root=realpathSync(fileURLToPath(new URL('..',import.meta.url)));
if((realpathSync(output)+sep).startsWith(root+sep))throw Error('Choose a private review folder outside this checkout.');
const read=path=>JSON.parse(readFileSync(path,'utf8'));
const write=(name,data)=>writeFileSync(join(output,name+'.json'),JSON.stringify(data,null,2)+'\n');
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const overrides=values.policy?read(values.policy):{};
for(const [k,v] of Object.entries(overrides)){
  if(!Object.hasOwn(defaults,k)||!Number.isFinite(v)||v<=0||
    (Number.isInteger(defaults[k])&&!Number.isInteger(v))||
    (['shape','unmatched','weakRatio','foreground'].includes(k)&&v>1))throw Error('Invalid threshold '+k);
}
const policy={...defaults,...overrides};
if(size%policy.tile||policy.tile<16||policy.tile>256||policy.radius>16)throw Error('Use a tile size of 16, 32, 64, 128 or 256 and radius up to 16.');
const previous=values.baseline?read(values.baseline):null;
const models=Object.values(fits).filter(s=>!values.id||s.id===values.id);
if(!models.length)throw Error('Unknown model '+values.id);
if(previous&&(previous.version!==1||previous.size!==size||JSON.stringify(previous.policy)!==JSON.stringify(policy)))
  throw Error('Rebuild baseline with the same policy, format and resolution.');
const results=[];
const writeImage=(name,data)=>sharp(data,{raw}).flatten({background:'#e4e7e9'}).png().toFile(join(output,name+'.png'));
const heel=[0,735,size,size],oblique=[770,660,size,size];

for(const spec of models){
  const {id,sku}=spec,entries=wholeViews(spec);
  const model=await loadModel(spec,file);
  let quarter;
  const views=[],sourceFiles=new Set([...entries.map(t=>t.crop.source),spec.rear,spec.front,spec.grain]);
  const sourceHashes=[...sourceFiles].map(url=>hash(file(url)));
  const prior=previous?.models.find(m=>m.id===id);
  if(previous&&(!prior||prior.sku!==sku||JSON.stringify(sourceHashes)!==JSON.stringify(prior.sourceHashes)))
    throw Error('No compatible baseline for '+id+'. Check SKU, camera order and source file hashes.');
  for(const entry of entries){
    const {key}=entry;
    const {photo,render,origin,yaw,pitch}=await paired(model,entry,file);
    const result=compare(photo,render,size,policy);
    const view={key,origin,yaw,pitch,...result};
    if(key==='back-quarter')view.seams=seamChecks(sku,photo,render,size,origin,policy);
    if(id==='black'&&key==='back-quarter'){
      const oldModel=await loadModel(spec,file,'-v23');
      const priorFrame=draw(oldModel,yaw,pitch).render;
      const {stations:oldStations,...before}=checkQuarter(photo,priorFrame,size,origin);
      const {stations:now,...current}=checkQuarter(photo,render,size,origin);
      const {stations:drag,...motion}=checkQuarter(photo,draw(model,yaw,pitch,'motion').render,size,origin);
      const locations=stitchPositions(model);
      const turns=[[-.91,.11],[-.72,pitch],[-.34,pitch],[-.15,-.04],[yaw,.2],[yaw,-.13]].map(([a,b])=>{
        const shot=draw(model,a,b,'motion');
        return checkTurn(shot.render,size,locations,a,b,shot.frame);
      });
      const tracked=turns.reduce((sum,t)=>sum+t.tracked,0);
      view.quarter={oldStations,now,drag,turns};
      quarter={before,current,motion,angles:turns.length,tracked,failedTurn:turns.some(t=>t.flagged)};
      console.log('3345 rear-quarter dashes within tolerance',before.aligned,'→',current.aligned,
        'of',current.total,'bright bands',before.flares,'→',current.flares,'in motion',motion.aligned,'tracked in nearby views',tracked,'/',turns.length*current.total);
    }
    if(key==='sole'){
      view.photoMatte=matte(photo,size,heel,policy);
      view.renderMatte=matte(render,size,heel,policy);
    }
    const old=prior?.views.find(v=>v.key===key);
    // Do not attribute a shift of the registration camera to a rendering fix.
    if(prior&&(!old||old.yaw!==yaw||old.pitch!==pitch||JSON.stringify(old.origin)!==JSON.stringify(origin)))
      throw Error('Registration changed for '+id+' '+key+'. Review separately and refresh the baseline.');
    const before=new Map(old?.patches.map(p=>[p.x+','+p.y,p]));
    for(const patch of result.patches){
      // Map a patch back to its location in the unrotated merchant source.
      const {left,top,x0,y0,sx,sy}=origin;
      patch.sourceCenter=[Math.round(left+(patch.x+policy.tile/2-x0)/sx),Math.round(top+(patch.y+policy.tile/2-y0)/sy)];
      const oldPatch=before.get(patch.x+','+patch.y);
      if(oldPatch)patch.was=oldPatch.priority;
    }
    views.push(view);
    await Promise.all([writeImage(id+'-'+key+'-photo',photo),writeImage(id+'-'+key+'-render',render)]);
  }
  // Extra views have no matching camera. Apply the matte test only.
  const probes=[];
  for(const [key,yaw,pitch,roi] of [['arch',-.44,-.39,oblique],['bottom',0,-Math.PI/2,[730,0,size,size]]]){
    const {render}=draw(model,yaw,pitch);
    probes.push({key,yaw,pitch,roi,renderMatte:matte(render,size,roi,policy)});
    await writeImage(id+'-'+key+'-render',render);
  }
  const sole=views.find(v=>v.key==='sole'),seams=views.find(v=>v.key==='back-quarter')?.seams??[];
  const patches=views.flatMap(v=>v.patches);
  const coverage=entries.length>=4&&patches.length>=100&&seams.length>=3&&seams.every(s=>s.visible>0)&&!!sole;
  const flagged=patches.filter(p=>p.flags.length).length;
  const counts=Object.fromEntries(['shape','color','lost','added'].map(key=>[key,patches.filter(p=>p.flags.includes(key)).length]));
  const matteAreas=Object.fromEntries([sole,...probes].filter(Boolean).map(v=>[v.key,v.renderMatte.largest]));
  const summary={id,sku,views:views.length,patches:patches.length,flagged,counts,matteAreas,coverage,
    seams:seams.map(({key,visible,weak,longest,flagged})=>({key,visible,weak,longest,flagged})),
    matteAlert:Object.values(matteAreas).some(n=>n>=policy.neutralArea)};
  if(quarter)summary.quarter=quarter;
  if(prior)summary.before={matteAreas:prior.summary.matteAreas,seams:prior.summary.seams,flagged:prior.summary.flagged};
  console.log(id,summary.patches,'patches,',flagged,'for review. Heel matte',matteAreas,'Longest weak runs',seams.map(s=>s.key+' '+s.longest).join(', '));
  results.push({id,sku,sourceHashes,views,probes,summary});
}
const metrics={version:1,size,policy,models:results};
write('metrics',metrics);
write('summary',{version:1,size,policy,models:results.map(m=>m.summary)});
writeFileSync(join(output,'index.html'),report(metrics));
if(values.check||values['check-quarter']){
  const target=results.find(m=>m.id==='black');
  const q=target?.summary.quarter;
  if((target||values['check-quarter'])&&(!q||q.current.flagged||q.motion.flagged||q.failedTurn))process.exitCode=2;
}
if(values.check&&results.some(({summary:s})=>!s.coverage||s.matteAlert||s.flagged||s.seams.some(t=>t.flagged)))process.exitCode=2;
