import {advance,body,clamp} from './dynamics.js';
import {renderCase} from './earbuds.js';
import {ROLES,measuredDepth} from './views.js';
import {renderRig,makeRig} from './rig.js';
import {analyze} from './photo.js';
import {combine} from './hull.js';
import {project} from './fusion.js?v=22';
import {bootPhoto,cameraCrop,buildBoot} from './boot-model.js?v=24';
import {hasFit} from './boot-fits.js?v=24';
import {loadFitted,finishIron,releaseIron,renderIron,refineIron} from './iron.js?v=24';
import {turntable} from './turntable.js?v=24';
import {projectedBounds} from './inspection.js?v=10';

const half=Math.PI/2,raf=requestAnimationFrame;
const angles={camera:[-.32,.19],watch:[-.29,.11],wallet:[.34,.17],audio:[.48,.08],pack:[-.4,.1],buds:[-.42,.26]};
const natural=it=>angles[it.id]??(hasFit(it.id)?[2.45,.12]:[.47,.1]);
const cache=new Map();
async function crop(name,tile){
  const image=new Image();image.src='assets/'+name+'.webp';await image.decode();
  const [x,y,w,h]=tile==null?[0,0,image.naturalWidth,image.naturalHeight]:cameraCrop(tile);
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,x,y,w,h,0,0,w,h);
  const data=ctx.getImageData(0,0,w,h).data;c.width=0;
  return tile==null?analyze(data,w,h):bootPhoto(data,w,h);
}
async function load(it){
  const {id,tile}=it;
  if(hasFit(id))return {fit:await loadFitted(id)};
  if(it.boot){
    const photos=await Promise.all(['profile','front','heel'].map(view=>crop('boot-'+view,tile)));
    return {boot:buildBoot(...photos)};
  }
  if(id==='audio'||id==='pack'){
    const photos=await Promise.all(ROLES.map(view=>crop(id+'-'+view)));
    const mesh=combine(photos,id,measuredDepth(photos.map(photo=>({photo})),id));
    return {rig:makeRig({...mesh,kind:id,daypack:id==='pack'}),body:body(id)};
  }
  if(id==='buds')return {buds:true};
  const {renderPocket}=await import('./pocket-models.js');
  return {renderPocket};
}
// One live fitted boot at a time. Reuse the inexpensive local toy geometry.
function modelFor(it){
  if(hasFit(it.id))return load(it);
  if(!cache.has(it.id))cache.set(it.id,load(it).catch(e=>{cache.delete(it.id);throw e;}));
  return cache.get(it.id);
}

