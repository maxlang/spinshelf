import {fits} from './boot-fits.js?v=24';
import {photoTour,targetAtAngle,detailProjection,referenceProjection} from './photo-tour.js?v=22';
import {photoLayer} from './iron-snap.js?v=22';
import {projectedBounds,frameBounds} from './inspection.js?v=10';
import {loadFitted,finishIron,renderIron,releaseIron} from './iron.js?v=24';
import {overlap} from './quality-data.js?v=24';
import {lookup} from './carry-model.js?v=22';

const $=id=>document.getElementById(id),n=420;
const port=$('actual'),ctx=$('render').getContext('2d'),pixels=ctx.createImageData(n,n);
const tours={},start={zoom:1,x:0,y:0};
for(const [id,spec] of Object.entries(fits)){
  const entries=tours[id]=photoTour(spec),aligned=entries.filter(t=>t.presentation==='aligned').length;
  const name=spec.name+' '+spec.sku,finish=lookup.get(id).finish.split(' · ').at(-1);
  $('boot').add(new Option(name+' · '+finish,id));
  const row=$('summary').insertRow(),title=document.createElement('th'),subtitle=document.createElement('small');
  title.scope='row';title.textContent=name;subtitle.textContent=finish;title.append(subtitle);row.append(title);
  const scores=Object.values(overlap[id]);
  for(const value of [aligned,entries.length-aligned,Math.min(...scores)+'–'+Math.max(...scores)+'%'])row.insertCell().textContent=value;
}
let model,request,frame,current,owner;
const layer=photoLayer(port,$('problem'),drawPhoto);
function drawPhoto(){
  if(!frame)return;
  layer.show(n/2,n/2,frame.w,frame.h,start);
  if(port.classList.contains('photographic'))$('problem').textContent='';
}
function fitPhoto(){port.style.transform='scale('+port.parentElement.clientWidth/n+')';}
new ResizeObserver(fitPhoto).observe(port.parentElement);fitPhoto();
function drawModel(){
  const t=current,v=model.mesh.v;
  frame=frameBounds(projectedBounds(v,t.yaw,t.pitch),n,n);
  const c=t.presentation==='reference'?referenceProjection(t,v,start,n,n):
    t.crop.detail?detailProjection(t,v,start,n,n):{yaw:t.yaw,pitch:t.pitch,size:frame.scale,x:frame.x,y:frame.y};
  renderIron(model,n,n,c.yaw,c.pitch,c.size,pixels.data,'still',c.x,c.y);
  ctx.putImageData(pixels,0,0);
  $('status').textContent='';
  drawPhoto();
}
async function load(id){
  request?.abort();
  if(model)releaseIron(model);
  owner=id;model=null;
  const {signal}=request=new AbortController();
  try{
    const next=await loadFitted(id);
    if(signal.aborted){releaseIron(next);return;}
    model=next;
    drawModel();
    await finishIron(next,()=>{if(!signal.aborted)drawModel();},signal);
  }catch{
    if(!signal.aborted&&!model){$('status').textContent='Model unavailable';owner=null;}
  }
}
function show(){
  const id=$('boot').value,list=tours[id],i=$('view').selectedIndex,entry=list[i];
  const t=current=targetAtAngle(entry,entry.crop.polar?-entry.pitch:0);
  t.start=start;
  const url=new URL(location.href);
  url.search=new URLSearchParams({boot:id,view:t.key});
  history.replaceState(null,'',url);
  const score=overlap[id][t.key],ref=t.presentation==='reference';
  $('count').textContent=(i+1)+' / '+list.length;
  $('source').href=t.crop.source;
  $('kind').textContent=ref?'Reference photo':score!=null?'Aligned · '+score+'% outline overlap':'Aligned detail';
  const note=t.key==='top'?'The toe points up in both views. The photographed laces and collar can sit differently.':
    t.key==='collar'?'Compare the angle of the opening and the line of eyelets. The tongue and laces move between pairs.':
    t.pair==='Pair'||t.key==='pair'?'The photo shows two boots. The model follows the angle of the nearer boot.':
    ref?'The camera follows this photo as closely as possible. The crop or shape may shift when you turn the boot.':
    t.crop.detail?'This crop uses the same angle as its full view. Compare the landmarks around the center.':
    'Compare the toe, heel and shaft edges. The percentage measures how much the two outlines overlap.';
  $('description').textContent=(t.mirror?'The source photo is mirrored for this angle. ':'')+note;
  $('inspect').href='./'+url.search+'&expand=1&snap=1#boots';
  ctx.clearRect(0,0,n,n);frame=null;
  $('status').textContent='Loading model…';
  layer.load(t).then(()=>{if(t===current&&$('problem').textContent.includes('unavailable'))$('problem').textContent='Photo unavailable';});
  if(owner!==id)load(id);
  else if(model)drawModel();
}
function selectBoot(key){
  const list=tours[$('boot').value];
  $('view').replaceChildren(...list.map(t=>new Option(t.label+(t.mirror?' · Mirrored':''),t.key)));
  if(list.some(t=>t.key===key))$('view').value=key;
  show();
}
// Keep both images in the same 420 px coordinate system. A CSS wipe
// works with remote images without re-encoding or exporting the photo.
const slider=$('split').querySelector('input');
slider.oninput=()=>$('pair').style.setProperty('--split',slider.value+'%');
$('toggle').onclick=()=>{
  const on=$('pair').classList.toggle('wipe');
  $('toggle').setAttribute('aria-pressed',String(on));
  $('toggle').textContent=on?'View side by side':'Slide to compare';
  $('hint').hidden=$('split').hidden=!on;
  fitPhoto();
};
function step(d){
  const field=$('view');
  field.selectedIndex=(field.selectedIndex+field.length+d)%field.length;
  show();
}
$('boot').onchange=()=>selectBoot($('view').value);
$('view').onchange=show;
$('prev').onclick=()=>step(-1);
$('next').onclick=()=>step(1);
const params=new URLSearchParams(location.search);
$('boot').value=Object.hasOwn(fits,params.get('boot'))?params.get('boot'):'black';
selectBoot(params.get('view')??'top');
