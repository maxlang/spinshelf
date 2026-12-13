import {keepUpper,selectUpper,showUpper} from './upper-compare.js?v=24';
import {audit} from './patch-data.js?v=24';
import {fits} from './boot-fits.js?v=24';
import {photoTour,targetAtAngle} from './photo-tour.js?v=22';
import {cropPhoto} from './iron-snap.js?v=22';
import {projectedBounds,frameBounds} from './inspection.js?v=10';
import {loadFitted,finishIron,renderIron,releaseIron} from './iron.js?v=24';
import {lookup} from './carry-model.js?v=22';

const $=id=>document.getElementById(id),{size:n,boots,policy}=audit,step=policy.tile;
const names={side:'Side',quarter:'Front quarter','back-quarter':'Rear quarter',sole:'Sole'};
const seamNames={stay:'Vertical back seam',collar:'Collar',crossing:'Heel counter'};
const labels={shape:'Shape',color:'Color ΔE',lost:'Lost lines',added:'Added lines'};
const axes=['photo','render'],params=new URLSearchParams(location.search);
const ctx=id=>$(id).getContext('2d');
const pct=x=>Math.round(x*100)+'%';
const tally=m=>m.views.flatMap(v=>v.tiles).filter(t=>t[2]>=2).length;
const finish=id=>lookup.get(id).finish.split(' · ').at(-1);
function row(parent,name,values,go,flag=false){
  const tr=$(parent).insertRow(),th=document.createElement('th'),b=document.createElement('button');
  b.textContent=name;b.onclick=go;th.scope='row';th.append(b);tr.append(th);
  for(const val of values)tr.insertCell().textContent=val;
  if(flag)tr.lastChild.className='flag';
}
for(const m of boots){
  $('boot').add(new Option(fits[m.id].name+' '+m.sku+' · '+finish(m.id),m.id));
  row('all',m.sku+' · '+finish(m.id),[m.summary.patches,m.summary.flagged,tally(m)],()=>{
    $('boot').value=m.id;$('filter').value='flags';show();$('boot').scrollIntoView({block:'start'});
  });
}
for(const [key,label] of Object.entries(names))$('view').add(new Option(label,key));
for(const id of ['photo','render','photoMap','renderMap'])$(id).width=$(id).height=n;
for(const id of ['pc','rc'])$(id).width=$(id).height=step*4;
$('overall').textContent=boots.reduce((s,m)=>s+m.summary.patches,0).toLocaleString('en-US')+' patches across four boots. '+boots.reduce((s,m)=>s+m.summary.flagged,0)+' flagged for review, including '+boots.reduce((s,m)=>s+tally(m),0)+' at twice the threshold or more.';
$('boot').value=boots.some(b=>b.id===params.get('boot'))?params.get('boot'):'copper';
$('view').value=Object.hasOwn(names,params.get('view'))?params.get('view'):'back-quarter';
if($('view').value==='back-quarter')$('filter').value='seams';
if([...$('filter').options].some(o=>o.value===params.get('filter')))$('filter').value=params.get('filter');

