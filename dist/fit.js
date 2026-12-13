import {fits} from './boot-fits.js?v=24';
import {loadFitted,finishIron,releaseIron,renderIron,refineIron} from './iron.js?v=28';
import {photoTour} from './photo-tour.js';
import {cropPhoto} from './iron-snap.js';
import {partFits} from './fit-coefficients.js';
import {loadMaterials} from './fit-loading.js';
import {applyParts} from './fit-parts.js';
import {sewFit} from './fit-laces.js';
import {routes} from './fit-paths.js';
import {refit} from './refit.js';
import {views} from './fit-data.js';
import {alignment,framing,measure,projectPoint} from './fit-camera.js';
import {surface,drawSurface,clamp,yawLimit,pitchLimit} from './fit-surface.js';

const $=id=>document.getElementById(id);
const viewport=$('viewport'),canvas=$('boot'),original=$('original');
const ctx=canvas.getContext('2d'),photoCtx=original.getContext('2d');
const options=new URLSearchParams(location.search);
const valid=(key,values)=>values.includes(options.get(key))?options.get(key):values[0];
let id=valid('boot',['black','briar']),view=valid('view',views);
let mode=valid('mode',['parts','refit','store','surface','camera']);
let focus=valid('focus',['','hardware','heel','lace','front']);
if(focus==='hardware'||focus==='heel')view='back-quarter';
if(focus==='lace'||focus==='front')view='quarter';
const macro=()=>focus==='heel'||focus==='lace'||focus==='front';
if(macro()&&mode==='surface')mode='refit';
const labels={'back-quarter':'Back quarter',quarter:'Front quarter',side:'Side'};
const names={parts:'Part fit',store:'Store 3D',camera:'Camera only',refit:'Refit 3D',surface:'Photo mesh'};
const cameraName={store:'base',camera:'calibrated',refit:'camera',surface:'camera'};
const hot={
  front:[Math.PI/2,.4,655,639,-7,1.28],
  heel:[-1.52,.065,235,716,-19,3.22],
  lace:[1.84,.245,770,739,-11,2.92]
};
const selectModel=()=>mode==='parts'?optimized:mode==='store'||mode==='camera'?current:next;
let optimized,playback=0;
const last=()=>partFits[id].length-1;
let step=clamp(Math.round(Number(options.get('step')??last())),0,last());
if(!Number.isFinite(step))step=last();
$('sewn').checked=options.get('sewn')!=='off';
$('tone').checked=options.get('tone')!=='off';
$('fixed').checked=options.get('lens')==='fixed';
const stage=()=>partFits[id][step];
const pose=key=>key==='parts'?($('fixed').checked?reg.camera:stage().cameras[views.indexOf(view)]):reg[cameraName[key]];
function stopReplay(){
  clearInterval(playback);playback=0;
  $('replay').textContent='Replay';
}
function fitStep(){
  const state=stage();
  applyParts(optimized,next.mesh.v,$('tone').checked?state:{...state,tones:null});
  sewFit(optimized,next.light,$('sewn').checked?routes[id][step]:null);
}
function setStep(n){
  if(!optimized||!reg)return;
  step=n;
  fitStep();
  compare=compare==='show'?'':compare;
  scoreRows();refresh();request(true);
}
$('step').oninput=()=>{stopReplay();setStep(+$('step').value);};
$('sewn').onchange=$('tone').onchange=()=>{stopReplay();setStep(step);};
$('fixed').onchange=()=>{stopReplay();setStep(step);};
$('replay').onclick=()=>{
  if(playback){stopReplay();return;}
  if(!optimized||!reg)return;
  if(step===last())setStep(0);
  $('replay').textContent='Pause';
  playback=setInterval(()=>{
    setStep(step+1);
    if(step>=last())stopReplay();
  },900);
};
let current,next,reg,photo,relief,job,sourceJob,photoError=false;
let detail,detailJob,detailLabel,materialStatus='';
let yaw=0,pitch=0,zoom=1,panX=0,panY=0,compare='',divider=.5;
let raf=0,revision=0,rest=0,move=false,baseScale=1;
const pointers=new Map();
let gesture;
const turns=()=>Math.abs(yaw)+Math.abs(pitch)>.00001;
function buttonState(selector,active){
  for(const b of document.querySelectorAll('['+selector+']'))b.setAttribute('aria-pressed',b.getAttribute(selector)===active);
}
function clearMotion(){
  yaw=pitch=panX=panY=0;zoom=1;compare='';divider=.5;
}
function warn(text){
  $('warning').hidden=!text;
  $('warning').firstElementChild.textContent=text||'';
}
// A different pose or tied pair is useful for inspection, never as
// a registered split or depth texture. Label the source in the stage.
function reference(){
  detailJob?.abort();detail=null;
  if(!macro())return;
  const token=detailJob=new AbortController();
  const other=photoTour(fits[id]).find(t=>t.key===(focus==='heel'?'heel':'front'));
  const gallery=id==='briar'&&focus==='lace';
  const crop=gallery?{source:fits[id].gallery[2],box:[431,571,261,191]}:
    {...other.crop,box:focus==='front'?(id==='briar'?[355,274,445,575]:[452,127,497,550]):id==='briar'?[610,514,620,405]:focus==='heel'?[488,478,450,275]:[519,449,390,268]};
  detailLabel=gallery?'Red Wing · Front quarter':other.credit+' · '+(id==='briar'?'Pair':'Tied pair');
  cropPhoto({...crop,detail:true},token.signal).then(c=>{
    if(token.signal.aborted)return;
    detail=c;refresh();request();
  }).catch(()=>{
    if(!token.signal.aborted)warn('This reference could not load. The comparison models are still available.');
  });
}
function setPhoto(){
  sourceJob?.abort();
  const token=sourceJob=new AbortController();
  photo=relief=null;photoError=false;
  warn('');
  reg=alignment(current,view);
  $('source').href=reg.crop.source;
  scoreRows();
  cropPhoto(reg.crop,token.signal).then(c=>{
    if(token.signal.aborted)return;
    photo=c;refresh();request();
  }).catch(()=>{
    if(token.signal.aborted)return;
    photoError=true;compare='';if(mode==='surface')mode='refit';refresh();
    warn('The reference photo is unavailable. The 3D views still work.');request();
  });
  refresh();request();
}
function scoreRows(){
  $('rows').replaceChildren();
  for(const key of ['store','camera','refit','parts']){
    const m=key==='parts'?optimized:key==='refit'?next:current;
    const data=measure(m,reg,framing(m,pose(key)));
    if(key==='parts'){
      const iou=($('fixed').checked?stage().fixed:stage().iou)[views.indexOf(view)];
      $('quality').textContent=macro()?
        (optimized.sewn?'14 lace spans · One continuous heel seam':'Original laces and photographed heel seam'):
        labels[view]+' · '+iou.toFixed(1)+'% '+(optimized.sewn?'base ':'')+'overlap · '+data.error.toFixed(1)+' px error';
    }
    const row=document.createElement('tr');
    row.dataset.key=key;
    for(const value of [names[key],data.error.toFixed(1)+' px',data.forward+' / 7']){
      const cell=document.createElement('td');
      cell.textContent=value;row.append(cell);
    }
    $('rows').append(row);
  }
}

