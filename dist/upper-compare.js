import {upperViews as shots} from './upper-views.js?v=24';
// Only the diagnostic page loads a second mesh. The two cameras share
// the source images, while the geometry and light bakes are independent.
import {decodeIron,renderIron,releaseIron} from './iron.js?v=24';
import {aim} from './iron-views.js?v=17';
import {upper} from './upper-data.js?v=24';

const $=id=>document.getElementById(id);
const panel=$('upper'),message=$('upperStatus'),frames=$('upperFrames');
const buttons=[...panel.querySelectorAll('[data-shot]')];
const requested=new URL(location.href).searchParams.get('upper');
let shot=Object.hasOwn(shots,requested)?requested:'seam';
let selected,current,previous,request,sequence=0;
let quarter,goBack,photoFrame,reference=false;
const photoButton=$('upperReference');
const version=()=>shot==='back'?'v23':'v22';
panel.open=!!requested;
function release(){
  sequence++;
  request?.abort();request=null;
  if(previous)releaseIron(previous);
  previous=null;reference=false;photoButton.hidden=true;
  frames.hidden=true;
}
export function keepUpper(url){
  if(panel.open&&!panel.hidden)url.searchParams.set('upper',shot);
  else url.searchParams.delete('upper');
}
const pct=x=>(x/872*100).toFixed(2)+'%';
function sync(){
  const url=new URL(location.href);
  keepUpper(url);history.replaceState(null,'',url);
  for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.shot===shot));
  if(!upper[selected])return;
  const {previous:a,current:b}=upper[selected];
  const back=shot==='back';
  $('panelInfo').hidden=!back;
  $('upperLabel').textContent=reference?'Source photo':'Before · '+version();
  photoButton.hidden=!back||!photoFrame||frames.hidden;
  photoButton.textContent=reference?'Show v23':'Show photo';
  $('upperCheck').textContent=shot==='lace'?
    'The leather doubled back at '+a.reversed+' of '+b.probes+' points under the lowest lace. '+(b.reversed?b.reversed+' overlaps remain.':'The new fit cleared all '+b.probes+' points.'):
    shot==='inside'?'Estimated grain stretch fell from '+a.grain.toFixed(2)+'× to '+b.grain.toFixed(2)+'× across the side panel.':
    'Largest gap along the stitched edge fell from '+pct(a.max)+' to '+pct(b.max)+' of boot length.';
  if(back){
    const {before,current:c}=quarter;
    $('upperCheck').textContent=c.aligned+' of '+c.total+' stitches within '+c.tolerance+' px of the photo. '+
      (c.max===null?'Some stitches could not be traced. ':'Largest offset fell from '+before.max+' to '+c.max+' px. ')+
      'Bright spots beside the row fell from '+before.flares+' to '+c.flares+'.';
    $('panelInfo').textContent='The same photo supplies the texture and the reference for this angle. '+
      'When the boot turns, '+quarter.tracked+' of '+(quarter.angles*c.total)+' stitch positions stay within '+c.tolerance+
      ' px of where the mesh predicts across '+quarter.angles+' nearby views.';
  }
  $('upperTurn').href='./?boot='+selected+'&expand=1&view='+shots[shot][0]+'#boots';
}
export function selectUpper(id,check,selectRear){
  release();current=null;photoFrame=null;selected=id;quarter=check;goBack=selectRear;
  panel.querySelector('[data-shot=back]').hidden=!quarter;
  if(shot==='back'&&!quarter)shot='seam';
  const data=upper[id];
  panel.hidden=!data;
  if(!data)return;
  const {previous:a,current:b}=data;
  $('upperInfo').textContent='Both sides · '+b.stations+' edge measurements and '+b.samples.toLocaleString('en-US')+' surface samples. A small curl remains beside the tongue.';
  $('upperNumbers').replaceChildren();
  for(const [key,label,format] of [
    ['max','Largest gap',pct],['bend','Side bend',n=>n.toFixed(1)+'°'],['grain','Grain stretch',n=>n.toFixed(2)+'×'],
    ['reversed','Double hits',n=>n+' / '+b.probes]
  ]){
    const tr=$('upperNumbers').insertRow(),th=document.createElement('th');
    th.scope='row';th.textContent=label;tr.append(th);
    tr.insertCell().textContent=format(a[key]);tr.insertCell().textContent=format(b[key]);
  }
  message.textContent='Loading the current fit…';
  sync();
}
async function loadOld(id,revision,signal){
  const read=async suffix=>{
    const res=await fetch(new URL('assets/'+id+'-'+revision+suffix+'.bin',import.meta.url),{signal});
    if(!res.ok)throw Error('Missing baseline');
    return res.arrayBuffer();
  };
  const [bytes,light]=await Promise.all([read(''),read('-light')]);
  signal.throwIfAborted();
  const old=decodeIron(bytes,false,id);
  old.light=new Uint8Array(light);
  old.revision=revision;old.legacyUpper=revision==='v22';
  return old;
}
function draw(canvas,model,pose){
  const [,yaw,pitch,,,,zoom]=pose,scale=zoom*canvas.width;
  const {x,y}=aim(pose,scale);
  const ctx=canvas.getContext('2d'),{width:w,height:h}=canvas;
  const buf=ctx.createImageData(w,h);
  renderIron(model,w,h,yaw,pitch,scale,buf.data,'still',x,y);
  ctx.putImageData(buf,0,0);
}
// The gallery crop and the two fits use identical yaw and pitch. Carry
// the registered scale and center over to the magnified photo as well.
function drawPhoto(canvas,pose){
  const src=$('photo'),{width:w,height:h}=canvas;
  const size=w*pose[6],{x,y}=aim(pose,size),ratio=size/photoFrame.scale;
  const c=canvas.getContext('2d');
  c.clearRect(0,0,w,h);
  c.drawImage(src,w/2+x-(src.width/2+photoFrame.x)*ratio,
    h/2+y-(src.height/2+photoFrame.y)*ratio,src.width*ratio,src.height*ratio);
}
async function compare(){
  if(!current||panel.hidden||!panel.open)return;
  const token=++sequence;
  reference=false;
  message.textContent='Rendering the same angle on both fits…';
  try{
    if(previous?.revision!==version()){
      request?.abort();request=new AbortController();
      const old=await loadOld(selected,version(),request.signal);
      if(token!==sequence){releaseIron(old);return;}
      if(previous)releaseIron(previous);
      previous=old;
      previous.textures=current.textures.slice();
      previous.finish.grain=current.finish.grain;
      previous.finish.photoGrain=current.finish.photoGrain;
    }
    await new Promise(resolve=>requestAnimationFrame(resolve));
    if(token!==sequence)return;
    const pose=shots[shot];
    draw($('upperOld'),previous,pose);
    $('upperOld').setAttribute('aria-label','Earlier 3D fit');

    draw($('upperNew'),current,pose);
    frames.hidden=false;sync();
    message.textContent=current.textures[0]&&current.finish.photoGrain&&(shot!=='back'||current.textures[2])?'':'Some source textures are unavailable. Both fits use the same fallback materials.';
  }catch{
    if(token!==sequence)return;
    frames.hidden=true;
    message.textContent='The close-ups could not load. The measurements below are available offline.';
  }
}
export function showUpper(model,frame){
  current=model;photoFrame=frame;reference=false;
  if(panel.open&&!panel.hidden){sync();compare();}
}
panel.ontoggle=()=>{sync();if(panel.open)compare();else release();};
for(const button of buttons)button.onclick=()=>{
  shot=button.dataset.shot;reference=false;frames.hidden=true;sync();
  if(shot==='back'&&$('view').value!=='back-quarter')goBack();
  else compare();
};
photoButton.onclick=()=>{
  if(!photoFrame||shot!=='back'||!current)return;
  reference=!reference;
  if(reference)drawPhoto($('upperOld'),shots.back);
  else draw($('upperOld'),previous,shots.back);
  $('upperOld').setAttribute('aria-label',reference?'Registered source photo':'Earlier 3D fit');
  sync();
};
