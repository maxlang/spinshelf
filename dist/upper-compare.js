import {upperViews as shots} from './upper-views.js';
// Only the diagnostic page loads a second mesh. The two cameras share
// the source images, while the geometry and light bakes are independent.
import {decodeIron,renderIron,releaseIron} from './iron.js?v=23';
import {aim} from './iron-views.js?v=17';
import {upper} from './upper-data.js?v=23';

const $=id=>document.getElementById(id);
const panel=$('upper'),message=$('upperStatus'),frames=$('upperFrames');
const buttons=[...panel.querySelectorAll('[data-shot]')];
const requested=new URL(location.href).searchParams.get('upper');
let shot=Object.hasOwn(shots,requested)?requested:'seam';
let selected,current,previous,request,sequence=0;
panel.open=!!requested;
function release(){
  sequence++;
  request?.abort();request=null;
  if(previous)releaseIron(previous);
  previous=null;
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
  $('upperCheck').textContent=shot==='lace'?
    'The leather doubled back at '+a.reversed+' of '+b.probes+' points under the lowest lace. '+(b.reversed?b.reversed+' overlaps remain.':'The new fit cleared all '+b.probes+' points.'):
    shot==='inside'?'Estimated grain stretch fell from '+a.grain.toFixed(2)+'× to '+b.grain.toFixed(2)+'× across the side panel.':
    'Largest gap along the stitched edge fell from '+pct(a.max)+' to '+pct(b.max)+' of boot length.';
  $('upperTurn').href='./?boot='+selected+'&expand=1&view='+shots[shot][0]+'#boots';
}
export function selectUpper(id){
  release();current=null;selected=id;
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
async function loadOld(id,signal){
  const read=async suffix=>{
    const res=await fetch(new URL('assets/'+id+'-v22'+suffix+'.bin',import.meta.url),{signal});
    if(!res.ok)throw Error('Missing baseline');
    return res.arrayBuffer();
  };
  const [bytes,light]=await Promise.all([read(''),read('-light')]);
  signal.throwIfAborted();
  const old=decodeIron(bytes,false,id);
  old.light=new Uint8Array(light);
  old.legacyUpper=true;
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
async function compare(){
  if(!current||panel.hidden||!panel.open)return;
  const token=++sequence;
  message.textContent='Rendering the same angle on both fits…';
  try{
    if(!previous){
      request?.abort();request=new AbortController();
      const old=await loadOld(selected,request.signal);
      if(token!==sequence){releaseIron(old);return;}
      previous=old;
      previous.textures=current.textures.slice();
      previous.finish.grain=current.finish.grain;
      previous.finish.photoGrain=current.finish.photoGrain;
    }
    await new Promise(resolve=>requestAnimationFrame(resolve));
    if(token!==sequence)return;
    const pose=shots[shot];
    draw($('upperOld'),previous,pose);
    draw($('upperNew'),current,pose);
    frames.hidden=false;
    message.textContent=current.textures[0]&&current.finish.photoGrain?'':'Some source textures are unavailable. Both fits use the same fallback materials.';
  }catch{
    if(token!==sequence)return;
    frames.hidden=true;
    message.textContent='The close-ups could not load. The measurements below are available offline.';
  }
}
export function showUpper(model){
  if(current===model&&previous)return;
  current=model;compare();
}
panel.ontoggle=()=>{sync();if(panel.open)compare();else release();};
for(const button of buttons)button.onclick=()=>{
  shot=button.dataset.shot;sync();compare();
};
