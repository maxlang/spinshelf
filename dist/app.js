import {frameStep,position} from './motion.js';
import {paths} from './icons.js';
import {studio} from './studio.js';
import {thickness,makeMesh} from './mesh.js';
import {sharedGL} from './gl.js';
import {drawCPU} from './cpu.js';
import {decode,contour} from './images.js';
import {setupImport} from './import.js';
import {isMulti,ROLES,LABELS,roleAt,exampleCatalog,measuredDepth} from './views.js';
import {carve,scaleHull} from './hull.js';
import {galleries} from './catalog.js';
import {loadGallery,makeProduct} from './gallery.js';
import {makeStore} from './store.js';
import {caseItem,renderCase} from './earbuds.js';

const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const PI=Math.PI;
function icon(el,name) {
  el.dataset.icon=name;
  el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';
}
document.querySelectorAll('[data-icon]').forEach(i=>icon(i,i.dataset.icon));
const kinds={can:['Can','Cylinder'],bottle:['Bottle','Wine'],jar:['Jar','Milk'],box:['Box','Box'],pouch:['Pouch','ShoppingBag'],cutout:['Cutout','Scan']};
Object.assign(kinds,{pack:['Backpack','Backpack'],audio:['Headphones','Headphones'],hull:['General','Layers']});
const samples=[
  ['jammy','Jammy Strawberry','Fruit preserves · 250 g','jar',.56],
  ['dusk','Dusk Coffee','Ethiopian beans · 250 g','pouch',.79],
  ['audio','Orbit Headphones','','audio',.78],
  ['pack','Ridgeline Daypack','','pack',.84],
  ['oro','Oro Olive Oil','Extra virgin · 500 ml','bottle',1.01],
  ['oaties','Oaties Cereal','Toasted oats · 320 g','box',.88],
  ['soma','Soma Blood Orange','Sparkling soda · 330 ml','can',.87]
];
let active,items=[],originals=false,zoom=false,mode='spin',speed=1;
let raf=0,last=0,grab,toastTimer,transitionTimer,gl;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let playing=!reduced.matches;
const view=$('studio'), scene=$('scene'),rail=$('rail'),row=$('row');
function toast(message){
  clearTimeout(toastTimer);$('toast').textContent=message;$('toast').hidden=false;
  toastTimer=setTimeout(()=>$('toast').hidden=true,3000);
}
try {
  gl=sharedGL(()=>{
    gl=null;
    layout();
  });
} catch(error) { console.warn('Switching to software rendering.',error.message); }
const asItem=({photo,source,kind,name,detail,listing,model,scale,daypack=false,sample=false,views=null,mesh:built})=>{
  const button=document.createElement('button'),shadow=document.createElement('span');
  button.type='button';button.className='product';
  button.innerHTML='<span class="target"><span class="display"><canvas></canvas></span></span>';
  button.setAttribute('aria-label',name+' — select or drag to spin');
  const canvas=button.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:true});
  const target=button.firstElementChild,display=target.firstElementChild;
  shadow.className='shadow';shadow.ariaHidden='true';
  row.append(shadow,button);
  const mesh=built||makeMesh(photo,kind);
  const item={photo,source,kind,base:kind,depth:mesh.depth,views,mesh,name,detail,listing,model,
      sample,daypack,scale:scale||({jar:.61,box:.88,pouch:.8,bottle:.97,can:.87}[kind]??clamp(.61/photo.ratio,.58,.96)),button,shadow,ctx,target,display,
      angle:0,goal:null,velocity:0,time:0,dirty:true};
  button.addEventListener('pointerdown',e=>start(item,e));
  button.addEventListener('pointermove',move);
  for(const type of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(type,e=>end(e));
  button.addEventListener('click',e=>{
    if(e.detail!==0) return;
    if(item!==active) select(item);
    else if(originals) toggleZoom();
    else togglePlay();
  });
  return item;
};