export function createToy(el,{preview,action,spin,onDrop,highlight,feedback}){
  const paper=el.querySelector('canvas'),ctx=paper.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let model,item,gpu,gCanvas,controller,angle=0,tilt=0,zoom=1,velocity=0,request,previous,dirty=true,moving=false,playing=false;
  let image,job,jobFrame,pose,tip,touch,pinch,last,ready=false,delay,watchTurn=0;
  const joint={p:0,v:0,goal:0},fingers=new Map();
  function play(on){
    playing=on;spin.setAttribute('aria-pressed',String(on));
    spin.title=on?'Stop spinning':'Spin';
    spin.querySelector('span').textContent=on?'Stop':'Spin';
    if(on){pose=null;velocity=0;}schedule();
  }
  function reveal(canvas){
    if(gCanvas)gCanvas.hidden=gCanvas!==canvas;
    paper.hidden=paper!==canvas;preview.hidden=true;ready=true;
  }
  function schedule(){
    dirty=true;
    if(!request&&model)request=raf(paint);
  }
  function poseBoot(y,p){
    playing=false;play(false);velocity=0;
    pose={y:angle+Math.atan2(Math.sin(y-angle),Math.cos(y-angle)),p};
    if(reduced.matches){angle=pose.y;tilt=pose.p;pose=null;}
    schedule();
  }
  function changeAction(){
    if(!model)return;
    play(false);feedback('click');
    if(item.boot){
      const isSole=tilt< -1.12;
      poseBoot(...(isSole?natural(item):[0,-half]));
    }else{
      if(item.id==='watch'){
        if(joint.goal===1){joint.p=0;watchTurn++;}joint.goal=1;
      }else joint.goal=1-joint.goal;
      if(reduced.matches)joint.p=joint.goal;
      if(Math.cos(angle)<.32)poseBoot(...natural(item));
      schedule();
    }
  }
  function reset(){
    if(!item)return;
    zoom=1;poseBoot(...natural(item));
  }
  function paint(t){
    request=0;
    if(!model||document.hidden)return;
    const dt=clamp((t-(previous||t-16))/1000,.002,.044);previous=t;
    const doing=advance(joint,dt,item.id==='watch'?57:186,item.id==='watch'?14:23);
    if(pose){
      const k=1-Math.exp(-dt*12);
      angle+=(pose.y-angle)*k;tilt+=(pose.p-tilt)*k;
      if(Math.abs(angle-pose.y)+Math.abs(tilt-pose.p)<.004){angle=pose.y;tilt=pose.p;pose=null;}
    }else if(playing)angle+=dt*1.06;
    else if(!fingers.size&&Math.abs(velocity)>.035){angle+=velocity*dt;velocity*=Math.exp(-dt*4.3);}
    else velocity=0;
    const active=!!(pose||playing||doing||velocity||fingers.size);
    if(!dirty&&!active&&!moving)return;
    const turned=item.boot?tilt< -1.12:item.id==='buds'?joint.goal===0:!!joint.goal;
    const label=turned?item.reverse:item.act;
    if(action.querySelector('span').textContent!==label)action.querySelector('span').textContent=label;
    dirty=false;moving=active;
    const W=el.clientWidth,H=el.clientHeight;
    if(!W||!H)return;
    cancelAnimationFrame(jobFrame);job=null;
    const {fit,boot,rig,buds,renderPocket}=model;
    const factor=Math.min(active?(gpu?1.65:.94):1.85,Math.max(devicePixelRatio,1.22),(active?(gpu?875:431):820)/W);
    const w=Math.max(1,Math.round(W*factor)),h=Math.max(1,Math.round(H*factor));
    let scale=Math.min(h*.89,w*.9)*zoom;
    let x=0,y=0;
    if(fit){
      const b=projectedBounds(fit.mesh.v,angle,tilt);
      scale=Math.min(w*.88/b.w,h*.91/b.h,w*.798)*zoom;
      x=-b.cx*scale;y=-b.cy*scale+(h*.92-b.h*scale)*.28;
    }
    if(fit&&gpu&&active){
      if(gCanvas.width!==w||gCanvas.height!==h){gCanvas.width=w;gCanvas.height=h;}
      if(gpu.render(angle,tilt,scale,x,y)){reveal(gCanvas);if(playing||pose||velocity||doing)request=raf(paint);return;}
      gpu.dispose();gpu=null;
    }
    if(image?.width!==w||image.height!==h)image=ctx.createImageData(w,h);
    const a=image.data;
    function send(){
      if(paper.width!==w||paper.height!==h){paper.width=w;paper.height=h;}
      ctx.putImageData(image,0,0);reveal(paper);
    }
    if(fit&&!active&&ready){
      job=refineIron(fit,w,h,angle,tilt,scale,a,x,y);
      function step(){
        if(!job||dirty)return;
        if(!job.next().done){jobFrame=raf(step);return;}
        job=null;send();
      }
      step();return;
    }
    if(fit)renderIron(fit,w,h,angle,tilt,scale,a,'motion',x,y);
    else if(boot){
      const rx=boot.mesh.rx,rz=boot.mesh.rz;
      const width=Math.abs(Math.cos(angle))*rx+Math.abs(Math.sin(angle))*rz;
      const depth=Math.abs(Math.sin(angle))*rx+Math.abs(Math.cos(angle))*rz;
      const height=Math.abs(Math.cos(tilt))+Math.abs(Math.sin(tilt))*depth;
      project(boot,w,h,angle,tilt,Math.min(w*.91/width,h*.94/height)*zoom,a);
    }else if(rig){
      const b=model.body;b.cord.p=Math.sin(joint.p*Math.PI)*.48;
      renderRig(rig,b,joint.p,w,h,angle,tilt,scale,a);
    }else if(buds){
      a.fill(0);renderCase(a,w,h,Math.min(w*.50,h*(.59-.09*joint.p))*zoom,angle,tilt,joint.p);
    }else{
      renderPocket(item.id,a,w,h,scale*(item.id==='watch'?1:Math.min(1.35,w/h)),angle,tilt,joint.p+(item.id==='watch'?watchTurn:0),zoom);
    }
    send();
    if(playing||pose||velocity||doing||fit&&!active&&!job&&!gCanvas?.hidden)request=raf(paint);
  }
  function dispose(){
    controller?.abort();gpu?.dispose();gpu=null;gCanvas?.remove();gCanvas=null;
    if(model?.fit)releaseIron(model.fit);
    model=null;job=null;cancelAnimationFrame(request);request=0;cancelAnimationFrame(jobFrame);
    clearTimeout(delay);fingers.clear();pose=pinch=touch=null;play(false);
    paper.hidden=true;preview.hidden=true;ready=false;action.disabled=spin.disabled=true;
  }
  async function show(it){
    dispose();item=it;
    const {signal}=controller=new AbortController();
    preview.src=it.src;preview.hidden=false;
    el.setAttribute('aria-label',it.name+' in 3D. Drag or use the arrow keys to turn. Double tap to zoom.');
    el.classList.remove('unavailable');
    [angle,tilt]=natural(it);zoom=1;velocity=0;watchTurn=0;
    joint.p=joint.goal=it.id==='buds'?1:0;joint.v=0;
    action.querySelector('span').textContent=it.act;
    let next;
    try{next=await modelFor(it);}catch{
      if(!signal.aborted){el.classList.add('unavailable');el.setAttribute('aria-label',it.name+' · Preview only');}
      return;
    }
    if(signal.aborted){if(next.fit)releaseIron(next.fit);return;}
    model=next;
    if(next.fit){
      const canvas=document.createElement('canvas');
      try{gpu=turntable(canvas,next.fit,()=>{gpu=null;schedule();});}catch{gpu=null;}
      if(gpu){gCanvas=canvas;el.append(canvas);canvas.hidden=true;}
      finishIron(next.fit,()=>{if(!signal.aborted)schedule();},signal);
    }
    action.disabled=spin.disabled=false;
    moving=true;schedule();
    if(!reduced.matches)velocity=.93;
    else delay=setTimeout(schedule,100);
  }
  function grab(e){
    if(!model||e.button!==0||fingers.size>=2)return;
    e.preventDefault();el.setPointerCapture(e.pointerId);
    el.focus({preventScroll:true});
    play(false);pose=null;velocity=0;
    fingers.set(e.pointerId,[e.clientX,e.clientY]);
    if(fingers.size===2){
      pinch={dist:distance(),zoom};touch.pinched=true;highlight();return;
    }
    touch={x:e.clientX,y:e.clientY,start:e.timeStamp,far:false};
    last={...touch,t:e.timeStamp};schedule();
  }
  function distance(){
    const [[x,y],[u,v]]=[...fingers.values()];return Math.max(10,Math.hypot(x-u,y-v));
  }
  function turn(e){
    if(!touch||!fingers.has(e.pointerId))return;
    const x=e.clientX,y=e.clientY;
    fingers.set(e.pointerId,[x,y]);
    if(fingers.size===2){zoom=clamp(pinch.zoom*distance()/pinch.dist,.68,2.9);schedule();return;}
    const dx=x-last.x,dy=y-last.y,dt=Math.max(e.timeStamp-last.t,9);
    if(Math.hypot(x-touch.x,y-touch.y)>5)touch.far=true;
    if(touch.far&&!touch.pinched&&highlight(x,y,itId())){touch.over=true;velocity=0;last={x,y,t:e.timeStamp};return;}
    touch.over=false;
    const ratio=4.3/el.clientWidth;
    angle+=dx*ratio;tilt=clamp(tilt+dy*ratio,-half,half);
    touch.v=clamp(dx*ratio*1000/dt,-8,8);
    last={x,y,t:e.timeStamp};schedule();
  }
  function itId(){return item.id;}
  function release(e){
    if(!touch||!fingers.delete(e.pointerId))return;
    if(fingers.size){const [x,y]=[...fingers.values()][0];last={x,y,t:e.timeStamp};return;}
    const p=touch;touch=pinch=null;
    const over=p.over&&highlight(e.clientX,e.clientY,item.id);highlight();
    if(e.type==='pointerup'){
      if(over)onDrop(item.id,over);
      else if(!p.pinched&&p.far&&e.timeStamp-last.t<90&&!reduced.matches)velocity=p.v||0;
      else if(!p.far&&!p.pinched&&e.timeStamp-p.start<360){
        if(tip&&e.timeStamp-tip<320){zoom=zoom>1.02?1:1.48;tip=0;pose=null;}
        else{tip=e.timeStamp;velocity=reduced.matches?0:2.6;}
      }
    }
    moving=true;schedule();
  }
  el.onpointerdown=grab;el.onpointermove=turn;el.onpointerup=el.onpointercancel=el.onlostpointercapture=release;
  el.oncontextmenu=e=>e.preventDefault();
  el.addEventListener('wheel',e=>{if(!model)return;e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.002),.68,2.9);schedule();},{passive:false});
  el.onkeydown=e=>{
    if(!model)return;
    if(e.key==='0')reset();
    else if(e.key===' ')play(!playing);
    else if(e.key==='Enter')changeAction();
    else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
      play(false);pose=null;angle+=e.key==='ArrowRight'?.24:e.key==='ArrowLeft'?-.24:0;
      tilt=clamp(tilt+(e.key==='ArrowDown'?.2:e.key==='ArrowUp'?-.2:0),-half,half);
    }else if(e.key==='+'||e.key==='-')zoom=clamp(zoom*(e.key==='+'?1.15:.87),.68,2.9);
    else return;
    e.preventDefault();schedule();
  };
  new ResizeObserver(schedule).observe(el);
  document.addEventListener('visibilitychange',()=>{previous=0;schedule();});
  spin.onclick=()=>play(!playing);action.onclick=changeAction;
  return {show,dispose,reset,play};
}