function refresh(){
  buttonState('data-id',id);
  buttonState('data-view',focus?'':view);
  buttonState('data-mode',mode==='camera'?'store':mode);
  buttonState('data-focus',focus);
  $('number').textContent='#'+fits[id].sku;
  $('report').textContent=labels[view]+' alignment';
  $('cameraRow').hidden=macro()||!['store','camera'].includes(mode);
  $('camera').checked=mode==='camera';
  $('steps').hidden=mode!=='parts';
  $('progress').textContent='Step '+step+' / '+last();
  $('step').max=last();$('step').value=step;
  $('step').disabled=$('replay').disabled=!optimized;
  $('sewn').disabled=$('tone').disabled=!optimized;
  $('fixed').disabled=!optimized||macro();
  $('lockRow').hidden=macro();
  for(const row of $('rows').children)row.className=row.dataset.key===mode?'sel':'';
  $('explain').textContent=macro()?
    (mode==='parts'?'Toggle Laces & stitching to compare at this angle. ':'Switch models at this angle. ')+'Photo shows a separate reference in a different pose.':
    ({parts:$('fixed').checked?'The lens and angle stay at Refit 3D while the leather and hardware move. Framing still follows the boot.':
        'Try Lace crossings or Heel seam below. Toggle Laces & stitching to see the change at any step.',
      store:'The current store model. Turn it a full 360° or isolate the camera change below.',
      camera:'The store mesh with a recalibrated lens and angle. Switch to Refit to include shape changes.',
      refit:'A full 360° model with reshaped leather and repositioned hardware. Split the view to check it against the photo.',
      surface:'One photo on a fitted depth surface. The center is the input photo. Drag up to 9° sideways or 6° vertically.'})[mode];
  $('shop').href='./?boot='+id+'&expand=1&view='+view+'#boots';
  $('audit').href='patches.html?boot='+id+'&view='+view;
  $('split').hidden=macro();
  $('split').disabled=!photo;
  $('show').disabled=macro()?!detail:!photo;
  for(const b of document.querySelectorAll('button[data-mode]'))b.disabled=b.dataset.mode==='surface'&&photoError;
  const query=new URLSearchParams({boot:id,view,mode});
  if(mode==='parts'){
    query.set('step',step);
    if(!$('sewn').checked)query.set('sewn','off');
    if(!$('tone').checked)query.set('tone','off');
    if($('fixed').checked)query.set('lens','fixed');
  }
  if(focus)query.set('focus',focus);
  history.replaceState(null,'','?'+query);
  status();
}

