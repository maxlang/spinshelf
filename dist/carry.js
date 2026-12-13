import {paths} from './icons.js';
import {W,H,catalog,lookup,finishes,layoutFromBag,layout,presets,contain,recover,place,resizeTurn,clamp} from './carry-model.js?v=22';
import {decodeSheet,preview} from './boot-model.js?v=23';
import {hasFit} from './boot-fits.js?v=22';

const $=id=>document.getElementById(id);
const drawings={
  Camera:'<path d="M3 6h4l2-3h6l2 3h4a1 1 0 0 1 1 1v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/>',
  Download:'<path d="M12 3v12m-5-5 5 5 5-5M3 16v4a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-4"/>',
  Boot:'<path d="M4 3h8v7l3 3 4 1q3 1 3 4v2H2v-7l2-4zM3 17h18M10 6h3m-3 3h3m-1 3 2-1"/>',
  Aisle:'<path d="M3 2l6 4v12l-6 4zM21 2l-6 4v12l6 4zM3 9l6 1m6 0 6-1M3 15l6-1m6 0 6 1"/>'
};
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+(drawings[name]||paths[name])+'</svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const button=(name,title)=>{
  const b=document.createElement('button');
  if(name)b.innerHTML=icon(name);
  b.title=title;b.setAttribute('aria-label',title);return b;
};
const press=(el,on)=>el.setAttribute('aria-pressed',String(on));
let timer;
function notify(text){
  clearTimeout(timer);$('message').textContent=text;$('message').hidden=false;
  timer=setTimeout(()=>$('message').hidden=true,2300);
}

const storage='spinshelf.carry.v1',past=[],future=[],assets=new Map(),elements=new Map(),cards=new Map();
let state=layout(),active='',group='All',placed=false,dialogId,finish=-1;
try{state=recover(localStorage.getItem(storage));}catch{}
const aspect=id=>assets.get(id).naturalWidth/assets.get(id).naturalHeight;
const find=id=>state.items.find(p=>p.id===id);
const selected=()=>find(active);
const snapshot=()=>JSON.stringify(state);
function remember(){
  try{localStorage.setItem(storage,snapshot());}catch{notify('Layout kept for this visit only');}
}
function commit(before,custom=true){
  if(snapshot()!==before){
    if(custom)state.name='Custom';
    past.push(before);if(past.length>60)past.shift();future.length=0;
    remember();
  }
  paint();
}
function edit(change,custom=true){
  const before=snapshot();change();commit(before,custom);
}
function step(from,to){
  if(!from.length||gesture)return;
  to.push(snapshot());state=recover(from.pop());active='';remember();paint();
}
$('undo').onclick=()=>step(past,future);
$('redo').onclick=()=>step(future,past);
$('clear').onclick=()=>edit(()=>{active='';state.items=[];});
$('done').onclick=()=>choose('');
$('help').onclick=()=>$('guide').showModal();
for(const dialog of document.querySelectorAll('dialog')){
  dialog.querySelector('.close').onclick=()=>dialog.close();
  dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)dialog.close();
  };
}
function choose(id){
  active=id;
  for(const [key,el] of elements)press(el,key===id);
  $('tools').hidden=!id;$('surfaceTools').hidden=!!id;
  if(id){
    $('name').textContent=lookup.get(id).name;
    $('inspect').setAttribute('aria-label','Inspect '+lookup.get(id).name);
    $('front').disabled=state.items.at(-1)?.id===id;
  }
}
function add(id,point){
  if(find(id)&&!point){choose(id);return;}
  edit(()=>{
    const prev=find(id);
    if(prev){
      state.items.splice(state.items.indexOf(prev),1);
      state.items.push(contain({...prev,...point},aspect(id)));
    }else state.items.push(place(id,state.items,aspect,point));
    active=id;
  });
}
function remove(id){
  edit(()=>{state.items=state.items.filter(it=>it.id!==id);if(id===active)active='';});
}
function tweak(dx=0,dy=0,r=0,k=1){
  const it=selected();if(!it)return;
  edit(()=>{it.x+=dx;it.y+=dy;it.r+=r;it.w*=k;contain(it,aspect(it.id));});
}
$('remove').onclick=()=>remove(active);
$('left').onclick=()=>tweak(0,0,-15);
$('right').onclick=()=>tweak(0,0,15);
$('shrink').onclick=()=>tweak(0,0,0,1/1.15);
$('grow').onclick=()=>tweak(0,0,0,1.15);
$('front').onclick=()=>edit(()=>{const it=selected();state.items=state.items.filter(p=>p!==it);state.items.push(it);});
$('inspect').onclick=()=>inspect(active);