function render(item) {
  if(!item.visible) return;
  const {ctx,angle,pitch,size}=item;
  if(originals) {
    const c=ctx.canvas;
    ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(item.source.canvas,0,0,c.width,c.height);
  } else if(item.kind==='buds'){
    const {width,height}=ctx.canvas;
    if(!item.frame||item.frame.width!==width||item.frame.height!==height)item.frame=ctx.createImageData(width,height);
    renderCase(item.frame.data,width,height,size,angle,pitch);
    ctx.putImageData(item.frame,0,0);
  } else if(gl) gl.draw(item,ctx,angle,pitch,size);
  else drawCPU(item,ctx,angle,pitch,size);
  if(item===active && item.views)syncAngle();
  item.dirty=false;
}
function reposition(item,x,bottom,h,isOn,hidden,dist) {
  const {button,display,target,shadow,ctx,mesh,source,photo}=item;
  item.visible=!hidden;button.inert=hidden;
  button.classList.toggle('active',isOn);
  button.setAttribute('aria-pressed',String(isOn));
  button.style.zIndex=isOn?'3':'2';
  const margin=1.12, sy=originals?1:1.085+Math.min(.18,photo.ratio*.087);
  const sx=originals?source.w/source.h:margin*mesh.extent;
  const w=sx*h,fullH=h*sy;
  const hitW=Math.max(52,Math.min((mesh.extent+.1)*h,w*1.06));
  const dpr=Math.min(gl?2:1.55,Math.max(devicePixelRatio,1.45),Math.sqrt((gl?820000:235000)/(w*fullH)));
  const W=Math.max(1,Math.round(w*dpr)),H=Math.max(1,Math.round(fullH*dpr));
  if(ctx.canvas.width!==W || ctx.canvas.height!==H) {ctx.canvas.width=W;ctx.canvas.height=H;}
  item.size=h*dpr;
  item.pitch=item.views?(zoom?.045:.025):zoom?.125:.069;
  button.style.opacity=hidden?'0':'1';shadow.style.opacity=hidden?'0':'1';
  target.style.width=hitW+'px';target.style.height=h+'px';
  display.classList.toggle('raw',originals);
  display.style.width=w+'px';display.style.height=fullH+'px';
  display.style.bottom=(originals?0:-(fullH-h)/2+(photo.ratio*h*(item.views?mesh.depth*.018:mesh.depth*.046+.017)))+'px';
  button.style.transform='translate3d('+x+'px,'+(-bottom)+'px,0)';
  shadow.classList.toggle('air',isOn&&!originals);
  const sw=originals?w:photo.ratio*h;
  shadow.style.width=sw+'px';shadow.style.height=clamp(sw*.142,13,27)+'px';
  shadow.style.transform='translate3d('+(x-sw/2)+'px,'+(zoom?-10:-1)+'px,0)';
  item.dirty=true;
  item.distance=dist;
  if(isOn) {
    $('gesture').style.bottom=(h+bottom+16)+'px';
    $('orbit').style.width=clamp(sw*1.67,128,Math.min(260,scene.clientWidth*.55))+'px';
  }
}
function delta(i) {
  const l=items.length;
  return ((i-items.indexOf(active)+l+Math.floor(l/2))%l)-Math.floor(l/2);
}
function layout() {
  if(!active||view.hidden) return;
  const sw=scene.clientWidth, phone=sw<=700,w=rail.offsetWidth;
  const available=rail.offsetTop-(phone?(window.innerHeight<=720?60:78):14);
  const unit=Math.max(85,Math.min(available-(phone?79:102),w/(phone?1.38:3.43),phone?340:450));
  const wide=active.views&&!originals;
  const sideW=phone?w*(wide?.29:.322):w*.168;
  const centerRoom=phone?w*(wide?.555:.45):w*(wide?.241:.191);
  const lift=zoom?18:originals?2:clamp(unit*.105,23,40);
  for(let i=0;i<items.length;i++) {
    const item=items[i],d=delta(i),ad=Math.abs(d),on=ad===0;
    const hidden=ad>(phone?1:2) || (zoom&&!on);
    const ratio=originals?item.source.w/item.source.h:item.mesh.extent;
    const slot=on?centerRoom:sideW;
    let h=Math.min(unit*(on?1:item.scale),slot/ratio);
    if(zoom && on) h=Math.min(available-40,sw*.77/ratio);
    const x=phone?d*w*(wide?.447:.402):w*(wide?(d*.188+Math.sign(d)*.027):d*.191);
    // Wrap hidden slots without sliding across the whole shelf.
    if(item.visible!==true || (item.distance!==undefined && Math.abs(item.distance-d)>1)) {
      item.button.style.transition='none';item.shadow.style.transition='none';
      requestAnimationFrame(()=>requestAnimationFrame(()=>{item.button.style.transition='';item.shadow.style.transition='';}));
    }
    reposition(item,x,on?lift:0,h,on,hidden,d);
    if(!on && mode!=='all' && !grab) {
      const yaw=(item.views?.35:item.kind==='box' ? .41 : item.kind==='pouch' ? .3 : .14)*-Math.sign(d);
      if(!item.initialized || reduced.matches || hidden) item.angle=yaw;
      item.goal=Math.abs(item.angle-yaw)>.0001?yaw:null;item.velocity=0;
    }
    item.initialized=true;
    if(hidden) {gl?.dispose(item);item.frame=null;item.ctx.canvas.width=1;item.ctx.canvas.height=1;}
    else render(item);
  }
  schedule();
}
let stripItem,highlight;
function syncAngle(){
  if(stripItem!==active || !active.views)return;
  const role=originals?ROLES[active.views.findIndex(e=>e?.source===active.source)]:roleAt(active.angle);
  if(role===highlight)return;
  highlight=role;
  for(const el of $('views').children)el.setAttribute('aria-pressed',el.dataset.role===role);
}
function jump(index){
  closeMenus();
  const target=index*PI/2;
  active.velocity=0;active.time=0;
  active.source=active.views[index].source;
  // A selected photograph is a stable comparison point.
  playing=false;
  if(originals||reduced.matches){active.angle=target;active.goal=null;active.dirty=true;}
  else active.goal=target;
  meta();if(originals)layout();else schedule();
}
function viewButtons(){
  const bar=$('views'),count=active.views?.filter(Boolean).length||0;
  bar.hidden=count<2;
  view.classList.toggle('hasViews',!bar.hidden);
  if(active!==stripItem){
    bar.replaceChildren();stripItem=active;highlight=null;
    if(count>1)active.views.forEach((entry,index)=>{
      if(!entry)return;
      const b=document.createElement('button'),c=document.createElement('canvas'),text=document.createElement('span');
      const role=ROLES[index],label=LABELS[role];
      b.type='button';b.dataset.role=role;b.title=b.ariaLabel='Show '+label.toLowerCase()+' view';
      c.width=82;c.height=82;
      const source=entry.source.canvas,s=82/Math.max(source.width,source.height);
      const w=source.width*s,h=source.height*s;
      c.getContext('2d').drawImage(source,(82-w)/2,(82-h)/2,w,h);
      text.textContent=label;b.append(c,text);
      b.onclick=()=>jump(index);bar.append(b);
    });
  }
  syncAngle();
}
function meta(){
  if(!active)return;
  viewButtons();
  $('name').textContent=active.name;$('name').title=active.name;
  $('byline').textContent=active.detail;
  $('byline').title=active.detail;
  if(active.listing) {
    const link=document.createElement('a'),sym=document.createElement('i');
    link.href=active.listing;link.target='_blank';link.rel='noopener noreferrer';
    link.textContent='Merchant listing';icon(sym,'ExternalLink');link.append(sym);
    if(active.views)$('byline').append(' · ',link);
    else $('byline').replaceChildren(link);
  }
  $('resolution').textContent=active.source.w+' × '+active.source.h+' px';
  const [shapeName,shapeIcon]=kinds[active.kind]||['Earbuds','Ear'];
  $('kindText').textContent=shapeName;icon($('kindIcon'),shapeIcon);
  $('shape').ariaLabel='Product shape, '+shapeName;
  $('shape').disabled=active.kind==='buds';
  $('remove').hidden=active.sample;
  $('depth').max=active.views?160:135;
  $('depth').step=active.views?1:5;
  $('depth').value=Math.round(active.depth*100);
  $('depthOut').textContent=Math.round(active.depth*100)+'%';fill($('depth'));
  $('kinds').querySelectorAll('[data-kind]').forEach(b=>{
    b.hidden=isMulti(b.dataset.kind)!==!!active.views;
    b.classList.toggle('chosen',b.dataset.kind===active.kind);
  });
  document.querySelectorAll('[data-motion]').forEach(b=>{
    b.classList.toggle('chosen',b.dataset.motion===mode);
    if(b.dataset.motion===mode)$('motionText').textContent=b.textContent;
  });
  const label=playing?'Pause rotation':'Play rotation';
  $('play').title=label;$('play').ariaLabel=label;icon($('play').firstElementChild,playing?'Pause':'Play');
  view.classList.toggle('photos',originals);view.classList.toggle('zoom',zoom);
  $('dock').hidden=originals;$('photoDock').hidden=!originals;
  $('show3d').setAttribute('aria-pressed',!view.hidden&&!originals);$('showSource').setAttribute('aria-pressed',!view.hidden&&originals);
  $('showStore').setAttribute('aria-pressed',view.hidden);
  for(const id of ['focus','photoFocus']) {
    const btn=$(id);
    btn.title=btn.ariaLabel=zoom?'Return to shelf':originals?'Enlarge photo':'Enlarge product';icon(btn.firstElementChild,zoom?'Minimize':'Maximize');
  }
}
function select(item,noMotion=false) {
  closeMenus();
  if(!item || item===active) return;
  active=item;
  if(active.views)active.source=active.views[0].source;
  if(!noMotion && !reduced.matches) {
    view.classList.add('moving');
    clearTimeout(transitionTimer);transitionTimer=setTimeout(()=>view.classList.remove('moving'),460);
  }
  item.time=0;item.velocity=0;
  item.goal=noMotion||reduced.matches?null:0;
  if(noMotion || reduced.matches) item.angle=0;
  meta();layout();
}
function step(dir) {select(items[(items.indexOf(active)+dir+items.length)%items.length]);}
function setView(raw){
  if(raw===originals)return;
  if(active.views){
    const r=ROLES.indexOf(roleAt(active.goal??active.angle));
    const e=raw?(active.views[r]||active.views[0]):active.views.find(entry=>entry?.source===active.source);
    active.source=e.source;
    if(!raw){active.angle=active.views.indexOf(e)*PI/2;active.goal=null;active.velocity=0;}
  }
  originals=raw;closeMenus();meta();layout();
}
function toggleZoom(){zoom=!zoom;closeMenus();meta();layout();}
function spin(item,dt) {
  if(grab?.item===item) return false;
  if(item.goal!==null) {
    const diff=Math.atan2(Math.sin(item.goal-item.angle),Math.cos(item.goal-item.angle));
    const move=diff*(1-Math.exp(-dt*12));
    item.angle+=move;
    if(Math.abs(diff)<.003) {item.angle=item.goal;item.goal=null;}
    return true;
  }
  if(Math.abs(item.velocity)>.03) {
    item.angle+=item.velocity*dt;item.velocity*=Math.exp(-4.7*dt);
    return true;
  }
  if(!playing || (item!==active && mode!=='all')) return false;
  const next=item.time+dt*speed;
  if(mode==='sway') item.angle=.55*Math.sin(next*1.22);
  else {
    // A turntable that spends longer near each printed face.
    item.angle+=position(next,item.views)-position(item.time,item.views);
  }
  item.time=next;
  return true;
}
function loop(now) {
  raf=0;
  if(view.hidden || document.hidden || document.querySelector('dialog[open]') || originals) {last=0;return;}
  const dt=frameStep(now,last,!!gl,mode==='all');
  if(dt===null) {schedule();return;}
  last=now;
  let again=false;
  for(const item of items) if(item.visible) {
    const changed=spin(item,dt);
    if(changed || item.dirty)render(item);
    again=again||changed;
  }
  if(again)schedule();
  else last=0;
}
function schedule() {
  if(!raf && !view.hidden && !originals && !document.hidden && active) raf=requestAnimationFrame(loop);
}
function togglePlay(){
  if(originals)return;
  playing=!playing;
  if(playing && mode==='sway'){active.goal=0;active.time=0;}
  for(const i of items) {i.velocity=0;if(!playing && (i===active || mode==='all'))i.goal=null;}
  closeMenus();meta();schedule();
}
function start(item,e) {
  if(e.button!==0 || !e.isPrimary || grab) return;
  e.preventDefault();closeMenus();
  grab={item,start:e.clientX,x:e.clientX,t:e.timeStamp,speed:0,pointer:e.pointerId,drag:false,was:item===active};
  item.velocity=0;item.goal=null;
  item.button.setPointerCapture(e.pointerId);
}
function move(e) {
  if(!grab || grab.pointer!==e.pointerId)return;
  const g=grab,item=g.item;
  if(!g.drag && Math.abs(e.clientX-g.start)<5) return;
  if(originals) {g.drag=true;return;}
  if(!g.drag) {
    g.drag=true;playing=false;
    if(item!==active) {select(item);item.goal=null;}
    view.classList.add('engaged','dragging');meta();
  }
  const change=(e.clientX-g.x)*PI/clamp(item.target.clientWidth,110,365);
  g.speed=.45*g.speed+.55*clamp(change*1000/Math.max(8,e.timeStamp-g.t),-12,12);
  item.angle+=change;
  g.x=e.clientX;g.t=e.timeStamp;item.dirty=true;schedule();
}
function end(e) {
  if(!grab || grab.pointer!==e.pointerId)return;
  const g=grab;grab=null;view.classList.remove('dragging');
  if(e.type==='pointerup') {
    if(!g.drag) {
      if(!g.was) select(g.item);
      else if(originals) toggleZoom();
      else togglePlay();
    } else if(originals) step(e.clientX<g.start?1:-1);
    else {
      g.item.velocity=reduced.matches||e.timeStamp-g.t>100?0:g.speed;
      g.item.time=0;
    }
  }
  schedule();
}
let swipe=null;
scene.addEventListener('pointerdown',e=>{
  if(e.target.closest('.product'))return;
  swipe={id:e.pointerId,x:e.clientX,y:e.clientY};
});
scene.addEventListener('pointerup',e=>{
  if(swipe?.id!==e.pointerId) return;
  const dx=e.clientX-swipe.x;
  if(Math.abs(dx)>Math.max(42,Math.abs(e.clientY-swipe.y)))step(dx>0?-1:1);
  swipe=null;
});
function fill(el){el.style.setProperty('--fill',100*(el.value-el.min)/(el.max-el.min)+'%');}
$('speed').oninput=()=>{
  speed=+$('speed').value;fill($('speed'));$('speedText').textContent=speed+'×';
  $('speed').setAttribute('aria-valuetext',speed+' times');
};
function rebuild(kind,depth=thickness[kind]) {
  gl?.dispose(active);active.kind=kind;active.depth=depth;
  if(active.views) {
    active.depth=depth??measuredDepth(active.views,kind);
    active.mesh=active.mesh.kind===kind?scaleHull(active.mesh,active.depth):
      carve(active.views.map(e=>e?.photo),kind,active.depth);
  }else active.mesh=makeMesh(active.photo,kind,depth);
  meta();layout();
}
for(const [kind,[name,glyph]] of Object.entries(kinds)) {
  const b=document.createElement('button'),i=document.createElement('i');
  icon(i,glyph);b.append(i,name);b.dataset.kind=kind;
  b.onclick=()=>{closeMenus();rebuild(kind);active.goal=0;active.time=0;schedule();};
  $('kinds').append(b);
}
$('depth').oninput=()=>rebuild(active.kind,+$('depth').value/100);
$('reset').onclick=()=>{rebuild(active.base);closeMenus();};
function closeMenus(except='') {
  for(const id of ['shape','motion']) if(id!==except) {
    $(id+'Menu').hidden=true;$(id).setAttribute('aria-expanded','false');
  }
}
for(const id of ['motion','shape']) $(id).onclick=()=>{
  closeMenus(id);const menu=$(id+'Menu');menu.hidden=!menu.hidden;
  $(id).setAttribute('aria-expanded',String(!menu.hidden));
};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.popover,.open'))closeMenus();});
document.addEventListener('focusin',e=>{if(!e.target.closest('.popover,.open'))closeMenus();});
document.querySelectorAll('[data-motion]').forEach(b=>b.onclick=()=>{
  mode=b.dataset.motion;playing=true;
  for(const it of items) {
    it.velocity=0;it.time=0;it.goal=0;
    if(mode==='all')it.time=Math.abs(it.distance||0)*.31;
  }
  closeMenus();meta();layout();
});
$('front').onclick=()=>{
  playing=false;
  for(const it of items) if(it===active||mode==='all'){it.time=0;it.goal=0;it.velocity=0;if(reduced.matches){it.angle=0;it.dirty=true;}}
  closeMenus();meta();schedule();
};
$('play').onclick=togglePlay;
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
const shop=makeStore({icon,toast,reduced,getItems:()=>items,
  remember:item=>{active=item;active.angle=0;active.goal=null;active.time=0;active.velocity=0;},
  paint:(item,ctx,yaw,pitch,size)=>{
    if(gl)gl.draw(item,ctx,yaw,pitch,size);else drawCPU(item,ctx,yaw,pitch,size);
  }});