function status(){
  $('status').textContent=compare==='show'?(macro()?detailLabel:'Original photo'):compare==='split'?'Photo  |  '+names[mode]:names[mode];
  $('amount').textContent=zoom.toFixed(1).replace('.0','')+'×';
  $('out').disabled=zoom<=1;
  $('in').disabled=zoom>=4;
  $('hint').textContent=compare==='split'?'Slide to compare':compare==='show'?'Drag to return to 3D':
    mode==='surface'?(turns()?Math.round(yaw*180/Math.PI)+'° turn · '+Math.round(pitch*180/Math.PI)+'° tilt':'Drag for parallax'):
    materialStatus||(zoom>1?(matchMedia('(pointer:coarse)').matches?'Two fingers to pan':'Shift + drag to pan'):'Drag to rotate');
  for(const key of ['split','show'])$(key).setAttribute('aria-pressed',compare===key);
  $('handle').hidden=compare!=='split';
  $('handle').style.left=divider*100+'%';
  original.hidden=!compare;
  canvas.style.clipPath=compare==='split'?'inset(0 0 0 '+divider*100+'%)':'';
  original.style.clipPath=compare==='split'?'inset(0 '+(1-divider)*100+'% 0 0)':'';
  canvas.hidden=compare==='show';
}

async function load(){
  stopReplay();job?.abort();sourceJob?.abort();
  const token=job=new AbortController();
  const signal=token.signal;
  for(const m of [current,next])if(m)releaseIron(m);
  current=next=optimized=reg=photo=relief=null;
  step=Math.min(step,last());$('quality').textContent='';
  materialStatus='Loading leather…';photoError=false;revision++;clearMotion();warn('');
  ctx.clearRect(0,0,canvas.width,canvas.height);
  $('rows').replaceChildren();$('loader').hidden=false;$('loader').textContent='Fitting the boot…';
  reference();refresh();
  for(const b of document.querySelectorAll('[data-view]')){
    const crop=fits[id].poses[[2,1,0][views.indexOf(b.dataset.view)]].crop;
    b.firstElementChild.replaceChildren();
    cropPhoto(crop,signal,true).then(c=>{
      if(!signal.aborted)b.firstElementChild.replaceChildren(c);
    }).catch(()=>{});
  }
  try{
    const model=await loadFitted(id);
    if(signal.aborted)return;
    // Share only immutable photo inputs. Keep different vertex arrays,
    // light maps and material state for the two comparison modes.
    const variant=refit({...model,mesh:{...model.mesh,v:model.mesh.v.slice()},
      rear:model.rear.slice(),frontUV:model.frontUV.slice(),
      finish:{...model.finish,uv:model.finish.uv.slice()}});
    current=model;next=variant;
    optimized={...variant,mesh:{...variant.mesh,v:variant.mesh.v.slice()}};
    fitStep();
    setPhoto();
    const present=await loadMaterials(model,signal,slots=>finishIron(model,()=>{
      if(signal.aborted)return;
      variant.finish.grain=model.finish.grain;
      if(!move&&mode!=='surface')request();
    },signal,false,slots),()=>{materialStatus='Retrying leather…';status()});
    if(signal.aborted)return;
    materialStatus='';status();
    if(!present&&!photoError)
      warn('Some leather photographs did not load. Showing partial materials.');
  }catch(error){
    if(signal.aborted)return;
    materialStatus='';$('loader').hidden=true;
    warn('The model could not load.');console.error(error);
  }
}

