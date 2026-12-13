import {fits} from './boot-fits.js?v=21';
import {inputs} from './sole-sources.js';
import {readChart,outsoleMap} from './outsole.js?v=18';
import {contactProfile,fitOutsole} from './sole-fit.js';
import {turntable} from './turntable.js?v=17';
import {renderIron,refineIron} from './iron.js?v=21';
import {motionQuality,motionScale} from './motion-quality.js';
import {projectedBounds} from './inspection.js';

const $=id=>document.getElementById(id),stage=$('stage'),compare=$('compare');
const half=Math.PI/2,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const models=[...document.querySelectorAll('#models button')],places=[...document.querySelectorAll('#places button')];
const quality=motionQuality();
let canvas=stage.querySelector('canvas'),gpu,model,image,request,original=false,part='full';
let angle=0,tilt=.24,pointer,raf,job;
function cancel(){
  cancelAnimationFrame(raf);cancelAnimationFrame(job);raf=job=0;
}
function replaceCanvas(){
  gpu?.dispose();gpu=null;
  const next=canvas.cloneNode(false);
  canvas.replaceWith(next);canvas.width=0;canvas=next;
}
function schedule(){
  cancelAnimationFrame(job);
  if(!raf)raf=requestAnimationFrame(draw);
}
function draw(t){
  raf=0;
  if(!model)return;
  const active=pointer&&!original;
  if(active)quality.observe(t);else quality.pause();
  const W=stage.clientWidth,H=stage.clientHeight;
  const vertical=part!=='full'||H>W;
  const scale=original?Math.min(3,Math.sqrt(1700000/(W*H))):gpu?
    motionScale(W*H,devicePixelRatio,quality.tier,true,!active):
    active?motionScale(W*H,devicePixelRatio,quality.tier,false):Math.min(2.5,Math.sqrt(700000/(W*H)));
  const w=Math.round(scale*W),h=Math.round(scale*H),offset=part==='full'?24*scale:0;
  const map=model.textures[1];
  const at={full:.5,tread:.256,middle:.574,heel:.85}[part];
  const target=model.stations.reduce((a,b)=>Math.abs(a.s-at)<Math.abs(b.s-at)?a:b);
  const viewWidth=(part==='middle'?.295:.40);
  const base=Math.min((vertical?w:h-offset*2)*.93/(map.width/map.height),(vertical?h-offset*2:w)*.92);
  const long=part==='full'?base:w/viewWidth;
  if(original){
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#f2f2f2';ctx.fillRect(0,0,w,h);ctx.translate(w/2,h/2+offset);
    if(!vertical)ctx.rotate(-half);
    const center=part==='full'?model.middle:(target.a+target.b)/2;
    const factor=long/map.height;
    ctx.scale(factor,factor);
    ctx.drawImage(image,-center+image.origin,-map.top-at*map.height);
    return;
  }
  const yaw=(vertical?half:0)+angle,pitch=-half+tilt;
  const ca=Math.cos(yaw),sa=Math.sin(yaw),ct=Math.cos(pitch),st=Math.sin(pitch);
  let size,x,y;
  if(part==='full'){
    const box=projectedBounds(model.mesh.v,yaw,pitch);
    size=Math.min(.93*w/box.w,.925*(h-offset*2)/box.h);
    x=-box.cx*size;y=-box.cy*size+offset;
  }else{
    const X=(target.s-.5)*1.58,Y=target.height*1.58,Z=((target.a+target.b)/2-model.middle)*1.58/model.span;
    const z=ca*Z-sa*X;
    size=long*(1+.059*sa*sa)*(1-.177*(ct*z-st*Y))/1.58;
    x=-(ca*X+sa*Z)*long/1.58;y=-(ct*Y+st*z)*long/1.58;
  }
  if(gpu){
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    try{if(gpu.render(yaw,pitch,size,x,y))return;}catch{}
    replaceCanvas();
  }
  const ctx=canvas.getContext('2d'),out=ctx.createImageData(w,h);
  function show(){
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    ctx.putImageData(out,0,0);
  }
  if(active){renderIron(model,w,h,yaw,pitch,size,out.data,'motion',x,y);show();return;}
  const steps=refineIron(model,w,h,yaw,pitch,size,out.data,x,y);
  function next(){if(steps.next().done)show();else job=requestAnimationFrame(next);}
  next();
}
function switchView(){
  cancel();replaceCanvas();
  if(!original){
    try{gpu=turntable(canvas,model,()=>{replaceCanvas();schedule();});}catch{replaceCanvas();}
  }
  $('type').textContent=original?'Red Wing photo':'3D estimate';
  compare.textContent=original?'See 3D':'See photo';
  canvas.ariaLabel=original?'Original Red Wing outsole photo':'3D outsole estimate. Drag or use the arrow keys to tilt.';
  $('status').textContent=original?'Original gallery photo. Choose a section to inspect the details.':
    'Drag to tilt · Tap the selected section to reset · '+model.textures[1].height.toLocaleString('en-US')+' pixels from toe to heel';
  schedule();
}
async function choose(record){
  request?.abort();cancel();replaceCanvas();model=pointer=null;
  if(image)image.width=0;
  image=null;angle=0;tilt=.24;
  request=new AbortController();
  const {signal}=request;
  $('loading').hidden=false;$('loading').textContent='Measuring the sole…';
  const fit=Object.values(fits).find(item=>item.sku===record.id);
  $('wholeBoot').href=fit?'./?boot='+fit.id+'&expand=1&view=tread#aisle':'./#aisle';
  $('wholeBoot').textContent=fit?'Full boot':'All boots';
  $('source').href=record.source;$('status').textContent='';
  for(const b of models)b.setAttribute('aria-pressed',b.dataset.id===record.id);
  for(const b of [...places,compare])b.disabled=true;
  try{
    const profile=contactProfile(await readChart(record.side,signal));
    let shot;
    try{shot=await readChart(record.sole.replace('1200x1200','2400x2400'),signal);}
    catch{signal.throwIfAborted();shot=await readChart(record.sole,signal);}
    signal.throwIfAborted();
    const {pixels,size}=shot;
    const map=outsoleMap(pixels,size);
    model=fitOutsole(map,profile);
    // Retain only the original strip for comparison. No lighting, cleanup
    // or artificial detail on this view.
    image=document.createElement('canvas');image.origin=Math.max(0,map.left-Math.ceil(.07*size));
    image.width=map.width+2*(map.left-image.origin);image.height=size;
    image.getContext('2d').putImageData(new ImageData(pixels,size,size),-image.origin,0);
    $('loading').hidden=true;
    for(const b of [...places,compare])b.disabled=false;
    switchView();
  }catch{
    if(!signal.aborted)$('loading').textContent='Could not verify both views. Try again or open the Red Wing listing below.';
  }
}
for(const b of models)b.onclick=()=>{
  history.replaceState(null,'','#'+b.dataset.id);
  choose(inputs.find(r=>r.id===b.dataset.id));
};
for(const b of places)b.onclick=()=>{
  part=b.dataset.section;
  angle=0;tilt=part==='full'?.24:0;
  for(const c of places)c.setAttribute('aria-pressed',c===b);
  schedule();
};
compare.onclick=()=>{original=!original;pointer=null;switchView();};
stage.onpointerdown=e=>{
  if(e.target!==canvas||original||!model||pointer)return;
  stage.setPointerCapture(e.pointerId);
  pointer={id:e.pointerId,x:e.clientX,y:e.clientY,angle,tilt};
};
stage.onpointermove=e=>{
  if(e.pointerId!==pointer?.id)return;
  angle=clamp(pointer.angle+(e.clientX-pointer.x)/stage.clientWidth*2,-1.12,1.12);
  tilt=clamp(pointer.tilt+(e.clientY-pointer.y)/stage.clientHeight*2,-1.01,1.01);
  schedule();
};
stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
  if(e.pointerId===pointer?.id){pointer=null;schedule();}
};
stage.onkeydown=e=>{
  if(original||!model||!e.key.startsWith('Arrow'))return;
  e.preventDefault();
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')angle=clamp(angle+(e.key==='ArrowRight'?.14:-.14),-1.12,1.12);
  else tilt=clamp(tilt+(e.key==='ArrowDown'?.14:-.14),-1.01,1.01);
  schedule();
};
new ResizeObserver(schedule).observe(stage);
window.addEventListener('pagehide',e=>{if(!e.persisted){cancel();request.abort();gpu?.dispose();}});
choose(inputs.find(r=>r.id===location.hash.slice(1))??inputs.find(r=>r.id==='3345'));