const original=new Option('Choose a layout','');
original.disabled=true;$('presets').add(original);
presets.forEach(([name],i)=>$('presets').add(new Option(name,i)));
$('presets').onchange=e=>edit(()=>{state=layout(+e.target.value);active='';placed=false;group='All';},false);
finishes.forEach(([name,color],i)=>{
  const b=button(null,name);b.style.setProperty('--tone',color);
  b.onclick=()=>edit(()=>state.finish=i,false);$('swatches').append(b);
});

// The exact same seeded surface is drawn into the download and the stage.
function surface(){
  if(finish===state.finish)return;
  finish=state.finish;
  const ctx=$('surface').getContext('2d'),[,a,b]=finishes[finish];
  const grad=ctx.createLinearGradient(60,0,W,H);
  grad.addColorStop(0,a);grad.addColorStop(1,b);ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
  const img=ctx.getImageData(0,0,W,H);
  let seed=617;
  for(let i=0;i<img.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const v=(seed/4294967296-.5)*13;
    for(let j=0;j<3;j++)img.data[i+j]+=v;
  }
  ctx.putImageData(img,0,0);
  $('board').classList.toggle('dark',finish===4);
  Array.from($('swatches').children).forEach((b,i)=>press(b,finish===i));
}
function position(it){
  const el=elements.get(it.id);
  el.style.left=100*it.x/W+'%';el.style.top=100*it.y/H+'%';
  el.style.width=100*it.w/W+'%';el.style.height=100*it.w/aspect(it.id)/H+'%';
  el.style.transform='translate(-50%,-50%) rotate('+it.r+'deg)';
}
function paint(){
  surface();
  for(const [id,el] of elements)if(!find(id)){el.remove();elements.delete(id);}
  state.items.forEach((it,i)=>{
    let el=elements.get(it.id);
    if(!el){
      el=button(null,lookup.get(it.id).name);
      el.dataset.item=it.id;el.className='piece';el.append(assets.get(it.id).cloneNode());
      el.addEventListener('click',e=>{if(!e.detail)choose(it.id);});
      el.ondblclick=()=>inspect(it.id);
      el.onkeydown=e=>moveKey(e,it.id);
      elements.set(it.id,el);$('pieces').append(el);
    }
    el.style.zIndex=i+1;position(it);
  });
  $('kit').textContent=state.name==='Pocket essentials'?'Pocket':state.name==='Start empty'?'Empty':state.name;
  $('presets').value='';
  $('undo').disabled=!past.length;$('redo').disabled=!future.length;
  $('export').disabled=$('clear').disabled=!state.items.length;
  $('empty').hidden=!!state.items.length;
  choose(selected()?active:'');filter();
}
function moveKey(e,id){
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const k=e.shiftKey?24:6;
  const commands={ArrowLeft:[-k],ArrowRight:[k],ArrowUp:[0,-k],ArrowDown:[0,k],
    '[':[0,0,-15],']':[0,0,15],'+':[0,0,0,1.15],'=':[0,0,0,1.15],'-':[0,0,0,1/1.15]};
  if(Object.hasOwn(commands,e.key)){e.preventDefault();choose(id);tweak(...commands[e.key]);}
  if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove(id);}
}
window.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]'))return;
  if(e.key==='Escape')choose('');
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){
    e.preventDefault();if(e.shiftKey)step(future,past);else step(past,future);
  }
});