// Convert from canonical audit coordinates to one resolution-independent
// viewport. Split, source and model always use the same offset and zoom.
function draw(fine,run){
  if(!current||!reg)return;
  $('loader').hidden=mode!=='surface'||!!photo||photoError;
  if(mode==='surface'&&!photo){
    $('loader').textContent='Building photo mesh…';
    ctx.clearRect(0,0,canvas.width,canvas.height);
    return;
  }
  const W=viewport.clientWidth,H=viewport.clientHeight;
  const density=fine?Math.min(devicePixelRatio||1.5,2,Math.sqrt(1450000/(W*H))):
    Math.min(1,Math.sqrt(234000/(W*H)));
  const w=Math.max(2,Math.round(W*density)),h=Math.max(2,Math.round(H*density));
  // Keep the moving frame visible while the supersampled strips finish.
  function display(image){
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    ctx.putImageData(image,0,0);
  }
  if(original.width!==w||original.height!==h){original.width=w;original.height=h;}
  let camera=pose(mode).slice(),m=selectModel();
  if(macro())camera=[...hot[focus].slice(0,2),.177,0];
  camera[0]+=yaw;camera[1]+=pitch;
  const f=framing(m,camera);
  const frameWidth=Math.max(reg.width,958),frameHeight=Math.max(reg.height,745);
  const space=Math.min(W*.96/frameWidth,(H-(W<510?106:122))/frameHeight);
  let center=[512,512];
  baseScale=mode==='surface'?space:Math.min(space,W*.97/f.w,(H-66)/f.h);
  if(focus==='hardware'){
    center=reg.targets[3];
    baseScale=Math.min(W/515,H/517);
  }else if(macro()){
    const [,,x,y,z,k]=hot[focus];
    center=projectPoint([(642-x)/550,(y-(id==='briar'?17:0)-703)/550,z/550],f);
    baseScale=Math.min(W/635,H/552)*k*535/f.scale;
  }
  const k=baseScale*zoom*density,x=(W/2+panX)*density-center[0]*k,y=(H/2+panY)*density-center[1]*k;
  const shade=$('shade');
  shade.hidden=zoom>1.1||!!focus||Math.abs(pitch)>.2;
  shade.style.cssText='left:8%;width:84%;height:8%;top:'+(H*.46+Math.min(365,f.h/2-6)*space)+'px';
  if(compare==='show'&&macro()&&detail){
    const scale=Math.max(w/detail.width,h/detail.height)*zoom;
    const dw=detail.width*scale,dh=detail.height*scale;
    photoCtx.clearRect(0,0,w,h);
    photoCtx.drawImage(detail,(w-dw)/2+panX*density,(h-dh)/2+panY*density,dw,dh);
    return;
  }
  if(compare&&photo){
    photoCtx.clearRect(0,0,w,h);
    photoCtx.imageSmoothingQuality='high';
    photoCtx.drawImage(photo,x+reg.x*k,y+reg.y*k,reg.width*k,reg.height*k);
  }
  if(compare==='show')return;
  const image=ctx.createImageData(w,h);
  if(mode==='surface'){
    if(!relief){
      const tex=photo.getContext('2d').getImageData(0,0,photo.width,photo.height);
      relief=surface(next,reg,tex);
    }
    drawSurface(relief,w,h,yaw,pitch,k,x,y,image.data);
  }else{
    m.lens=f.lens;
    const args=[m,w,h,f.yaw,f.pitch,f.scale*k,image.data];
    const dx=x+f.cx*k-w/2,dy=y+f.cy*k-h/2;
    if(fine){
      const parts=refineIron(...args,dx,dy);
      function part(){
        if(run!==revision)return;
        const begin=performance.now();
        do{
          if(parts.next().done){display(image);return;}
        }while(performance.now()-begin<12);
        requestAnimationFrame(part);
      }
      part();return;
    }
    renderIron(...args,'motion',dx,dy);
  }
  display(image);
}

