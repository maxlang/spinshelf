import {aim,closeups} from './iron-views.js';
import {loadIron,finishIron,refineIron,seamDetail} from './iron.js?v=12';

const el=id=>document.getElementById(id);
const cams=Array.from(document.querySelectorAll('nav [role=group] button'));
const split=el('split'),status=el('status'),plain=el('plain');
const abort=new AbortController();
const inspect=el('inspect');
const captions=[
  ['The turn around each hook','The lace curls under a folded metal lip. Rotate the boot in 3D to see the highlights travel across the curved surface.'],
  ['Two colors of yarn','Follow the dark and copper strands across the tongue. The weave turns with the cord as it passes through each rolled eyelet.'],
  ['Four rows of stitching','The threads follow the curve of the toe. Each stitch sits in a shallow channel, with a darker point where it enters the leather.'],
  ['Where the panels meet','The original side photo supplies the contrasting thread. After you zoom in, a higher-resolution crop brings out the separate stitches.']
];
const poses=inspect?closeups:[
  [null,Math.PI/2-.055,.245,950,830,12,1.39],
  [null,Math.PI-.76,.18,910,843,8,1.17],
  [null,Math.PI/2,Math.PI/2,925,825,10,1.42]
];
let angle=0,shape=false,models,textures,job=0,loading=true,seamPending=true,seamStarted=false;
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
slide(inspect?0:50);
for(const [i,b] of cams.entries())b.onclick=()=>{
  if(inspect){
    inspect.href='./?boot=iron&expand=1&view='+poses[i][0]+'#aisle';
    el('feature').textContent=captions[i][0];el('note').textContent=captions[i][1];
  }
  angle=i;cams.forEach((btn,j)=>btn.setAttribute('aria-pressed',j===i));render();
};
if(plain)plain.onclick=()=>{
  shape=!shape;plain.setAttribute('aria-pressed',shape);render();
};
function message(){
  status.textContent=shape?'Geometry and lighting only. Tap Shape only again to restore the leather.':
    loading?'Loading the leather from Red Wing…':
    inspect&&angle===3&&seamPending?'Loading the detailed side seam…':
    inspect&&angle===3&&!models[1].finish.seams?'Showing the standard side texture. The larger crop is unavailable.':
    inspect&&textures[0]&&textures[3]?'Both views are 3D. Tap the selected button again to restore the split.':
    textures[0]&&textures[3]&&textures[1]?'Same camera and lighting. Tap the selected button again to restore the split.':
    'Some photos could not load. Showing the available materials.';
}
// Align both cameras to one physical point. The slider only clips two
// finished frames. Turning or changing materials interrupts both renders.
function render(){
  if(!models)return;
  if(inspect&&angle===3&&!loading&&!seamStarted){
    seamStarted=true;
    seamDetail({textures,finish:models[1].finish},abort.signal).then(()=>{
      seamPending=false;
      if(!abort.signal.aborted&&angle===3)render();
    });
  }
  const id=++job;
  const [,yaw,pitch]=poses[angle],scale=poses[angle][6];
  const w=el('after').width,h=el('after').height;
  const size=w*scale,{x:dx,y:dy}=aim(poses[angle],size);
  const maps=shape?[null,null,null,null]:textures;
  const pair=models.map((m,j)=>{
    const ctx=el(j?'after':'before').getContext('2d'),img=ctx.createImageData(w,h);
    m.textures=maps;
    return {ctx,img,steps:refineIron(m,w,h,yaw,pitch,size,img.data,dx,dy)};
  });
  function tick(){
    if(id!==job||abort.signal.aborted)return;
    // Advance one strip on each side and swap both results together.
    const done=pair.map(v=>v.steps.next().done);
    if(!done.every(Boolean)){requestAnimationFrame(tick);return;}
    for(const {ctx,img} of pair)ctx.putImageData(img,0,0);
    message();
  }
  requestAnimationFrame(tick);
}
async function start(){
  models=await Promise.all(inspect?[loadIron(false,true),loadIron()]:[loadIron(true),loadIron(false,true)]);
  textures=models[1].textures;
  // Share one set of live textures. The heel is outside the crop.
  const source={textures:[null,null,null,null],finish:models[1].finish};
  render();
  await finishIron(source,()=>{},abort.signal,false,inspect?[0,3,4]:[0,1,3]);
  if(abort.signal.aborted)return;
  textures=source.textures;
  loading=false;render();
}
window.addEventListener('pagehide',e=>{if(!e.persisted)abort.abort();});
start().catch(()=>{status.textContent='The comparison could not load. Reload to try again.';});