function openStore(newItems=[]){
  if(!items.length)return;
  closeMenus();view.hidden=true;zoom=originals=false;
  for(const item of items){item.ctx.canvas.width=item.ctx.canvas.height=1;item.frame=null;gl?.dispose(item);}
  shop.show(newItems);meta();
}
function studioMode(raw){
  if(!active)return;
  if(view.hidden){shop.hide();view.hidden=false;zoom=originals=false;meta();layout();}
  setView(raw);
}
$('show3d').onclick=$('convert').onclick=()=>studioMode(false);
$('showSource').onclick=()=>studioMode(true);
$('showStore').onclick=()=>openStore();
$('focus').onclick=$('photoFocus').onclick=toggleZoom;
function dispose(item) {
  gl?.dispose(item);item.button.remove();item.shadow.remove();
  if(item.views)for(const entry of item.views)if(entry)entry.source.canvas.width=entry.source.canvas.height=1;
  item.ctx.canvas.width=item.source.canvas.width=1;
  item.ctx.canvas.height=item.source.canvas.height=1;
  item.frame=null;
  items.splice(items.indexOf(item),1);
}
$('remove').onclick=()=>{
  if(active.sample)return;
  const saved=active,idx=items.indexOf(saved);
  dispose(saved);shop.sync();select(items[idx%items.length]);toast('Product removed');
};
document.addEventListener('keydown',e=>{
  if(view.hidden||!active || document.querySelector('dialog[open]'))return;
  if(e.key==='Escape') {
    if(document.querySelector('.popover:not([hidden])')) closeMenus();
    else if(zoom)toggleZoom();
  }
  if(e.target.closest('input,select,textarea,.popover') || e.metaKey || e.altKey || e.ctrlKey) return;
  if(['ArrowRight','ArrowLeft'].includes(e.key)) {
    e.preventDefault();
    if(e.shiftKey&&!originals){
      playing=false;active.angle+=(e.key==='ArrowRight'?1:-1)*PI/12;active.goal=null;active.dirty=true;meta();schedule();
    }else step(e.key==='ArrowRight'?1:-1);
  }
  if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();togglePlay();}
});
$('how').onclick=()=>{
  $('runtime').textContent=gl?'This browser is using WebGL 2. The shelf shares one renderer and pauses in hidden tabs.':'This browser is using the software renderer. It draws the same 3D shapes at a lower resolution.';
  $('guide').showModal();
  const item=items.find(i=>i.sample&&i.name==='Soma Blood Orange');
  if(item)drawCPU({...item,frame:null},$('demo3d').getContext('2d'),-.56,.13,265);
};
document.querySelectorAll('dialog').forEach(d=>{
  d.querySelector('.close').onclick=()=>d.close();
  d.addEventListener('close',()=>{last=0;schedule();});
  d.addEventListener('click',e=>{if(e.target===d) {
    const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) d.close();
  }});
});
setupImport({kinds,fill,toast,space:()=>8-items.filter(i=>!i.sample).length,onImport:data=>{
  if(items.filter(i=>!i.sample).length>=8)return false;
  const group=(Array.isArray(data)?data:[data]).map(asItem);
  const item=group.find(i=>i.views)||group[Math.floor(group.length/2)];
  items.splice(items.indexOf(active)+1,0,...group);
  originals=false;zoom=false;playing=!reduced.matches;
  view.classList.remove('engaged');select(item,true);
  if(view.hidden)openStore([item,...group.filter(s=>s!==item)]);
  return true;
}});
document.addEventListener('visibilitychange',()=>{last=0;schedule();});
reduced.addEventListener('change',()=>{if(reduced.matches&&playing)togglePlay();});
window.addEventListener('pagehide',e=>{
  gl?.clear();
  if(!e.persisted) {
    shop.clear();for(const item of [...items]) dispose(item);
    active=null;
  }
});
window.addEventListener('pageshow',e=>{if(e.persisted){layout();shop.layout();}});
new ResizeObserver(()=>layout()).observe(scene);
async function init(){
  studio();
  const examples=galleries(exampleCatalog(location.href));
  const all=await Promise.allSettled(samples.map(async ([id,name,detail,kind,scale])=>{
    if(isMulti(kind)){
      const controller=new AbortController();
      const gallery=await loadGallery(examples.find(rs=>rs[0].name===name),controller.signal);
      const product=await makeProduct(gallery,name,undefined,controller.signal);
      return asItem({...product,scale,sample:true});
    }
    const source=await decode(await (await fetch('assets/'+id+'.webp')).blob());
    const photo=await contour(source.canvas);
    return asItem({photo,source,name,detail,kind,scale,sample:true});
  }));
  items=all.filter(r=>r.status==='fulfilled').map(r=>r.value);
  if(!items.length) {
    $('storeLoading').textContent=$('loading').textContent='The shelf couldn’t load. Refresh the page to try again.';return;
  }
  items.push(asItem(caseItem()));
  for(const item of items)row.append(item.shadow,item.button);
  select(items.find(i=>i.kind==='pack')||items[0],true);
  $('loading').hidden=true;view.classList.add('ready');$('add').disabled=false;openStore();
  if(location.hash==='#spin'||location.hash==='#photos')studioMode(location.hash==='#photos');
  if(location.hash==='#add')$('add').click();
}
init();
