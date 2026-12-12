import {loadIron,finishIron,refineIron} from './iron.js?v=11';

const el=id=>document.getElementById(id);
const cams=Array.from(document.querySelectorAll('nav [role=group] button'));
const split=el('split'),status=el('status'),plain=el('plain');
const abort=new AbortController();
const poses=[
  [Math.PI/2-.055,.245,950,830,12,1.39],
  [Math.PI-.76,.18,910,843,8,1.17],
  [Math.PI/2,Math.PI/2,925,825,10,1.42]
];
let angle=0,shape=false,models,textures,job=0,loading=true;
function slide(value){
  split.value=value;
  el('divider').hidden=value===0||value===100;
  el('stage').style.setProperty('--split',value+'%');
  split.setAttribute('aria-valuetext',value+'% before, '+(100-value)+'% after');
  el('old').setAttribute('aria-pressed',value===100);
  el('new').setAttribute('aria-pressed',value===0);
}
split.oninput=()=>slide(split.valueAsNumber);
el('old').onclick=()=>slide(split.valueAsNumber===100?50:100);
el('new').onclick=()=>slide(split.valueAsNumber===0?50:0);
slide(50);
for(const [i,b] of cams.entries())b.onclick=()=>{
  angle=i;cams.forEach((btn,j)=>btn.setAttribute('aria-pressed',j===i));render();
};
plain.onclick=()=>{
  shape=!shape;plain.setAttribute('aria-pressed',shape);render();
};
function message(){
  status.textContent=shape?'Geometry and lighting only. Tap Shape only again to restore the leather.':
    loading?'Loading the leather from Red Wing…':
    textures[0]&&textures[3]&&textures[1]?'Same camera and lighting. Tap the selected button again to restore the split.':
    'Some photos could not load. The same fallback materials are used on both sides.';
}
// Align both cameras to one physical point. The slider only clips two
// finished frames. Turning or changing materials interrupts both renders.
function render(){
  if(!models)return;
  const id=++job;
  const [yaw,pitch,X,Y,Z,scale]=poses[angle];
  const ca=Math.cos(yaw),sa=Math.sin(yaw),ct=Math.cos(pitch),st=Math.sin(pitch);
  const x=(642-X)/550,y=(Y-703)/550,z=Z/550,d=ca*z-sa*x;
  const w=el('after').width,h=el('after').height;
  const size=w*scale,k=size/(1+.059*sa*sa)/(1-.177*(d*ct-y*st));
  const dx=-k*(ca*x+sa*z),dy=-k*(ct*y+st*d);
  const maps=shape?[null,null,null,null]:textures;
  const pair=models.map((m,j)=>{
    const ctx=el(j?'after':'before').getContext('2d'),img=ctx.createImageData(w,h);
    m.textures=maps;
    return {ctx,img,steps:refineIron(m,w,h,yaw,pitch,size,img.data,dx,dy)};
  });
  function tick(){
    if(id!==job||abort.signal.aborted)return;
    // Advance equal, bounded strips. Swap both results together.
    const done=pair.map(v=>v.steps.next().done);
    if(!done.every(Boolean)){requestAnimationFrame(tick);return;}
    for(const {ctx,img} of pair)ctx.putImageData(img,0,0);
    message();
  }
  requestAnimationFrame(tick);
}
async function start(){
  models=await Promise.all([loadIron(true),loadIron()]);
  textures=models[1].textures;
  // Share one set of live textures. The heel is outside the crop.
  const source={textures:[null,null,null,null]};
  render();
  await finishIron(source,()=>{},abort.signal,false,[0,1,3]);
  if(abort.signal.aborted)return;
  textures=source.textures;
  loading=false;render();
}
window.addEventListener('pagehide',e=>{if(!e.persisted)abort.abort();});
start().catch(()=>{status.textContent='The comparison could not load. Reload to try again.';});