const board=$('board'),fingers=new Map();
let gesture=null;
function local(e){
  const r=board.getBoundingClientRect();
  return {x:(e.clientX-r.x)*W/r.width,y:(e.clientY-r.y)*H/r.height};
}
function rebase(){
  gesture.origin={...selected()};gesture.start=[...fingers.values()];
}
board.onpointerdown=e=>{
  if(e.button!==0||fingers.size>=2)return;
  if(!gesture){
    const el=e.target.closest('.piece');
    if(!el){choose('');return;}
    choose(el.dataset.item);gesture={before:snapshot(),el};el.focus({preventScroll:true});
  }
  board.setPointerCapture(e.pointerId);fingers.set(e.pointerId,local(e));rebase();
};
board.onpointermove=e=>{
  if(!gesture||!fingers.has(e.pointerId))return;
  fingers.set(e.pointerId,local(e));
  const {origin,start,el}=gesture,now=[...fingers.values()],it=selected();
  if(now.length===2)Object.assign(it,resizeTurn(origin,start,now,aspect(it.id)));
  else{
    const dx=now[0].x-start[0].x,dy=now[0].y-start[0].y;
    if(Math.hypot(dx,dy)<4&&!gesture.moved)return;
    it.x=origin.x+dx;it.y=origin.y+dy;contain(it,aspect(it.id));
  }
  gesture.moved=true;el.classList.add('drag');position(it);
};
function end(e){
  if(!fingers.delete(e.pointerId)||!gesture)return;
  if(fingers.size){rebase();return;}
  const {el,before}=gesture;gesture=null;
  el.classList.remove('drag');commit(before);
}
board.onpointerup=board.onpointercancel=board.onlostpointercapture=end;
board.oncontextmenu=e=>e.preventDefault();
board.ondragover=e=>{if(e.dataTransfer.types.includes('application/x-spinshelf')){e.preventDefault();e.dataTransfer.dropEffect='copy';}};
board.ondrop=e=>{
  const id=e.dataTransfer.getData('application/x-spinshelf');
  if(!lookup.has(id))return;e.preventDefault();add(id,local(e));
};

for(const name of ['All','Pocket','Bags','Clothing','Boots']){
  const b=button(null,name);b.textContent=name;
  b.onclick=()=>{group=name;placed=false;filter();$('shelf').scrollTop=0;};
  $('groups').append(b);
}
$('placed').onclick=()=>{placed=!placed;group='All';filter();$('shelf').scrollTop=0;};
$('all').onclick=()=>{placed=false;group='All';filter();};
function filter(){
  let total=0;
  for(const [id,{card,pick}] of cards){
    const on=!!find(id),item=lookup.get(id);
    const visible=placed?on:group==='All'||group===item.group;
    card.hidden=!visible;if(visible)total++;
    if(pick.getAttribute('aria-pressed')!==String(on)){
      press(pick,on);pick.innerHTML=icon(on?'Check':'Plus');
      pick.title=(on?'Remove ':'Add ')+item.name;
      pick.setAttribute('aria-label',pick.title);
    }
  }
  for(const b of $('groups').children)press(b,!placed&&b.textContent===group);
  $('count').textContent=state.items.length+' on table';
  press($('placed'),placed);$('noGear').hidden=total>0;
}
function makeCard(item){
  const {id,name,finish}=item;
  const card=document.createElement('article');
  const show=button(null,'Inspect '+name+' · '+finish);show.className='product';
  show.onclick=()=>inspect(id);
  show.draggable=true;
  show.ondragstart=e=>{
    e.dataTransfer.setData('application/x-spinshelf',id);
    e.dataTransfer.effectAllowed='copy';
  };
  const fig=document.createElement('figure');
  fig.append(assets.get(id).cloneNode());
  const title=document.createElement('b'),caption=document.createElement('span');
  title.textContent=name;caption.textContent=finish;
  show.append(fig,title,caption);
  const pick=button('Plus','Add '+name);pick.className='pick';
  pick.onclick=()=>find(id)?remove(id):add(id);
  card.append(show,pick);$('shelf').append(card);cards.set(id,{card,pick});
}
function inspect(id){
  if(!id)return;
  dialogId=id;
  const {group,name,finish,description}=lookup.get(id),boot=group==='Boots';
  $('category').textContent=boot?'Boots · Illustrated preview':group+' · Concept illustration';
  $('productName').textContent=name;$('material').textContent=finish;$('description').textContent=description;
  $('spin').hidden=!boot;$('spin').href='./?boot='+id+(hasFit(id)?'&expand=1&snap=1':'')+'#boots';
  $('full').src=assets.get(id).src;$('full').alt=name+' · '+finish;
  $('add').textContent=find(id)?'Select on table':'Add to flat lay';
  zoom(false);
  $('product').showModal();
}
function zoom(on){
  press($('photo'),on);$('photo').querySelector('i').innerHTML=icon(on?'ZoomOut':'ZoomIn');
  $('full').style.transformOrigin='center';
}
function look(e){
  if($('photo').getAttribute('aria-pressed')!=='true'||e.detail===0&&e.type==='click')return;
  const r=$('photo').getBoundingClientRect();
  const percent=(a,b)=>clamp(100*(a/b-.105)/.79,0,100)+'%';
  $('full').style.transformOrigin=percent(e.clientX-r.x,r.width)+' '+percent(e.clientY-r.y,r.height);
}
$('photo').onclick=e=>{zoom($('photo').getAttribute('aria-pressed')!=='true');look(e);};
$('photo').onpointermove=look;
$('add').onclick=()=>{$('product').close();add(dialogId);elements.get(dialogId).focus({preventScroll:true});};