let view,tiles,filtered,chosen,trace,request,live,model,loading;
let proofId=null,proofRun=null,ready=false;
$('proof').open=params.get('proof')==='1';
$('proof').ontoggle=()=>{
  const url=new URL(location.href);
  if($('proof').open){url.searchParams.set('proof','1');proof();}
  else url.searchParams.delete('proof');
  history.replaceState(null,'',url);
};
async function proof(){
  if(!$('proof').open||proofId===live&&live)return;
  $('proofRows').hidden=true;
  $('proofStatus').textContent='Rendering both fits…';
  if(!ready||proofRun===request)return;
  const task=proofRun=request;
  try{
    const {compare}=await import('./patch-compare.js?v=24');
    if(task.signal.aborted)return;
    const rows=await compare(live,model,task.signal);
    if(task.signal.aborted)return;
    proofId=live;
    $('proofImages').replaceChildren(rows);
    $('proofStatus').textContent='';$('proofRows').hidden=false;
  }catch{
    if(!task.signal.aborted)$('proofStatus').textContent='The comparison needs all original textures. The numeric review is available below.';
  }finally{if(task===proofRun)proofRun=null;}
}
function overview(m){
  const s=m.summary,old=s.before;
  $('model').textContent=m.sku+' · '+finish(m.id);
  $('result').textContent=s.flagged+' of '+s.patches+' patches need review across four angles. The previous fit flagged '+old.flagged+'.';
  $('checks').replaceChildren();
  if(s.quarter){
    const {before,current}=s.quarter;
    const count=b=>b.aligned+' / '+b.total;
    row('checks','Under laces · within '+current.tolerance+' px',[count(before),count(current)],()=>jump('back-quarter','panel'),current.flagged);
    row('checks','Bright bands beside stitches',[before.flares,current.flares],()=>jump('back-quarter','panel'),current.flares>0);
  }
  for(const a of s.seams)row('checks',seamNames[a.key],[old.seams.find(b=>b.key===a.key).longest,a.longest],
    ()=>jump('back-quarter',a.key),a.flagged);
  for(const [key,label] of Object.entries({sole:'Heel · sole',arch:'Heel · arch',bottom:'Heel · straight below'}))
    row('checks',label,[old.matteAreas[key]+' px',s.matteAreas[key]+' px'],()=>jump('sole','heel'),s.matteAreas[key]>=policy.neutralArea);
}
function jump(angle,part){
  $('view').value=angle;$('filter').value=part==='heel'?'flags':'seams';
  show(part);$('boot').scrollIntoView({block:'start'});
}
function distanceTo(tile,x,y){return Math.hypot(tile.x+step/2-x,tile.y+step/2-y);}
function closest(x,y,items=tiles){
  return items.reduce((a,b)=>distanceTo(a,x,y)<distanceTo(b,x,y)?a:b);
}
function focusRun(key){
  let longest=[],run=[];
  for(const station of trace.find(([id])=>id===key)?.[1]||[]){
    if(station[2]===1){run.push(station);if(run.length>longest.length)longest=run;}
    else run=[];
  }
  if(!longest.length&&key==='panel'){
    const first=trace.find(([id])=>id===key)?.[1][0];
    if(first)return closest(first[0],first[1]);
  }
  if(longest.length){
    const [x,y]=longest[Math.floor(longest.length/2)];return closest(x,y);
  }
}
function refilter(part){
  const kind=$('filter').value;
  const traced=trace.flatMap(([,pts])=>pts).map(([x,y])=>closest(x,y));
  filtered=tiles.filter(t=>kind==='every'||(kind==='seams'?traced.includes(t):kind==='flags'?t.flags.length:t.flags.includes(kind)));
  chosen=(kind==='seams'?focusRun(part||'stay'):part==='heel'?closest(446,940):null)||filtered[0]||tiles[0];
  update();
}
function map(id){
  const c=ctx(id+'Map');
  c.clearRect(0,0,n,n);
  if(!$('grid').checked)return;
  if($('filter').value==='seams'){
    for(const [,pts] of trace)for(const [x,y,weak] of pts){
      if(weak<0)continue;
      c.fillStyle=weak?'#ff6521':'#3adfce';c.strokeStyle='#252c33';c.lineWidth=1.5;
      c.beginPath();c.arc(x,y,weak?6:4,0,Math.PI*2);c.fill();c.stroke();
    }
  }else for(const t of filtered){
    c.fillStyle=t.priority>=2?'#e6302959':t.flags.length?'#fa982e3d':'#ffffff0a';
    c.fillRect(t.x,t.y,step,step);c.lineWidth=2;
    c.strokeStyle=t.priority>=2?'#df251f':t.flags.length?'#ff9a37':'#77899966';
    c.strokeRect(t.x+1,t.y+1,step-2,step-2);
  }
  c.strokeStyle='#fff';c.lineWidth=13;c.strokeRect(chosen.x,chosen.y,step,step);
  c.strokeStyle='#0861e5';c.lineWidth=7;c.strokeRect(chosen.x,chosen.y,step,step);
}
function crop(id){
  const c=ctx(id==='photo'?'pc':'rc');c.clearRect(0,0,step*4,step*4);
  c.drawImage($(id),chosen.x,chosen.y,step,step,0,0,step*4,step*4);
}
function update(){
  const i=filtered.indexOf(chosen),len=filtered.length,kind=$('filter').value;
  $('position').textContent=i<0?'Selected patch':(i+1)+' / '+len+' patches';
  $('prev').disabled=$('next').disabled=len<1;
  const legend=kind==='seams'?'Orange dots need review. Teal dots passed the stitch check.':'Orange marks a flag. Red marks twice the limit. '+(len?'':'No matches in this view.');
  $('legend').textContent=$('grid').checked?legend+' Select a patch on either image.':'Map hidden · Select either image to change the close-up.';
  $('values').replaceChildren();
  for(const [k,label] of Object.entries(labels)){
    const value=chosen[k],line=document.createElement('div'),b=document.createElement('b');
    line.className='readout'+(chosen.flags.includes(k)?' flag':'');
    b.textContent=value==null?'—':k==='color'?value.toFixed(1):pct(value);
    line.append(label,b);$('values').append(line);
  }
  $('note').textContent='At ('+chosen.x+', '+chosen.y+') · '+(chosen.was==null?'':chosen.was.toFixed(2)+'× → ')+chosen.priority.toFixed(2)+'× the review threshold. '+(chosen.flags.length?'Check '+chosen.flags.map(f=>labels[f].toLowerCase()).join(' and ')+'.':'No patch flag.');
  for(const id of axes){map(id);crop(id);}
  const url=new URL(location.href);
  url.search=new URLSearchParams({boot:$('boot').value,view:view.key,filter:kind,at:chosen.x+'-'+chosen.y});
  keepUpper(url);
  if($('proof').open)url.searchParams.set('proof','1');
  history.replaceState(null,'',url);
}
function advance(d){
  const i=filtered.indexOf(chosen);
  chosen=filtered[((i<0?(d>0?-1:0):i)+d+filtered.length)%filtered.length];update();
}
$('prev').onclick=()=>advance(-1);$('next').onclick=()=>advance(1);
$('grid').onchange=update;
for(const id of axes)$(id+'Map').onclick=e=>{
  const b=e.currentTarget.getBoundingClientRect();
  chosen=closest(n*(e.clientX-b.x)/b.width,n*(e.clientY-b.y)/b.height);update();
};
$('filter').onchange=()=>{
  if($('filter').value==='seams'&&!trace.length){$('view').value='back-quarter';show();}
  else refilter();
};
$('boot').onchange=$('view').onchange=()=>show();

