import {loadIron,finishIron,renderIron} from './iron.js?v=11';

const $=s=>document.querySelector(s);
const cards=Array.from(document.querySelectorAll('article'),el=>({
  ctx:el.querySelector('canvas').getContext('2d'),label:el.querySelector('small'),method:el.querySelector('small').textContent
}));
const outline=$('#outline'),status=$('#status');
const scratch=document.createElement('canvas');
const ctx=scratch.getContext('2d',{willReadFrequently:true});
const angles=[25,55,90],size=480,area=size*size;
let angle=1,top=0,foot=1,masks,lookup,trip,model,loaded=false;
const cancel=new AbortController();
window.addEventListener('pagehide',e=>{if(!e.persisted)cancel.abort();});
async function asset(name){
  const img=new Image();img.src='assets/iron-'+name;await img.decode();return img;
}
function pixels(img){
  scratch.width=img.width;scratch.height=img.height;
  ctx.drawImage(img,0,0);
  return ctx.getImageData(0,0,img.width,img.height).data;
}
function overlap(id,k,side,frame){
  const target=1<<(4+side);
  let union=0,both=0;
  for(let i=0;i<area;i++){
    const bits=masks[4*(k*area+i)],actual=bits&target,test=bits&(1<<id);
    if(!(actual||test))continue;
    union++;
    if(actual&&test)both++;
    if(frame)frame.set(actual&&test?[76,48,40,255]:test?[197,94,38,255]:[20,136,141,255],4*i);
  }
  return both/union;
}
function silhouettes(){
  for(let i=0;i<4;i++){
    const card=cards[i],frame=card.ctx.createImageData(size,size);
    const score=overlap(i,top,foot,frame.data);
    const mean=[0,1].reduce((n,k)=>n+overlap(i,k,0)+overlap(i,k,1),0)/4;
    card.ctx.putImageData(frame,0,0);
    card.label.textContent=Math.round(score*100)+'% here · '+Math.round(mean*100)+'% mean';
  }
  status.textContent='The mean covers both boots in both photos. Percentages describe silhouette overlap only.';
}
// Decode the saved camera coordinates. The first two methods here use
// one source profile. Lookup stores only u, v and projected coverage.
function reproject(id,tex,row){
  const view=cards[id].ctx,frame=ctx.createImageData(320,320),out=frame.data;
  scratch.width=scratch.height=320;
  for(let y=0;y<320;y++){
    for(let x=0;x<320;x++){
      const j=4*((320*row+y)*960+320*angle+x),p=4*(y*320+x);
      if(!lookup[j+2])continue;
      const u=Math.max(0,Math.min(911,Math.round(lookup[j]*1024/255+131-168)));
      const v=Math.max(0,Math.min(607,Math.round(lookup[j+1]*1024/255+192-392)));
      const q=4*(v*912+u);
      for(let k=0;k<3;k++)out[p+k]=tex?tex[q+k]:[104,76,57][k];
      out[p+3]=lookup[j+2];
    }
  }
  ctx.putImageData(frame,0,0);
  view.clearRect(0,0,size,size);view.drawImage(scratch,0,0,size,size);
}
function refresh(){
  const shapes=outline.getAttribute('aria-pressed')==='true';
  $('#chooser').hidden=$('#legend').hidden=!shapes;
  $('nav div').hidden=shapes;
  outline.textContent=shapes?'Return to renders':'Compare outlines';
  if(!masks)return;
  if(shapes){silhouettes();return;}
  for(const card of cards)card.label.textContent=card.method;
  const frame=cards[0].ctx.createImageData(size,size);
  renderIron(model,size,size,Math.PI*(1-angles[angle]/180),0,size*340/640,frame.data);
  cards[0].ctx.putImageData(frame,0,0);
  cards[1].ctx.clearRect(0,0,size,size);cards[1].ctx.drawImage(trip,angle*320,0,320,320,0,0,size,size);
  reproject(2,model.textures[0],1);
  reproject(3,model.textures[0],0);
  status.textContent=!loaded?'Loading the live leather textures…':!model.textures[0]?'Profile unavailable. Showing geometry with fallback colors.':
    'TripoSR shows its predicted colors. Depth and SHARP use the live side photo projected onto their geometry.';
}
for(const [i,group] of document.querySelectorAll('[role=group]').entries()){
  const buttons=Array.from(group.querySelectorAll('button'));
  buttons.forEach((el,index)=>el.onclick=()=>{
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(el===b)));
    if(i===0)angle=index;
    if(i===1)top=index;
    if(i===2)foot=index;
    refresh();
  });
}
outline.onclick=()=>{
  outline.setAttribute('aria-pressed',String(outline.getAttribute('aria-pressed')!=='true'));
  refresh();
};
async function start(){
  const [atlas,uv,colors,fit]=await Promise.all([asset('outlines.png'),asset('uv.png'),asset('neural.webp'),loadIron(true)]);
  masks=pixels(atlas);lookup=pixels(uv);trip=colors;model=fit;refresh();
  let leather=false;
  await finishIron(model,()=>{
    if(!leather&&model.textures[0]){leather=true;refresh();}
  },cancel.signal);
  loaded=true;refresh();
}
start().catch(()=>{status.textContent='Could not load the comparison. Please reload to try again.';});