let download;
$('export').onclick=async()=>{
  if(!state.items.length)return;
  $('export').disabled=true;
  try{
    const c=document.createElement('canvas');c.width=2*W;c.height=2*H;
    const ctx=c.getContext('2d');ctx.scale(2,2);
    ctx.imageSmoothingQuality='high';ctx.drawImage($('surface'),0,0);
    for(const item of state.items){
      const {x,y,w,r,id}=item,h=w/aspect(id);
      ctx.save();ctx.translate(x,y);ctx.rotate(r*Math.PI/180);
      ctx.shadowColor='#28231f52';ctx.shadowBlur=30;ctx.shadowOffsetX=10;ctx.shadowOffsetY=19;
      ctx.drawImage(assets.get(id),-w/2,-h/2,w,h);
      ctx.shadowColor='#2117055c';ctx.shadowBlur=7;ctx.shadowOffsetX=2;ctx.shadowOffsetY=4;
      ctx.drawImage(assets.get(id),-w/2,-h/2,w,h);
      ctx.restore();
    }
    const blob=await new Promise(done=>c.toBlob(done,'image/png'));
    if(!blob)throw Error('Export failed');
    download=URL.createObjectURL(blob);
    $('result').src=$('download').href=download;
    await $('result').decode();
    const data={files:[new File([blob],'spinshelf-edc.png',{type:blob.type})]};
    $('share').hidden=!navigator.canShare?.(data);
    $('share').onclick=async()=>{
      try{await navigator.share(data);}catch(err){if(err.name!=='AbortError')$('share').hidden=true;}
    };
    $('print').showModal();
  }catch{notify('Photo could not be saved. Try again.');}
  finally{$('export').disabled=!state.items.length;}
};
$('print').onclose=()=>{
  URL.revokeObjectURL(download);$('result').removeAttribute('src');$('download').removeAttribute('href');
  $('share').onclick=null;
};
async function init(){
  $('bench').inert=true;$('placed').disabled=true;
  const sheet=decodeSheet('profile');
  await Promise.all(catalog.map(async item=>{
    const img=new Image();img.alt='';img.draggable=false;
    img.src=item.src??preview((await sheet)[item.tile]).toDataURL();
    await img.decode();assets.set(item.id,img);
  }));
  for(const item of catalog)makeCard(item);
  state.items.forEach(it=>contain(it,aspect(it.id)));
  $('load').hidden=true;$('bench').inert=false;$('placed').disabled=false;
  const url=new URL(location.href),id=url.searchParams.get('add');
  const kit=layoutFromBag(url.searchParams.get('kit')||'',aspect);
  if(kit){
    url.searchParams.delete('kit');history.replaceState(null,'',url);
    edit(()=>{state=kit;});
    notify('Bag laid out · Undo to restore your last layout');
  }else if(lookup.has(id)){
    url.searchParams.delete('add');history.replaceState(null,'',url);
    paint();add(id);notify(lookup.get(id).name+' on the table');
  }else paint();
}
init().catch(()=>{$('load').textContent='Some gear could not load. Refresh to try again.';});