// Recreate the photographed framing used by the offline report. Only the
// numeric snapshot travels with the site. The runtime uses live textures.
async function show(part,at){
  const m=boots.find(b=>b.id===$('boot').value);
  view=m.views.find(v=>v.key===$('view').value);
  tiles=view.tiles.map(([x,y,priority,flags,shape,color,lost,added,was])=>({x,y,priority,flags,shape,color,lost,added,was})).sort((a,b)=>b.priority-a.priority);
  trace=view.seams||[];
  if(!trace.length&&$('filter').value==='seams')$('filter').value='flags';
  if(live!==m.id)selectUpper(m.id,m.summary.quarter,()=>jump('back-quarter','panel'));
  overview(m);refilter(part);
  const selected=tiles.find(t=>t.x+'-'+t.y===at);
  if(selected){chosen=selected;update();}
  const entry=photoTour(fits[m.id]).find(t=>t.key===view.key);
  const {yaw,pitch,crop:box}=targetAtAngle(entry,entry.crop.polar?-entry.pitch:0);
  $('source').href=box.source;
  $('turn').href='./?boot='+m.id+'&view='+view.key+'&expand=1&snap=1#boots';
  for(const id of axes){ctx(id).clearRect(0,0,n,n);crop(id);$(id+'Status').textContent='Loading…';}
  $('live').textContent='Measurements come from a fixed 1024 px review. Live textures and lighting can differ.';
  ready=false;request?.abort();
  const {signal}=request=new AbortController();
  if(live!==m.id){
    if(model)releaseIron(model);
    live=m.id;model=null;loading=loadFitted(live);
    proofId=null;proof();
  }
  const photo=cropPhoto(box,signal).catch(()=>null);
  try{
    const mesh=await loading;
    if(signal.aborted)return;
    model=mesh;
    const frame=frameBounds(projectedBounds(mesh.mesh.v,yaw,pitch),n,n);
    async function original(){
      const img=await photo;
      if(signal.aborted)return;
      if(!img){$('photoStatus').textContent='Photo unavailable · Open source below';return;}
      const [, ,cw,ch]=box.box,scale=Math.min(frame.w/cw,frame.h/ch)*(box.scale??1);
      const w=Math.round(cw*scale),h=Math.round(ch*scale);
      ctx('photo').drawImage(img,Math.floor((n-w)/2),Math.floor((n-h)/2),w,h);crop('photo');$('photoStatus').textContent='';
    }
    function draw(){
      const c=ctx('render'),pixels=c.createImageData(n,n);
      renderIron(mesh,n,n,yaw,pitch,frame.scale,pixels.data,'still',frame.x,frame.y);
      c.putImageData(pixels,0,0);crop('render');
    }
    const src=original();
    if(!mesh.textures[0]){draw();$('renderStatus').textContent='Loading textures…';}
    await finishIron(mesh,()=>{},signal);
    if(signal.aborted)return;
    draw();
    $('renderStatus').textContent=mesh.textures.slice(0,4).filter(Boolean).length===4?'':'Partial textures · See offline measurements';
    ready=true;proof();await src;
    if(!signal.aborted)showUpper(mesh,view.key==='back-quarter'&&!$('photoStatus').textContent?frame:null);
  }catch{
    if(!signal.aborted){$('renderStatus').textContent='Model unavailable';$('photoStatus').textContent='Open source below';live=null;$('upperStatus').textContent='Comparison unavailable';$('proofStatus').textContent='Comparison unavailable';}
  }
}
show($('view').value==='sole'?'heel':params.get('upper')==='back'?'panel':null,params.get('at'));