function request(moving=false){
  revision++;clearTimeout(rest);cancelAnimationFrame(raf);status();
  raf=requestAnimationFrame(()=>{
    const run=revision;
    draw(false,run);
    rest=setTimeout(()=>{if(run===revision&&!move)draw(true,run);},moving?115:65);
  });
}
function navigate(nextView,nextFocus=''){
  if(!next)return;
  clearMotion();
  if(nextFocus&&mode==='camera')mode='store';
  focus=nextFocus;
  if(macro()&&mode==='surface')mode='refit';
  reference();
  if(nextView!==view){view=nextView;setPhoto();}
  else{scoreRows();refresh();request();}
}
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>navigate(b.dataset.view);
for(const b of document.querySelectorAll('[data-focus]'))b.onclick=()=>{
  const key=b.dataset.focus;
  navigate(key==='lace'||key==='front'?'quarter':'back-quarter',focus===key?'':key);
};
for(const b of document.querySelectorAll('[data-id]'))b.onclick=()=>{
  if(b.dataset.id===id)return;
  id=b.dataset.id;load();
};
function change(which){
  stopReplay();
  if(mode==='surface'||which==='surface'){
    yaw=pitch=0;
    if(macro())clearMotion();
    if(macro()){focus='';reference();if(reg)scoreRows();}
  }
  mode=which;if(compare!=='split')compare='';refresh();request();
}
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>change(b.dataset.mode);
$('camera').onchange=()=>change($('camera').checked?'camera':'store');
$('reset').onclick=()=>{clearMotion();request();};
$('retry').onclick=load;
for(const key of ['show','split'])$(key).onclick=()=>{
  stopReplay();
  compare=compare===key?'':key;yaw=pitch=0;divider=.5;request();
};
function limit(){
  const max=mode==='surface'?yawLimit:Math.PI*1e5;
  yaw=clamp(yaw,-max,max);
  pitch=clamp(pitch,mode==='surface'?-pitchLimit:-1.5,mode==='surface'?pitchLimit:1.5);
  panX=clamp(panX,-(zoom-1)*viewport.clientWidth*.5,(zoom-1)*viewport.clientWidth*.5);
  panY=clamp(panY,-(zoom-1)*viewport.clientHeight*.5,(zoom-1)*viewport.clientHeight*.5);
}
function magnify(by,ax=0,ay=0){
  const prev=zoom;zoom=clamp(zoom*by,1,4);
  panX=ax-(ax-panX)*zoom/prev;panY=ay-(ay-panY)*zoom/prev;limit();request();
}
$('out').onclick=()=>magnify(1/1.42);
$('in').onclick=()=>magnify(1.42);
viewport.addEventListener('wheel',e=>{
  if(!e.ctrlKey&&!e.metaKey&&zoom===1&&e.deltaY>0)return;
  e.preventDefault();
  const r=viewport.getBoundingClientRect();
  magnify(Math.exp(-e.deltaY*.0025),e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2);
},{passive:false});
function start(){
  const [p,q]=pointers.values();
  move=!!p;
  if(!p){request();return;}
  gesture={x:p.x,y:p.y,yaw,pitch,zoom,panX,panY,pan:p.pan,split:compare==='split'};
  if(q)Object.assign(gesture,{x:(p.x+q.x)/2,y:(p.y+q.y)/2,span:Math.max(1,Math.hypot(q.x-p.x,q.y-p.y))});
}
viewport.onpointerdown=e=>{
  if(!current)return;
  viewport.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.shiftKey||e.button===1});start();
};
viewport.onpointermove=e=>{
  const p=pointers.get(e.pointerId);if(!p)return;
  p.x=e.clientX;p.y=e.clientY;
  const g=gesture,r=viewport.getBoundingClientRect();
  if(pointers.size>1){
    const [a,b]=pointers.values();
    zoom=clamp(g.zoom*Math.hypot(b.x-a.x,b.y-a.y)/g.span,1,4);
    const u=r.x+r.width/2,v=r.y+r.height/2;
    panX=(a.x+b.x)/2-u-(g.x-u-g.panX)*zoom/g.zoom;
    panY=(a.y+b.y)/2-v-(g.y-v-g.panY)*zoom/g.zoom;
  }else if(g.split){
    divider=clamp((p.x-r.x)/r.width,.02,.98);
    status();return;
  }else if(g.pan){panX=g.panX+p.x-g.x;panY=g.panY+p.y-g.y;}
  else{
    if(Math.hypot(p.x-g.x,p.y-g.y)<2)return;
    compare='';
    const sensitivity=(mode==='surface'?.44:4.6)/r.width/Math.sqrt(zoom);
    yaw=g.yaw+(p.x-g.x)*sensitivity;pitch=g.pitch+(p.y-g.y)*sensitivity;
  }
  limit();request(true);
};
viewport.onpointerup=viewport.onpointercancel=viewport.onlostpointercapture=e=>{
  if(pointers.delete(e.pointerId))start();
};
viewport.onkeydown=e=>{
  if(e.key==='Escape'){clearMotion();request();return;}
  const x=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
  const y=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
  if(!x&&!y)return;
  e.preventDefault();
  if(compare==='split'){divider=clamp(divider+x*.05,.02,.98);status();return;}
  compare='';
  if(e.shiftKey){panX+=x*24;panY+=y*24;}
  else{const step=mode==='surface'?.022:.1;yaw+=x*step;pitch+=y*step;}
  limit();request();
};
new ResizeObserver(()=>{limit();request();}).observe(viewport);
load();
