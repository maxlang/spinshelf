import {upperViews} from './upper-views.js?v=24';
import {motionQuality,motionScale,tiers,modes} from './motion-quality.js';
import {turntable} from './turntable.js?v=24';
import {photoLayer,photoViewport,orientedCrop,clampPhotoView} from './iron-snap.js?v=22';
import {photoTour,photoRail,photoFrames,glide as glideCamera,projectionToView,destination,targetAtAngle,detailProjection,referenceProjection,soleWindow} from './photo-tour.js?v=22';
import {series} from './series.js';
import {catalog as edc} from './carry-model.js?v=22';
import {projectedBounds,frameBounds,limitPan,magnify,maxZoom} from './inspection.js?v=10';
import {aisleFiles,aisleRecords,thumbnailQueue} from './walk-import.js?v=7';
import {createAisle,displaySequence} from './aisle.js?v=24';
import {compactAisle} from './aisle-canvas.js?v=24';
import {gesture,decide,viewerGesture,HOLD_MS,viewAngle,packRows,updateLanes} from './gestures.js?v=20';
import {paths} from './icons.js';
import {defaults,records,initial,readLists,groups,metrics,sorted,shelfRows,manualLayout,arrange,swapSlots,moveTo,removeList,money,percent} from './collections.js?v=17';
import {body,grabBody,stepBody,clamp} from './dynamics.js';
import {preview,decodeSheet,buildBoot,drawBoot} from './boot-model.js?v=24';
import {aim,closeups,inspecting} from './iron-views.js?v=17';
import {fits,hasFit} from './boot-fits.js?v=24';
import {loadFitted,finishIron,refineIron,seamDetail,soleDetail,releaseIron} from './iron.js?v=24';
import {openPhotos} from './iron-photos.js?v=24';
import {studio} from './studio.js';
const $=id=>document.getElementById(id);
const compact=compactAisle(navigator,innerWidth,new URLSearchParams(location.search).get('lite')==='1');
document.body.classList.toggle('compactBoots',compact);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const symbols={
  Aisle:'<path d="M3 2l6 4v12l-6 4zM21 2l-6 4v12l6 4zM3 9l6 1m6 0 6-1M3 15l6-1m6 0 6 1"/>',
  Boot:'<path d="M4 3h8v7l3 3 4 1q3 1 3 4v2H2v-7l2-4zM3 17h18M10 6h3m-3 3h3m-1 3 2-1"/>',
  Heart:'<path d="M20.5 5c-2.2-2.4-6.3-1.8-8.5.9C9.8 3.2 5.7 2.6 3.5 5 .9 7.7 1.7 11.7 4 14l8 7 8-7c2.3-2.3 3.1-6.3.5-9Z"/>',
  Bookmark:'<path d="M5 4a1.5 1.5 0 0 1 1.5-1.5h11A1.5 1.5 0 0 1 19 4v17l-7-4.5L5 21Z"/>',
  Sort:'<path d="M3 6h18M3 12h12M3 18h6"/>',
  Sliders:'<path d="M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
  Info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9v.5"/>',
  Columns:'<rect x="2.5" y="4" width="8" height="16" rx="2"/><rect x="13.5" y="4" width="8" height="16" rx="2"/>',
  Pencil:'<path d="M4 15 16 3q2-2 5 1 1 2 0 3L9 19l-6 2zM14 5l5 5"/>',
  ZoomOut:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6"/>',
  PlusList:'<path d="M3 5h16M3 11h9M3 17h7m8-4v8m-4-4h8"/>'
};
function svg(name){
  return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+(symbols[name]||paths[name])+'</svg>';
}
function sym(name){return '<i>'+svg(name)+'</i>';}
const listIcon=id=>id==='wish'?'Heart':id==='maybe'?'Bookmark':id?'Layers':'Plus';
const tone=id=>id==='wish'?'wish':id==='maybe'?'maybe':'other';
const node=(tag,cls,text)=>{const el=document.createElement(tag);el.className=cls||'';if(text!==undefined)el.textContent=text;return el;};
const button=(cls,txt,ico)=>{
  const el=node('button',cls);el.type='button';
  if(ico)el.innerHTML=sym(ico);
  if(txt)el.append(node('span','',txt));
  return el;
};
const toggle=(el,v)=>el.setAttribute('aria-pressed',String(!!v));
function link(label,url){
  const a=node('a','',label);a.href=url;a.target='_blank';a.rel='noreferrer noopener';
  a.insertAdjacentHTML('beforeend',sym('ExternalLink'));return a;
}
let timer;
function note(text){
  clearTimeout(timer);$('notice').textContent=text;$('notice').hidden=false;
  timer=setTimeout(()=>$('notice').hidden=true,2100);
}
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=svg(i.dataset.icon));
for(const dialog of document.querySelectorAll('dialog')){
  dialog.addEventListener('click',e=>{
    if(e.target.closest('.close'))dialog.close();
    if(e.target===dialog){
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
    }
  });
}
// Keep the resale sample and sprite sheet stable. Extra leathers have
// their own galleries and estimates but no qualifying sales in the sample.
const extraBoots=series.map(({id,sku,finish,upper},i)=>({
  id,tile:records.length+i,unranked:true,brand:'Red Wing',name:'Blacksmith',
  variant:sku+' · '+finish,material:upper,toe:'Plain toe',sole:'Mini-lug',closure:'Lace-up',
  link:'https://www.redwingshoes.com/mens/heritage/blacksmith-0'+sku+'.html',sales:[]
}));
const viewProducts=[...records,...extraBoots];
const rack=$('rack'),catalog=new Map(viewProducts.map(r=>[r.id,r])),tiles=new Map();
const storage='spinshelf.lists.v1';
let collection=initial(),state=defaults(),history=[],enlarged=false,camera=0,ready=false,focusBoot=null;
try{collection=readLists(localStorage.getItem(storage));}catch{}
if(collection.layout?.active)state.group=collection.layout.group;
const savedList=id=>collection.lists.find(l=>l.id===collection.saved[id]);
const shown=()=>sorted(state,collection);
let views,profiles,heels,models=new Map(),builder=null,building,waiting=[],working=false;
const sprites=[],canvases=new Map();
const orientation=[0,.69,Math.PI/2,-Math.PI/2];
function saveState(){
  try{localStorage.setItem(storage,JSON.stringify(readLists(JSON.stringify(collection))));}
  catch{note('Lists are available for this visit only.');}
}
function commit(next){
  history.push(collection);if(history.length>40)history.shift();
  collection=next;
  if(state.list&&!collection.lists.some(l=>l.id===state.list))state.list='';
  refreshPicks(history.at(-1));saveState();
}
function refreshPicks(previous){
  if(previous&&previous.layout!==collection.layout){
    lanes=null;repaint();return;
  }
  if(temporary&&previous&&previous.fileOrder!==collection.fileOrder){
    $('sortFile').value=collection.fileOrder?'manual':previous.sortBefore??'original';
    trayButtons();importedWalk();return;
  }
  // A save only changes badges. Keep shelf and camera positions intact.
  if(temporary){
    if(keepFilter&&!collection.lists.some(l=>l.id===keepFilter))keepFilter='';
    trayButtons();
    if(keepFilter)importedWalk();else aisle.refresh();
    return;
  }
  if(state.group==='list'||state.list||$('activeFilters').querySelector('[data-list]')){repaint();return;}
  trayButtons();
  for(const it of tiles.values())decorate(it);
  if(walking)aisle.refresh();
}
function undo(){
  if(!history.length)return;
  const previous=collection;
  collection=history.pop();if(!collection.lists.some(l=>l.id===state.list))state.list='';
  refreshPicks(previous);saveState();note('Last change undone');
}
function assign(id,to,notify=true){
  const r=catalog.get(id);if(!r)return;
  if(to==='none')to='';
  if(to===(collection.saved[id]||''))return;
  commit(moveTo(collection,id,to,temporary?incoming:records));
  if(notify)note(to?r.name+' moved to '+savedList(id).title:r.name+' removed from list');
}
function trayButtons(){
  const previous=$('trays').scrollLeft;
  const all=$('trays');all.replaceChildren();
  const saved=activeSaved();
  const n=saved.length;
  $('countCompare').hidden=n===0;$('countCompare').textContent=n;
  $('undoPick').disabled=!history.length;
  for(const l of collection.lists){
    const items=saved.filter(k=>collection.saved[k]===l.id);
    const el=button('tray '+tone(l.id),l.title,listIcon(l.id));
    el.dataset.drop=l.id;el.setAttribute('aria-label',l.title+', '+items.length+(items.length===1?' pair':' pairs'));
    el.title='Show '+l.title;toggle(el,(temporary?keepFilter:state.list)===l.id);
    if(items.length&&!temporary){
      const tray=node('div','miniPicks');
      for(const id of items.slice(-3))tray.append(thumbnail(catalog.get(id)));
      el.append(tray);
    }
    el.append(node('b','tally',items.length));
    el.onclick=()=>{
      if(temporary&&(items.length||keepFilter===l.id)){
        keepFilter=keepFilter===l.id?'':l.id;trayButtons();resetWalk=true;updateWalk();return;
      }
      if(!items.length&&l.id.startsWith('user-'))return editList(l);
      if(!items.length){note('Drag a boot here or tap a boot and choose '+l.title+'.');return;}
      state.list=state.list===l.id?'':l.id;
      if(state.list)Object.assign(state,{color:'',style:'',budget:750,minimum:1});
      if(state.group==='list')state.group='style';
      repaint();goTop();
    };
    all.append(el);
    if(l.id.startsWith('user-')){
      const pencil=button('pencil',null,'Pencil');
      pencil.ariaLabel='Edit '+l.title;pencil.title='Edit '+l.title;pencil.onclick=()=>editList(l);all.append(pencil);
    }
  }
  const add=button('tray addList',null,'Plus');
  add.title=add.ariaLabel='New list';add.dataset.drop='create';
  add.onclick=()=>editList();all.append(add);
  all.scrollLeft=previous;
}
function editList(existing=null,id=null){
  const d=$('editList');$('listName').value=existing?.title||'';
  $('editHeading').textContent=existing?'Edit list':'New list';
  $('saveList').textContent=existing?'Save':'Create list';
  $('deleteList').hidden=!existing;$('listError').textContent='';
  $('deleteList').onclick=()=>{
    d.close();commit(removeList(collection,existing.id));note('List deleted. Undo to restore it.');refreshDetails();
  };
  $('listForm').onsubmit=e=>{
    e.preventDefault();const title=$('listName').value.trim();
    if(!title||collection.lists.some(l=>l!==existing&&l.title.toLowerCase()===title.toLowerCase())){
      $('listError').textContent='Enter a unique list name.';return;
    }
    const key=existing?.id||'user-'+Date.now();
    const list={title,id:key};
    const lists=existing?collection.lists.map(l=>l===existing?list:l):[...collection.lists,list];
    const next={...collection,lists};
    d.close();commit(id?moveTo(next,id,key,temporary?incoming:records):next);refreshDetails();
    if(!existing)$('trays').scrollLeft=$('trays').scrollWidth;
    note(id?catalog.get(id).name+' moved to '+title:title+' saved');
  };
  d.showModal();$('listName').focus();
}
// Opening the aisle needs profiles only. Keep the two other decoders and
// the meshing worker out of startup, even on a direct #aisle navigation.
let loadingViews=false;
async function loadAngles(){
  if(loadingViews)return;
  loadingViews=true;
  try{
    const front=await decodeSheet('front');
    heels=await decodeSheet('heel');
    views=front;
    try{
      builder=new Worker(new URL('boot-worker.js?v=24',import.meta.url),{type:'module'});
      builder.onmessage=e=>haveModel(e.data.tile,e.data.model);
      builder.onerror=e=>{
        e.preventDefault();builder?.terminate();builder=null;working=false;
        if(building!=null)waiting.unshift(building);
        building=null;pump();
      };
    }catch{}
    pump();
  }catch{
    waiting=[];note('The extra angles could not load. Tap the boot to retry.');
  }finally{loadingViews=false;}
}
function pump(){
  if(working||!waiting.length)return;
  if(!views){loadAngles();return;}
  const tile=waiting.shift();
  if(models.has(tile)){haveModel(tile,models.get(tile));return;}
  working=true;building=tile;
  if(builder)builder.postMessage({tile,side:profiles[tile],front:views[tile],heel:heels[tile]});
  else setTimeout(()=>{
    let result;try{result=buildBoot(profiles[tile],views[tile],heels[tile]);}catch{}
    haveModel(tile,result);
  },0);
}
// The pre-fitted boot is requested only on inspection or on a tilted shelf.
// A missing fit falls through to the same local three-view path as its peers.
const fitting=new Set(),fitFailed=new Set();
function requestModel(tile,priority=false){
  if(models.has(tile))return models.get(tile);
  if(building===tile||!ready)return;
  const id=viewProducts[tile].id;
  if(hasFit(id)&&!fitFailed.has(id)){
    if(fitting.has(id))return;
    fitting.add(id);
    loadFitted(id).then(model=>{
      fitting.delete(id);displayModel(tile,model);
    },()=>{
      fitting.delete(id);fitFailed.add(id);requestModel(tile,priority);
    });
    return;
  }
  if(viewProducts[tile].unranked){
    if(focusBoot?.tile===tile){
      $('modelPoster').textContent='3D unavailable. Open Photos to inspect this pair.';
      $('fitCaption').textContent='Original photos only';
      $('checkPhoto').onclick=()=>$('seePhotos').click();
      $('checkPhoto').textContent='Open photos';
    }
    return;
  }
  waiting=waiting.filter(k=>k!==tile);
  if(priority)waiting.unshift(tile);else waiting.push(tile);
  pump();
}
function haveModel(tile,model){
  working=false;building=null;
  displayModel(tile,model);pump();
}
function displayModel(tile,model){
  if(model){
    if(!compact||!focusBoot||focusBoot.tile===tile)models.set(tile,model);
    if(models.size>(compact?1:3)){
      const old=[...models.keys()].find(n=>n!==focusBoot?.tile&&n!==tile);
      if(old!==undefined)models.delete(old);
    }
    const item=tiles.get(viewProducts[tile].id);
    if(!walking&&item&&camera&&item.el.hidden===false)renderTile(item,model);
    if(focusBoot?.tile===tile)startViewer(focusBoot,model);
  }else if(focusBoot?.tile===tile)note('Only the side illustration is available.');
}
function paintCamera(item,c){
  const ctx=item.canvas.getContext('2d');
  item.canvas.style.bottom=c.inset?'calc(var(--cw) * '+(-c.inset)+')':'0px';
  item.canvas.width=c.width;item.canvas.height=c.height;
  ctx.drawImage(c,0,0);item.canvas.style.aspectRatio=c.width+'/'+c.height;
}
function renderTile(item,model){
  const {r}=item,key=r.id+':'+camera;
  let c=canvases.get(key);
  if(!camera)c=sprites[r.tile];
  if(!c&&model){
    c=node('canvas');c.width=372;c.height=Math.ceil(360/model.mesh.rx+24);
    drawBoot(c.getContext('2d'),model,orientation[camera],.051,354);
    // Align the bottom of the rendered sole with the contact shadow.
    const pixels=c.getContext('2d').lastFrame.data;
    let a=pixels.length-1;
    while(a>=0&&pixels[a]<70)a-=4;
    c.inset=a>0?Math.floor((pixels.length-1-a)/(4*c.width))/c.width:0;
    if(compact&&canvases.size>=12){
      const old=canvases.keys().next().value;
      canvases.get(old).width=0;canvases.delete(old);
    }
    c.getContext('2d').lastFrame=null;
    canvases.set(key,c);
  }
  if(c){paintCamera(item,c);item.angle=camera;}
  else requestModel(r.tile);
}
function thumbnail(r){
  const c=node('canvas','thumb');c.width=100;c.height=84;
  const base=sprites[r.tile];
  if(base){const h=base.height/base.width*98;c.getContext('2d').drawImage(base,1,82-h,98,h);}
  return c;
}
function createCard(r){
  const el=button('boot'),base=node('span','bootArt'),shadow=node('span','bootShadow'),canvas=node('canvas');
  const tag=node('span','bootTag'),title=node('span','bootName',r.name),score=node('b','value');
  const tagIcon=node('span','stamp');
  el.hidden=true;el.dataset.boot=r.id;base.append(shadow,canvas,tagIcon);tag.append(title,score);el.append(base,tag);
  $('pairs').append(el);
  const item={el,r,base,canvas,score,title,tagIcon};tiles.set(r.id,item);
  paintCamera(item,sprites[r.tile]);item.angle=0;
  el.addEventListener('click',e=>{if(e.detail===0)detail(r);});
  el.addEventListener('pointerdown',e=>startDrag(item,e));
  el.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const list={m:'maybe',w:'wish',Delete:'',Backspace:''}[e.key];
    if(list===undefined)return;
    e.preventDefault();assign(r.id,list===savedList(r.id)?.id?'':list);
  });
  return item;
}
function wood(row,w,y,depth,lip){
  const top=node('div','oak'),edge=node('div','grain');
  for(const [e,id] of [[top,'wood'],[edge,'edge']]){
    const c=node('canvas'),src=$(id);c.width=Math.min(src.width,Math.round(w*1.5));c.height=src.height;
    c.getContext('2d').drawImage(src,0,0,c.width,c.height);e.append(c);
  }
  top.style.cssText='top:'+(y-depth)+'px;height:'+depth+'px';
  edge.style.cssText='top:'+y+'px;height:'+lip+'px';
  row.append(top,edge);
}
const compactNames={rm:'Craftsman',danner:'Mtn. Light',wall:'Wallabee',docs:'2976',doc:'1460',moc:'Moc 875',timber:'Premium'};
let lanes=null;
let aisle=null,walking=false;
function dimensions(groups,w,h){
  const phone=w<741,tiny=w<365;
  const max=phone?(enlarged?2:4):(enlarged?(w<980?2:3):state.group==='all'?4:w<910?5:6);
  const board=state.group==='list';
  let n=0;
  for(const g of groups){
    g.lines=board?1:Math.max(1,Math.ceil(g.items.length/max));n+=g.lines;
  }
  // Combine short groups rather than devoting a shelf to a single shoe.
  const packed=!board&&groups.length>1&&(n>3||groups.some(g=>g.items.length===1));
  const plan=packed?packRows(groups,max):groups.flatMap(group=>{
    const perLine=Math.ceil(group.items.length/group.lines);
    return Array.from({length:group.lines},(_,line)=>{
      const offset=line*perLine;
      const items=group.items.slice(offset,offset+perLine);
      return {used:items.length,parts:[{group,offset,items}]};
    });
  });
  n=plan.length;
  const lip=phone?(enlarged?32:44):40;
  const preferred=phone?(enlarged?194:tiny?124:157):enlarged?292:200;
  const min=phone?(enlarged?171:tiny?115:127):enlarged?230:148;
  const cap=phone?(enlarged?253:192):enlarged?384:261;
  const step=clamp(n<=3?(h-14)/Math.max(1,n):preferred,min,cap);
  return {n,step,lip,phone,tiny,plan,packed,board,max};
}
function decorate(it){
  const {r,el}=it,tag=savedList(r.id);
  it.tagIcon.hidden=!tag;
  if(tag){
    it.tagIcon.className='stamp '+tone(tag.id);it.tagIcon.innerHTML=sym(listIcon(tag.id));it.tagIcon.title=tag.title;
  }
  it.score.textContent=metrics[state.metric].show(r);
  it.score.classList.toggle('price',state.metric!=='kept');
  el.ariaLabel='Explore '+r.brand+' '+r.name+(r.id==='black'?', three leathers':'')+', '+it.score.textContent+' '+metrics[state.metric].name.toLowerCase()+(tag?', in '+tag.title:'');
  el.title=r.brand+' '+r.name+' · '+money(r.retail)+' new · '+money(r.sold)+' median sale'+(tag?' · '+tag.title:'');
}
function layout(animate=true){
  if(!ready||drag)return;
  const list=shown(),shelves=shelfRows(list,state,collection);
  if(walking){updateWalk();return;}
  if(!tiles.size){
    setUpWood();
    for(const r of records)createCard(r);
  }
  const old={},scroll=rack.scrollTop,offsets=new Map();
  for(const band of rack.querySelectorAll('.lane'))offsets.set(band.dataset.drop,band.scrollLeft);
  const active=document.activeElement?.dataset?.boot;
  if(animate&&!reduced.matches)for(const [id,it] of tiles)if(!it.el.hidden)old[id]=it.el.getBoundingClientRect();
  const W=rack.clientWidth,H=rack.clientHeight;
  const {n,step,lip,phone,plan,packed,board,max}=dimensions(shelves,W,H);
  if(board)lanes=updateLanes(lanes,shelves);else lanes=null;
  const total=Math.round(step*n);
  $('rackRows').style.height=(total+12)+'px';
  rack.classList.toggle('mobile',phone);
  rack.classList.toggle('big',enlarged);
  rack.classList.toggle('board',board);
  rack.classList.toggle('packed',packed);
  for(const it of tiles.values()){
    it.el.hidden=true;
    if(it.el.parentNode!==$('pairs'))$('pairs').append(it.el);
  }
  for(const canvas of $('rackRows').querySelectorAll('canvas'))canvas.width=0;
  $('rackRows').replaceChildren();
  $('empty').hidden=list.length>0;
  const bands=[];
  for(const [row,{parts,used}] of plan.entries()){
    if(!list.length)break;
    const backScale=phone?.987:1-.035*Math.max(0,Math.min(2,2-row));
    const length=Math.floor(Math.min(phone?W*.973:W*.954,1590)*backScale);
    const left=(W-length)/2,depth=phone?16:clamp(step*.146,19,37);
    const y=row*step,bottom=step-lip-(phone?4:13);
    const shelf=node('div','bootRow');
    shelf.style.cssText='left:'+left+'px;top:'+y+'px;width:'+length+'px;height:'+step+'px';
    if(board)shelf.dataset.drop=parts[0].group.id;
    wood(shelf,length,bottom,depth,lip);
    $('rackRows').append(shelf);
    const indent=phone||packed?0:clamp(length*.156,130,218);
    const margin=phone?2:length*.017,space=length-indent-2*margin;
    const span=Math.min(space/Math.max(1,board?Math.min(4,max):used),phone?length*.62:400);
    const start=indent+margin+(board?0:(space-span*used)/2);
    let at=0;
    for(const {group,offset,items} of parts){
      const count=group.items.length;
      const title=group.title,label=node('div','family');
      const range=offset+1+'–'+(offset+items.length)+' of '+count;
      const compact=phone&&packed&&span*items.length<152;
      const concise=compact?title.replace(/ leather$/i,'').replace('Chromexcel','CXL').replace('R.M.Williams','R.M.W.'):title;
      label.append(node('b','',concise));
      if(!packed||span*items.length>(phone?209:233))
        label.append(node('span','',items.length<count?range:count+' '+(count===1?'pair':'pairs')));
      if(packed){
        label.title=title;
        label.style.left=(start+at*span)+'px';
        label.style.width=(span*items.length)+'px';
        if(at){
          const divider=node('div','divider');divider.style.left=label.style.left;
          shelf.append(divider);
        }
      }
      shelf.append(label);
      const rail=board?node('div','lane'):$('pairs');
      if(board){
        rail.dataset.drop=group.id;
        rail.style.cssText='left:'+start+'px;width:'+space+'px;';
        shelf.append(rail);bands.push(rail);
        if(!count)rail.append(node('div','here','Drop a boot here'));
      }
      const base=(board?0:y)+bottom-depth*.46;
      const maxHeight=bottom-depth*.46-(phone?27:packed?39:row?10:3);
      (board?lanes.get(group.id):items).forEach((r,j)=>{
        if(!r)return;
        const it=tiles.get(r.id),el=it.el;
        if(board)rail.append(el);
        el.hidden=false;
        const X=(board?0:left+start)+(at+j)*span;
        const size=Math.max(25,Math.min(maxHeight*profiles[r.tile].ratio,span*(phone?.87:.82),maxHeight*1.51));
        const top=base-size/profiles[r.tile].ratio;
        if(board)el.dataset.drop=group.id;else delete el.dataset.drop;
        el.style.cssText='top:'+top+'px;left:'+X+'px;width:'+span+'px;height:'+((board?0:y)+bottom+lip-top)+'px;--cw:'+size+'px;--bh:'+(base-top)+'px;--lh:'+lip+'px;--lift:'+(depth*.46)+'px;';
        it.title.textContent=r.name;decorate(it);
        if(it.angle!==camera)renderTile(it,models.get(r.tile));
        el.classList.toggle('narrow',!phone&&span<190);
      });
      at+=items.length;
    }
  }
  $('pairs').style.height=total+'px';
  for(const band of bands){
    band.scrollLeft=offsets.get(band.dataset.drop)||0;
    if(band.scrollWidth>band.clientWidth+4){
      const next=button('moreInLane','More');
      const update=()=>{
        const end=band.scrollLeft+band.clientWidth>=band.scrollWidth-4;
        next.textContent=end?'First':'More';
        next.ariaLabel=(end?'First pairs in ':'More pairs in ')+band.parentNode.querySelector('.family b').textContent;
      };
      next.onclick=()=>{
        const end=band.scrollLeft+band.clientWidth>=band.scrollWidth-4;
        band.scrollTo({left:end?0:band.scrollLeft+band.clientWidth,behavior:reduced.matches?'instant':'smooth'});
      };
      band.onscroll=update;band.parentNode.append(next);update();
    }
  }
  if(active&&!tiles.get(active)?.el.hidden)tiles.get(active).el.focus({preventScroll:true});
  rack.scrollTop=scroll;
  document.querySelector('.dragTip b').textContent='Drag to swap or save';
  document.querySelector('.dragTip span').textContent=board?'Swipe labels to scroll':'Tap for details';
  for(const it of tiles.values())if(!it.el.hidden&&compactNames[it.r.id]&&it.title.scrollWidth>it.title.clientWidth)
    it.title.textContent=compactNames[it.r.id];
  if(animate&&!reduced.matches&&!board)for(const [id,it] of tiles)if(!it.el.hidden){
    const after=it.el.getBoundingClientRect(),before=old[id];
    it.motion?.cancel();
    if(before){
      const x=before.left-after.left+(before.width-after.width)/2;
      const y=before.top-after.top+(before.height-after.height)/2;
      if(Math.abs(x)+Math.abs(y)>.5)
        it.motion=it.el.animate([{transform:'translate('+x+'px,'+y+'px) scale(.94)'},{transform:'translate(0,0) scale(1)'}],{duration:360,easing:'cubic-bezier(.18,.78,.2,1)'});
    }else it.motion=it.el.animate([{opacity:0},{opacity:1}],{duration:160});
  }
}
function goTop(){cancelAnimationFrame(glide);lanes=null;rack.scrollTop=0;}
function repaint(){
  if(!ready)return;
  const a=shown(),n=a.reduce((sum,r)=>sum+r.sales.length,0);
  $('totals').textContent=a.length+(a.length===1?' pair':' pairs')+' · '+n+' sold listings';
  const manual=manualLayout(state,collection);
  $('groupText').textContent=manual?.mixed?'Custom':groups[state.group];$('group').value=manual?.mixed?'custom':state.group;
  $('manualSort').disabled=!collection.layout;
  $('metricText').textContent=manual?'My order':metrics[state.metric].label;$('metric').value=manual?'manual':state.metric;
  const chips=$('activeFilters');chips.replaceChildren();
  function chip(key,title){
    const b=button('chip',title,'X');b.ariaLabel='Clear '+title;
    b.onclick=()=>{state[key]=defaults()[key];goTop();repaint();};
    if(key==='list')b.dataset.list='true';
    chips.append(b);
  }
  if(state.list)chip('list',collection.lists.find(l=>l.id===state.list)?.title);
  if(state.budget<750)chip('budget','Up to '+money(state.budget));
  if(state.color)chip('color',state.color);
  if(state.style)chip('style',state.style);
  if(state.minimum>1)chip('minimum',state.minimum+'+ sales');
  chips.hidden=!chips.childElementCount;$('filter').querySelector('.signal').hidden=chips.hidden;
  trayButtons();layout();repaintFilters();
}
for(const [k,v] of Object.entries(groups))$('group').add(new Option(v,k));
const customGroup=new Option('Custom','custom');customGroup.disabled=customGroup.hidden=true;$('group').add(customGroup);
for(const [k,v] of Object.entries(metrics))$('metric').add(new Option(v.label+(v.dir===1?' · low first':' · high first'),k));
const manualSort=new Option('My order','manual');manualSort.id='manualSort';$('metric').add(manualSort);
function setManual(active){
  if(!collection.layout)return;
  collection={...collection,layout:{...collection.layout,active}};
  if(active)state.group=collection.layout.group;
  saveState();
}
$('metric').onchange=e=>{
  const manual=e.target.value==='manual';
  if(!manual){state.metric=e.target.value;state.direction=metrics[state.metric].dir;}
  setManual(manual);goTop();repaint();
};
$('group').onchange=e=>{setManual(false);state.group=e.target.value;if(state.group==='list')state.list='';goTop();repaint();};
$('perspective').onclick=()=>{
  camera=(camera+1)%orientation.length;
  const msg=['Side view','Three-quarter view','Front view','Heel view'][camera];
  waiting=[];note(msg);
  $('perspective').title=msg+' · change viewing angle';
  toggle($('perspective'),camera!==0);layout(false);
};
$('sourceInfo').onclick=$('explain').onclick=()=>$('methods').showModal();
$('undoPick').onclick=undo;
let walkSize=100,resetWalk=true,lastShelfTop=0,walkLarge=false;
const navLink=$('aisleLink'),shelfLink=$('shelfLink'),urls=[];
let incoming=[],temporary=false,importQueue=null,keepFilter='',inspected=null;
function activeSaved(){
  return Object.keys(collection.saved).filter(id=>!!catalog.get(id)?.temporary===temporary);
}
function toggleImport(on){
  temporary=on;
  document.body.classList.toggle('browsingUpload',on);
  $('sortFile').hidden=!on;
  $('exitUpload').hidden=!on;
  $('compare').hidden=on;
  $('aisleCount').hidden=on||!walking;
  $('importButton').hidden=!walking||on;
  if(!on)keepFilter='';
  trayButtons();
}
// Display the same products in the walkable store, keeping the boot
// resale sample and imported files independent of catalog previews.
function openGear(){
  if(temporary)return;
  incoming=edc.map(item=>({
    id:'gear-'+item.id,gear:item,name:item.name==='Blacksmith'?item.name+' '+fits[item.id].sku:item.name,temporary:true,
    src:item.src??sprites[item.tile].toDataURL()
  }));
  for(const r of incoming)catalog.set(r.id,r);
  importQueue={photo:r=>r.src,constrain(){},close(){}};
  $('walk').setAttribute('aria-label','Walk down the everyday carry aisle');
  $('bootTitle').textContent='EDC aisle';document.title='EDC aisle — Spinshelf';
  $('exitUpload').textContent='Boot aisle';
  $('sortFile').options[0].textContent='Shelf order';
  document.querySelector('.dragTip b').textContent='Drag to swap or save';
  document.querySelector('.dragTip span').textContent='Tap to see gear';
  toggleImport(true);zoomControl();resetWalk=true;
  const u=new URL(location.href);u.searchParams.set('gear','1');
  window.history.replaceState(window.history.state,'',u);
}
function removeImported(){
  if(incoming[0]?.gear){
    const u=new URL(location.href);u.searchParams.delete('gear');
    window.history.replaceState(window.history.state,'',u);
    $('walk').setAttribute('aria-label','Walk down the boot aisle');
    $('bootTitle').textContent='Boot aisle';document.title='Boot aisle — Spinshelf';
    $('exitUpload').textContent='Close catalog';
    $('sortFile').options[0].textContent='File order';
  }
  importQueue?.close();importQueue=null;
  for(const r of incoming)catalog.delete(r.id);
  incoming=[];inspected=null;
  collection=readLists(JSON.stringify(collection));
  history=[];keepFilter='';$('sortFile').value='original';
  $('fileItems').value='';$('walkJson').value='';
  $('incomingImg').removeAttribute('src');
  $('incomingLink').replaceChildren();
  $('incomingName').textContent='';
  $('incomingLists').replaceChildren();
  toggleImport(false);
}
function inspectImported(r){
  const d=$('incomingItem');
  inspected=r;
  $('incomingName').textContent=r.name;$('incomingLink').replaceChildren();
  if(r.listing)$('incomingLink').append(link('View product',r.listing));
  const url=importQueue.photo(r);
  $('incomingImg').hidden=!url;if(url)$('incomingImg').src=url;
  $('incomingNote').textContent=url?'Imported photo · Saved picks last until you leave this catalog.':url===null?'No preview. Check the image link and cross-origin access.':'Loading photo…';
  if(r.gear){
    const g=r.gear;
    $('incomingNote').textContent=g.finish+' · '+(g.group==='Boots'?'Boot preview':'Concept illustration')+' · Picks last for this visit.';
    const lay=node('a','layFromAisle','Add to EDC flat lay');
    lay.href='carry.html?add='+g.id;
    $('incomingLink').append(lay);
    if(g.group==='Boots'){
      const inspect=node('a','layFromAisle','Inspect in 3D');
      inspect.href='./?boot='+g.id+'&expand=1#boots';
      $('incomingLink').append(inspect);
    }
  }
  const picks=$('incomingLists');picks.replaceChildren();
  for(const list of collection.lists){
    const selected=savedList(r.id)===list;
    const btn=button('pickBtn '+tone(list.id),list.title,selected?'Check':listIcon(list.id));
    toggle(btn,selected);
    btn.onclick=()=>{assign(r.id,selected?'':list.id,false);inspectImported(r);};
    picks.append(btn);
  }
  if(!d.open)d.showModal();
}
function fileRows(){
  const set=incoming.slice();
  if($('sortFile').value==='name')set.sort((a,b)=>a.name.localeCompare(b.name));
  if($('sortFile').value==='manual'&&collection.fileOrder)return collection.fileOrder.map(id=>catalog.get(id));
  return set;
}
function importedWalk(){
  $('fileManual').disabled=!collection.fileOrder;
  const set=fileRows().filter(r=>!keepFilter||collection.saved[r.id]===keepFilter);
  $('demoStatus').textContent=set.length+(incoming[0]?.gear?' items · EDC':' imported · This visit');
  $('emptyWalk').hidden=set.length>0;
  $('clearWalk').textContent=incoming[0]?.gear?'Show all gear':'Show all imported pairs';
  const rows=set.map(r=>({r,family:keepFilter?collection.lists.find(l=>l.id===keepFilter)?.title:(r.gear?'Everyday carry':'Your catalog')}));
  aisle.show(rows,resetWalk);resetWalk=false;
}
$('incomingItem').onclose=()=>{inspected=null;};
$('importButton').onclick=()=>{$('importProblem').textContent='';$('loadAisle').showModal();};
$('sortFile').onchange=()=>{resetWalk=true;updateWalk();};
$('exitUpload').onclick=()=>{removeImported();zoomControl();resetWalk=true;repaint();};
$('aisleForm').onsubmit=async e=>{
  e.preventDefault();
  const files=$('fileItems').files,json=$('walkJson').value.trim();
  const error=$('importProblem');
  error.textContent='';
  if(!files.length&&!json){error.textContent='Add photos or paste a UCP catalog.';return;}
  try{
    const parsed=files.length?await aisleFiles(files):aisleRecords(JSON.parse(json));
    if(!parsed.length)throw Error('No product photos were found.');
    removeImported();
    incoming=parsed;
    for(const r of incoming)catalog.set(r.id,r);
    importQueue=thumbnailQueue((r,url)=>{
      aisle.load(r,url);
      if(inspected===r)inspectImported(r);
    },compact);
    toggleImport(true);resetWalk=true;
    $('loadAisle').close();updateWalk();
  }catch(err){error.textContent=err instanceof SyntaxError?'That JSON could not be read. Check the format.':err.message;}
};
function updateWalk(){
  if(temporary){importedWalk();return;}
  $('clearWalk').textContent='No matching pairs · Reset filters';
  const items=shown();
  const rows=shelfRows(items,state,collection);
  const slots=displaySequence(rows,walkSize);
  $('emptyWalk').hidden=items.length>0;
  $('demoStatus').textContent=walkSize?items.length+(items.length===1?' model':' models')+' repeated for scale':items.length+' pairs · '+items.reduce((n,r)=>n+r.n,0)+' sales';
  document.querySelector('.dragTip b').textContent='Drag boots to swap or save';
  document.querySelector('.dragTip span').textContent='Swipe the aisle to move';
  aisle.show(slots,resetWalk);
  resetWalk=false;
}
let woodReady=false;
function setUpWood(){
  if(woodReady)return;
  studio();
  document.querySelector('.shopGrain').style.backgroundImage=document.querySelector('.wallTexture').style.backgroundImage;
  woodReady=true;
}
function desktopArt(){
  if(compact||urls.length)return;
  setUpWood();
  const world=$('world');
  for(const [id,name] of [['wood','oak'],['edge','grain']])
    world.style.setProperty('--'+name,'url("'+$(id).toDataURL('image/jpeg',.86)+'")');
  world.style.setProperty('--grit',document.querySelector('.wallTexture').style.backgroundImage);
  for(const c of sprites)urls.push(c.toDataURL('image/png'));
}
function initWalk(){
  walkSize=Number($('aisleCount').value);
  aisle=createAisle({
    compact,
    unavailable:err=>{
      if(!walking)return;
      if(err)console.warn('Aisle rendering failed',err);
      aisle.hide();
      location.replace('#boots');
      note('Couldn’t draw the aisle. Showing the boot shelves.');
    },
    mini:r=>sprites[r.tile],
    photo:r=>r.temporary?importQueue.photo(r):urls[r.tile],
    visible:set=>importQueue?.constrain(set),
    badge:r=>savedList(r.id),
    metric:r=>r.temporary?'':metrics[state.metric].show(r),
    caption:r=>r.temporary?(r.gear?.finish??'Imported photo'):r.brand+' · '+metrics[state.metric].show(r)+' '+metrics[state.metric].name,
    select:r=>r.temporary?inspectImported(r):detail(r),
    hold:(r,pick,e)=>{startDrag(tiles.get(r.id)||{el:pick.canvas,r},e,pick);return true;}
  });
  const route=()=>{
    const active=location.hash==='#aisle';
    if(active===walking)return;
    cancelGrip();
    if(active)lastShelfTop=rack.scrollTop;
    if(!active&&temporary)removeImported();
    $('importButton').hidden=!active;
    walking=active;
    document.body.classList.toggle('walking',active);
    $('walk').hidden=!active;rack.hidden=active;
    $('aisleCount').hidden=$('demoStatus').hidden=!active;
    $('bootTitle').textContent=active?'Boot aisle':'Leather boots';
    document.title=(active?'Boot aisle':'Leather boots')+' — Spinshelf';
    (active?shelfLink:navLink).removeAttribute('aria-current');
    (active?navLink:shelfLink).setAttribute('aria-current','page');
    if(active){
      waiting=[];desktopArt();
      if(new URLSearchParams(location.search).get('gear')==='1')openGear();
      if(ready)updateWalk();
    }else{aisle.hide();layout(false);rack.scrollTop=lastShelfTop;}
    zoomControl();
  };
  window.addEventListener('hashchange',route);
  function syncSize(){
    if($('aisleCount').value==='gear'){
      $('aisleCount').value=String(walkSize);
      if(walking&&!temporary){openGear();updateWalk();}
      return;
    }
    const next=Number($('aisleCount').value);
    if(next===walkSize||temporary)return;
    walkSize=next;resetWalk=true;walkLarge=false;zoomControl();
    if(walking)updateWalk();
  }
  $('aisleCount').onchange=syncSize;
  window.addEventListener('pageshow',()=>requestAnimationFrame(syncSize));
  requestAnimationFrame(syncSize);
  $('clearWalk').onclick=()=>{if(temporary){keepFilter='';trayButtons();updateWalk();return;}state=defaults();repaint();};
  route();
}
function zoomControl(){
  const large=walking?walkLarge:enlarged,b=$('enlarge');
  toggle(b,large);b.innerHTML=sym(large?'ZoomOut':'ZoomIn');
  b.title=b.ariaLabel=temporary?(large?'Fit more items':'Larger items'):(large?'Fit more boots':'Larger boots');
}
$('enlarge').onclick=()=>{
  if(walking){walkLarge=!walkLarge;aisle.setZoom(walkLarge?1.32:1);}
  else{enlarged=!enlarged;goTop();layout();}
  zoomControl();
};
$('showAll').onclick=()=>{state=defaults();goTop();repaint();};
for(const [k,sel] of [['color','filterColor'],['style','filterStyle']]){
  $(sel).add(new Option('All '+k+'s',''));
  for(const v of new Set(records.map(r=>r[k])))$(sel).add(new Option(v,v));
}
const selections=()=>({budget:+$('budget').value,style:$('filterStyle').value,color:$('filterColor').value,minimum:+$('minCount').value});
function repaintFilters(){
  $('maxLabel').textContent=money(+$('budget').value);
  const n=sorted({...state,...selections()},collection).length;
  $('applyFilter').textContent='Show '+n+' '+(n===1?'pair':'pairs');
}
function setFilters(s){
  $('budget').value=s.budget;$('filterColor').value=s.color;$('filterStyle').value=s.style;$('minCount').value=s.minimum;
  repaintFilters();
}
$('filterForm').oninput=repaintFilters;
$('filter').onclick=()=>{setFilters(state);$('filters').showModal();};
$('clearFilter').onclick=()=>setFilters(defaults());
$('filterForm').onsubmit=e=>{
  e.preventDefault();Object.assign(state,selections());$('filters').close();goTop();repaint();
};

// Pointer capture keeps the same grip as the boot crosses shelf and list boundaries.
let drag=null,dragFrame=0,last=0,glide=0;
function coast(velocity){
  if(reduced.matches||Math.abs(velocity)<.08)return;
  let start=performance.now();
  function tick(t){
    const dt=clamp(t-start,1,36),y=rack.scrollTop;
    start=t;
    rack.scrollTop+=velocity*dt;
    velocity*=Math.exp(-dt/200);
    if(y!==rack.scrollTop&&Math.abs(velocity)>.055)glide=requestAnimationFrame(tick);
  }
  glide=requestAnimationFrame(tick);
}
document.addEventListener('pointerdown',()=>cancelAnimationFrame(glide),true);
const ghost=$('floatBoot');
const ring=node('div','holdRing');document.body.append(ring);ring.hidden=true;
function startDrag(item,e,pick=null){
  if(drag||e.button!==0||!e.isPrimary)return;
  const rect=pick?.rect||item.canvas.getBoundingClientRect(),x=e.clientX,y=e.clientY;
  const lane=item.el.closest('.lane');
  // Product art is draggable immediately. Labels and the wood between
  // products remain swipe surfaces on a crowded phone.
  const label=e.target.closest('.bootTag,.priceRail')||
    (pick?.canvas.classList.contains('walkHit')&&y>pick.canvas.getBoundingClientRect().top+pick.canvas.clientHeight*.82);
  const context=!label||e.pointerType!=='touch'?'product':pick?'walk':
    lane&&lane.scrollWidth>lane.clientWidth+1?'lane':rack.scrollHeight>rack.clientHeight+3?'shelf':'fixed';
  const pointer=gesture(e.pointerType==='touch',x,y,e.timeStamp);
  const g=drag={item,id:e.pointerId,sx:x,sy:y,x,y,rect,pointer,context,lane,pick,started:false,lastMove:e.timeStamp,speed:0,
    b:body('boot',rect.x+rect.width/2,rect.y+rect.height/2)};
  (pick?$('hall'):item.el).setPointerCapture(e.pointerId);
  g.hold=setTimeout(()=>{if(drag===g&&pointer.mode==='pending')lift(g);},HOLD_MS);
  ring.hidden=false;
  ring.style.left=x+'px';ring.style.top=y+'px';
}
function lift(g){
  if(g.started)return;
  clearTimeout(g.hold);ring.hidden=true;
  const {item,b,rect,pointer,pick}=g;
  pointer.mode='carry';g.started=true;
  const src=pick?.source||item.canvas;
  const c=node('canvas');
  c.width=src.naturalWidth||src.width;c.height=src.naturalHeight||src.height;c.getContext('2d').drawImage(src,0,0);
  if(pick?.filter)c.style.filter=pick.filter;
  ghost.replaceChildren(c);
  ghost.style.width=rect.width+'px';ghost.style.height=rect.height+'px';
  ghost.hidden=false;document.body.classList.add('carrying');(pick?.canvas||item.el).classList.add('lifted');
  if(pick)aisle.refresh();
  g.rise=clamp(rect.height*.25,12,32)+(pointer.touch?12:0);
  const dx=clamp((g.sx-b.x)*.6+rect.width*.06,-rect.width*.23,rect.width*.26);
  grabBody(b,g.sx,g.sy-g.rise,dx,-rect.height*.16);
  if(!reduced.matches)b.omega=1.95;
  last=0;carry(performance.now());
}
function targetAt(x,y){
  const hit=document.elementFromPoint(x,y);
  const target=hit?.closest('[data-boot],[data-drop]');
  if(target)return target;
  // Include the padded area around the list buttons on small screens.
  const strip=$('trays').getBoundingClientRect();
  if(x>=strip.left&&x<=strip.right&&y>=strip.top-8&&y<=strip.bottom+8)
    return [...$('trays').querySelectorAll('[data-drop]')].find(el=>{
      const box=el.getBoundingClientRect();return x>=box.left-3&&x<=box.right+3;
    });
  if(walking||!hit?.closest('#rack'))return null;
  // A drop on the shelf just above a short boot counts as that slot.
  for(const {el} of tiles.values())if(!el.hidden){
    const box=el.getBoundingClientRect();
    if(x>=box.left&&x<box.right&&y>=box.top-23&&y<box.bottom)return el;
  }
  return null;
}
function swapBoots(from,to){
  if(temporary){
    const fileOrder=swapSlots(fileRows().map(r=>r.id),from,to);
    commit({...collection,fileOrder,sortBefore:$('sortFile').value});
  }else{
    const next=arrange(state,collection,from,to);
    if(next===collection)return;
    commit(next);
  }
  note('Positions swapped · My order');
}
function highlightDrop(){
  let to=targetAt(drag.x,drag.y);
  if(to?.dataset.boot===drag.item.r.id)to=null;
  if(drag.to!==to){
    drag.to?.classList.remove('over');drag.to=to;to?.classList.add('over');
  }
}
function carry(t){
  if(!drag?.started)return;
  const g=drag,{b,rect}=g;
  const dt=last?Math.min(.05,(t-last)/1000):1/60;last=t;
  b.grip.x=g.x;b.grip.y=g.y-g.rise;
  stepBody(b,dt,{size:rect.width,floor:innerHeight+150,ceiling:rect.height*.45,soft:reduced.matches});
  ghost.style.transform='translate3d('+(b.x-rect.width/2)+'px,'+(b.y-rect.height/2)+'px,0) rotate('+b.roll+'rad) scale(1.13)';
  const tray=$('trays').getBoundingClientRect(),v=rack.getBoundingClientRect();
  const edge=(x,left,right)=>x<left+22?-1:x>right-22?1:0;
  if(Math.hypot(g.x-g.sx,g.y-g.sy)>15){
    if(g.y>tray.top-15&&g.x>=tray.left&&g.x<=tray.right)
      $('trays').scrollLeft+=edge(g.x,tray.left,tray.right)*dt*260;
    else if(!walking&&g.y>v.top&&g.y<v.bottom){
      rack.scrollTop+=edge(g.y,v.top,v.bottom)*dt*220;
      const lane=targetAt(g.x,g.y)?.closest('.lane');
      if(lane){
        const box=lane.getBoundingClientRect();
        lane.scrollLeft+=edge(g.x,box.left,box.right)*dt*230;
      }
    }
  }
  highlightDrop();dragFrame=requestAnimationFrame(carry);
}
function moveDrag(e){
  if(!drag||e.pointerId!==drag.id)return;
  const g=drag,dy=g.y-e.clientY,dx=g.x-e.clientX;
  g.x=e.clientX;g.y=e.clientY;
  const mode=decide(g.pointer,g.x,g.y,e.timeStamp,g.context);
  if(mode==='pending')return;
  clearTimeout(g.hold);ring.hidden=true;
  if(mode==='carry'){lift(g);return;}
  if(mode==='pan'){
    aisle.pan(g.panning?-dx:g.x-g.sx,g.panning?-dy:g.y-g.sy,e.pointerId);
    g.panning=true;return;
  }
  if(mode==='lane'){g.lane.scrollLeft+=dx;return;}
  rack.scrollTop+=dy;
  g.speed=.45*g.speed+.55*clamp(dy/Math.max(e.timeStamp-g.lastMove,5),-2.8,2.8);
  g.lastMove=e.timeStamp;
}
function endDrag(e){
  if(!drag||e.pointerId!==drag.id)return;
  const g=drag,{r,el}=g.item;
  clearTimeout(g.hold);ring.hidden=true;
  const at=e.type==='pointerup'?targetAt(e.clientX,e.clientY):null;
  const end=g.started?ghost.getBoundingClientRect():null;
  drag=null;cancelAnimationFrame(dragFrame);g.to?.classList.remove('over');ghost.hidden=true;
  document.body.classList.remove('carrying');(g.pick?.canvas||el).classList.remove('lifted');
  if(g.started&&g.pick)aisle.refresh();
  if(e.type!=='pointerup')return;
  const mode=g.pointer.mode;
  if(mode==='scroll'){if(e.timeStamp-g.lastMove<80)coast(g.speed);return;}
  if(mode==='pan'||mode==='lane')return;
  if(!g.started&&g.pick&&aisle.faceSlot(g.pick.index))return;
  if(!g.started){if(r.temporary)inspectImported(r);else detail(r);return;}
  const other=at?.dataset.boot;
  const differentList=state.group==='list'&&!temporary&&other&&collection.saved[other]!==collection.saved[r.id];
  const swap=other&&other!==r.id&&!differentList;
  const dest=differentList?(collection.saved[other]||'none'):at?.dataset.drop;
  const target=dest||swap?at.getBoundingClientRect():g.rect;
  if(swap){swapBoots(r.id,other);return;}
  if(dest==='create')editList(null,r.id);
  else if(dest)assign(r.id,dest);
  if(!reduced.matches){
    const dupe=ghost.cloneNode(false);dupe.id='';dupe.className='flying';
    dupe.hidden=false;dupe.style.cssText='width:'+end.width+'px;height:'+end.height+'px;left:'+end.x+'px;top:'+end.y+'px';
    dupe.append(ghost.firstChild);document.body.append(dupe);
    const dx=target.x+target.width/2-(end.x+end.width/2),dy=target.y+target.height/2-(end.y+end.height/2);
    const scale=dest?.22:.88;
    dupe.animate([{transform:'translate(0,0)',opacity:1},{transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')',opacity:0}],{duration:200,easing:'ease-out'}).finished.then(()=>dupe.remove());
  }
}
window.addEventListener('pointermove',moveDrag);
for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,endDrag);
function cancelGrip(){if(drag)endDrag({pointerId:drag.id});}
window.addEventListener('blur',cancelGrip);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelGrip();});
rack.addEventListener('contextmenu',e=>{if(e.target.closest('.boot'))e.preventDefault();});
window.addEventListener('keydown',e=>{
  if(!document.querySelector('dialog[open]')){
    if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();undo();}
    if(e.key==='Escape'&&drag)endDrag({pointerId:drag.id});
  }else if($('details').open&&!$('editList').open&&['ArrowLeft','ArrowRight'].includes(e.key)&&!e.target.closest('select,input')){
    e.preventDefault();hop(e.key==='ArrowLeft'?-1:1);
  }
});

let viewer=null,detailOrder=[],resume=null,snapMode=new URLSearchParams(location.search).get('snap')==='1';
function stopViewer(){
  $('details').classList.remove('inspecting');
  if(!viewer)return;
  viewer.cleanup?.();
  cancelAnimationFrame(viewer.raf);cancelAnimationFrame(viewer.refining);
  viewer.abort?.abort();viewer.resize?.disconnect();
  if(viewer.model.fitted){
    releaseIron(viewer.model);
  }
  const canvas=$('modelCanvas');
  if(canvas){
    if(!viewer.hardware){const ctx=canvas.getContext('2d');if(ctx)ctx.lastFrame=null;}
    canvas.width=0;
  }
  viewer=null;
}
function startViewer(r,model){
  if(viewer?.r===r||!$('details').open)return;
  stopViewer();
  const port=$('modelPort');
  let canvas=$('modelCanvas'),ctx,hardware;
  const dialog=$('details'),options=new URLSearchParams(location.search);
  const mobile=matchMedia('(max-width:760px), (max-height:540px) and (pointer:coarse)');
  const photo=model.fitted?photoLayer(port,$('photoBadge'),()=>tick()):null;
  let W=port.clientWidth,H=port.clientHeight;
  let s=Math.min(.91*W,model.mesh.rx*H*.74);
  let size=s/model.mesh.rx;
  const full=!!model.fitted;
  const tour=full?photoTour(model.spec):[];
  const rail=full?photoRail($('snapRail'),tour,jumpPhoto):null;
  let locked=null,returnPose=null,inheritedFraming=false;
  const guides=full?node('div','photoGuides'):null;
  const back3D=full?button('return3D','Back to 3D','Orbit'):null;
  if(full){
    guides.setAttribute('role','group');
    guides.setAttribute('aria-label','Photos near this angle');
    guides.hidden=!snapMode;
    back3D.hidden=true;
    port.append(guides,back3D);
    back3D.onclick=()=>{restorePose();port.focus({preventScroll:true});};
  }
  let floor=full?H*.5:H*.874-size*.515;
  const v=viewer={r,model,raf:0,refining:0};
  let cw=full?W:s*1.19,ch=full?H:size*1.34;
  let frame,projection,transition=null,manualCompact=false;
  let view={zoom:1,x:0,y:0},panning=false;
  const photoButton=$('photoSnap'),hint=$('gestureHint');
  const expanded=()=>dialog.classList.contains('inspecting');
  function focusView(on){
    if(expanded()===on)return;
    dialog.classList.toggle('inspecting',on);
    dialog.scrollTop=0;
    const el=$('expandModel');
    el.innerHTML=sym(on?'Minimize':'Maximize');
    el.title=el.ariaLabel=on?'Show product details':'Expand viewer';
    toggle(el,on);resize();
  }
  function autoFocus(){
    if(!mobile.matches||manualCompact||expanded())return;
    const before=port.getBoundingClientRect();
    focusView(true);
    if(!reduced.matches&&fingers.size<2){
      const after=port.getBoundingClientRect();
      const dy=before.top+before.height/2-after.top-after.height/2;
      port.animate([{transform:'translateY('+dy+'px)'},{transform:'none'}],
        {duration:190,easing:'cubic-bezier(.2,.75,.25,1)'});
    }
  }
  const shadow=$('modelShadow');
  let dimensions=0,high=null,settled=false;
  const selector=$('motionMode');
  let preference=options.get('quality');
  if(!modes.includes(preference))try{preference=localStorage.getItem('spinshelf-motion');}catch{}
  const quality=motionQuality(preference);
  if(selector&&full){
    selector.value=quality.mode;selector.disabled=false;
    selector.onchange=()=>{
      quality.set(selector.value);
      try{localStorage.setItem('spinshelf-motion',quality.mode);}catch{}
      dirty=true;tick();
    };
  }else selector?.remove();
  function software(){
    if(v!==viewer)return;
    hardware?.dispose();hardware=null;v.hardware=false;
    const replacement=canvas.cloneNode(false);
    canvas.replaceWith(replacement);canvas=replacement;
    ctx=canvas.getContext('2d');
    dirty=true;settled=false;quality.pause();tick();
  }
  if(full&&model.finish&&options.get('renderer')!=='cpu'){
    try{hardware=turntable(canvas,model,software);v.hardware=!!hardware;}
    catch(e){console.warn('Falling back to software rendering',e);software();}
  }
  if(!hardware)ctx=canvas.getContext('2d');
  function paintGL(){
    try{
      if(hardware.render(projection.yaw,projection.pitch,projection.size*dimensions,projection.x*dimensions,projection.y*dimensions))return true;
    }catch(e){console.warn('Switching to software rendering',e);}
    software();return false;
  }
  // Keep motion and the final still on a single canvas. Finish one strip
  // per frame and present the entire sharper image at once, only if the
  // user is still inspecting the same pose. A new drag cancels the job.
  function fitCanvas(still=false){
    const scale=full?motionScale(cw*ch,devicePixelRatio,quality.tier,hardware,still):
      compact?Math.min(1.55,devicePixelRatio,Math.sqrt(420000/(cw*ch))):clamp(devicePixelRatio,1.32,2);
    const w=Math.max(1,Math.round(cw*scale)),h=Math.max(1,Math.round(ch*scale));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    dimensions=scale;
    canvas.style.width=cw+'px';canvas.style.height=ch+'px';
    canvas.style.left=canvas.style.top='0px';
    shadow.style.width=s*.95+'px';
  }
  function cancelRefinement(){
    cancelAnimationFrame(v.refining);v.refining=0;settled=false;
  }
  // Opt-in timing on the device doing the drawing. No telemetry or
  // persistent state. Exclude idle gaps and report refinement separately.
  const meter=full&&options.get('perf')==='1'?document.createElement('span'):null;
  let lastStill=0,idleFrame=0;
  function updateMeter(){
    if(!meter)return;
    const path=hardware?'GPU'+(hardware.samples?' '+hardware.samples+'× MSAA':''):'CPU';
    const frame=quality.fps?quality.fps+' fps':'Drag to measure';
    meter.textContent=[path,tiers[quality.tier],frame,lastStill?'Sharp in '+lastStill+' ms':''].filter(Boolean).join(' · ');
  }
  if(meter){meter.id='renderMeter';port.append(meter);updateMeter();}
  let baseReady=false,requestedSeam=false,requestedSole=false,loadingExtra=false;
  function extraDetail(){
    if(!baseReady||v!==viewer||(locked&&!locked.crop.detail)||loadingExtra)return;
    const bottom=projection.pitch<-.42;
    if(bottom?requestedSole:requestedSeam||view.zoom<1.4&&!locked?.crop.detail)return;
    if(bottom)requestedSole=true;else requestedSeam=true;
    loadingExtra=true;
    (bottom?soleDetail:seamDetail)(model,v.abort.signal).then(loaded=>{
      if(v!==viewer)return;
      loadingExtra=false;
      if(loaded){dirty=true;tick();}
      else if(settled)extraDetail();
    });
  }
  function refine(){
    if(hardware){
      fitCanvas(true);
      if(paintGL()){
        settled=true;extraDetail();
        if(meter){lastStill=0;updateMeter();}
      }
      return;
    }
    // At rest spend pixels on the projected boot, especially the narrow
    // front view. Crop only the empty margins, keeping original scale.
    const Wc=locked?.crop.detail?cw:Math.min(cw,Math.ceil(frame.w*view.zoom+Math.abs(view.x)*2+8));
    const Hc=locked?.crop.detail?ch:Math.min(ch,Math.ceil(frame.h*view.zoom+Math.abs(view.y)*2+8));
    const scale=Math.min(Math.max(2,devicePixelRatio,view.zoom),Math.sqrt((compact?640000:880000)/(Wc*Hc)));
    const w=Math.floor(Wc*scale),h=Math.floor(Hc*scale);
    if(!high||high.width!==w||high.height!==h)high=ctx.createImageData(w,h);
    const started=meter?performance.now():0;
    const job=refineIron(model,w,h,projection.yaw,projection.pitch,projection.size*scale,high.data,projection.x*scale,projection.y*scale);
    function step(){
      v.refining=0;
      if(viewer!==v||dirty||document.hidden)return;
      if(!job.next().done){v.refining=requestAnimationFrame(step);return;}
      canvas.width=w;canvas.height=h;ctx.putImageData(high,0,0);
      canvas.style.width=Wc+'px';canvas.style.height=Hc+'px';
      canvas.style.left=(cw-Wc)/2+'px';canvas.style.top=(ch-Hc)/2+'px';
      if(meter){lastStill=Math.round(performance.now()-started);updateMeter();}
      settled=true;extraDetail();
    }
    v.refining=requestAnimationFrame(step);
  }
  let angle=full?.68:orientation[camera]||.38,spin=false,previous=0,dirty=true,hand=null,velocity=0;
  const spinButton=$('spinBoot');
  let pitch=full?.16:.054,held=0,pinch=null,tap=null;
  // Align the heel camera with the long axis of the asymmetric last.
  const heel=full?[-Math.PI/2-.044,.112]:[-Math.PI/2,.045];
  const firstView=full&&!resume&&options.get('boot')===r.id&&options.get('view');
  const quarter=model.spec?.poses?.find(p=>p.label==='Quarter');
  const side=model.spec?.poses?.find(p=>p.label==='Side');
  if(quarter){angle=quarter.yaw;pitch=quarter.pitch;}
  else if(firstView==='quarter'){angle=Math.PI-.76;pitch=.052;}
  const heelFirst=firstView==='heel';
  const underfoot=firstView==='sole'||firstView==='tread'||firstView==='arch';
  const extraViews=[
    ...Object.values(upperViews).filter(p=>p!==upperViews.back),
    ['under-laces',2.4,-.17,779,750,-13,1.85,2.1],
    ['arch',0,-.78,522,952,-16,1.06,1.28],
    ['tread',Math.PI/2,-Math.PI/2,548,945,-20,2.63],
    ['eyelet',2.56,.31,699,756,-86,2.58],
    ['collar',Math.PI/2-.055,.37,320,490,-22,1.69]
  ];
  const poses=[...(model.spec?.views??closeups),...extraViews,...tour.filter(t=>t.focus).map(t=>targetAtAngle(t,Math.PI/2).focus)];
  let focus=poses.find(p=>p[0]===firstView);
  if(full)$('checkPhoto').onclick=()=>{
    if(spin){spin=false;updatePlay();}velocity=0;
    const close=inspecting(focus,view.zoom,angle,pitch);
    const matched=model.spec.inspectionPhoto?model.spec.inspectionPhoto(focus?.[0],close,angle,pitch,view.zoom):
      pitch<-.78?[4,.48,.585,view.zoom>1.5?4.8:1.14]:
      firstView==='eyelet'&&close?[2,.452,.615,5.4]:
      firstView==='collar'&&close?[6,.29,.312,3.52]:
      firstView==='quarter-seam'&&close?[0,.5,.678,3.8]:
      view.zoom>1.5?[7,.5,.5,1]:[2,.5,.5,1];
    openPhotos(sym,r.link,matched,r.id);
  };
  if(focus){angle=focus[1];pitch=focus[2];}
  if(firstView==='laces'){angle=quarter?.yaw??(snapMode?Math.PI-.76:.8);pitch=.22;}
  if(heelFirst)[angle,pitch]=heel;
  const front=full?[Math.PI/2-.055,.245]:[Math.PI/2,.045];
  if(firstView==='front')[angle,pitch]=front;
  if(firstView==='side'){angle=side?.yaw??0;pitch=side?.pitch??.045;}
  const initialTarget=tour.find(t=>t.key===firstView);
  if(initialTarget&&!focus){
    angle=initialTarget.yaw??(H>W?-initialTarget.pitch:0);pitch=initialTarget.pitch;
  }
  const presets=[['sideBoot',side?.yaw??0,side?.pitch??.045],['frontBoot',...front],['backBoot',...heel]];
  const presetKey={sideBoot:'side',frontBoot:'front',backBoot:'heel',topBoot:'top',soleBoot:'sole'};
  if(full)presets.push(['soleBoot',0,-Math.PI/2],['topBoot',0,Math.PI/2]);
  const fingers=new Map();
  const updatePlay=()=>{
    spinButton.innerHTML=sym(spin?'Pause':'Orbit')+(spin?'Pause':'Spin');
    toggle(spinButton,spin);
  };
  // Zoom and pan move the projection itself. Both rendering passes keep the
  // same viewport and pixel budgets at 1× and 5×, even on high-DPR phones.
  function draw(t){
    if(v!==viewer)return;
    v.raf=0;
    if(document.hidden){quality.pause();return;}
    const dt=previous?clamp((t-previous)/1000,0,.06):1/60;previous=t;
    if(transition){
      transition.q=clamp((t-transition.start)/320,0,1);
      if(transition.q===1)transition=null;
      dirty=true;
    }else if(spin){angle+=dt*.84;dirty=true;}
    else if(!hand&&Math.abs(velocity)>.025){angle+=dt*velocity;velocity*=Math.exp(-dt*4.5);dirty=true;}
    const turning=spin||transition||Math.abs(velocity)>.025||fingers.size;
    if(full&&turning&&dirty){
      cancelAnimationFrame(idleFrame);
      quality.observe(t);
      if(!spin&&!transition&&fingers.size){
        // A spare frame means the pointer slowed down. Don't treat
        // the next input gap as time spent drawing a frame.
        idleFrame=requestAnimationFrame(()=>{if(!v.raf)quality.pause();});
      }
      if(meter){lastStill=0;updateMeter();}
    }else if(!turning)quality.pause();
    if(dirty){
      cancelRefinement();
      if(!hardware||turning)fitCanvas();
      if(full){
        frame=frameBounds(projectedBounds(model.mesh.v,angle,pitch),W,H);
        if(!inheritedFraming&&!(locked?.presentation==='aligned'&&locked.crop.detail))limitPan(view,frame,W,H);
        if(snapMode&&!locked&&!transition)showGuides();
        guides.hidden=!snapMode||!!locked||!!transition;
        projection=locked?.presentation==='reference'?referenceProjection(locked,model.mesh.v,locked.photoView,W,H):
          locked?.crop.detail?detailProjection(locked,model.mesh.v,view,W,H):
          {yaw:angle,pitch,size:frame.scale*view.zoom,x:frame.x*view.zoom+view.x,y:frame.y*view.zoom+view.y};
        if(transition)projection=glideCamera(transition.from,projection,transition.q);
        if(hardware){
          if(turning&&!paintGL())return;
        }else drawBoot(ctx,model,projection.yaw,projection.pitch,projection.size*model.mesh.rx*dimensions,projection.x*dimensions,projection.y*dimensions);
      }else{
        const fit=1+.34*Math.abs(Math.sin(angle)*pitch);
        frame={w:s/fit,h:size/fit};limitPan(view,frame,W,H);
        drawBoot(ctx,model,angle,pitch,s*dimensions/fit);
      }
      for(const [id,y,p] of presets){
        const selected=!spin&&(locked?locked.key===presetKey[id]:(Math.abs(p)===Math.PI/2||Math.cos(angle-y)>.999)&&Math.abs(pitch-p)<.035);
        if($(id).getAttribute('aria-pressed')!==String(selected))toggle($(id),selected);
      }
      dirty=false;
    }
    if(full&&!turning&&!settled&&!v.refining)refine();
    const left=(W-cw)/2+(full?0:view.x),top=floor-ch/2+(full?0:view.y);
    canvas.style.transform='translate3d('+left+'px,'+top+'px,0) scale('+(full?1:view.zoom)+')';
    shadow.style.opacity=String(full?Math.cos(projection.pitch)**2:1);
    shadow.style.left=W/2+view.x+'px';
    if(full){
      const sin=Math.sin(projection.yaw),cos=Math.cos(projection.yaw);
      const base=projection.size/(1+.059*sin*sin);
      const contact=x=>{
        const z=-sin*x,k=base/(1-.177*(z*Math.cos(projection.pitch)-.49*Math.sin(projection.pitch)));
        return [k*x*cos,k*(.49*Math.cos(projection.pitch)+z*Math.sin(projection.pitch))];
      };
      const [hx,hy]=contact(.57),[tx,ty]=contact(-.31);
      shadow.style.left=W/2+projection.x+(tx+hx)/2+'px';
      shadow.style.top=floor+projection.y+(hy+ty)/2+'px';
      shadow.style.width=Math.abs(tx-hx)+base*.64+'px';
      shadow.style.transform='translate(-50%,-50%) rotate('+Math.atan((hy-ty)*(hx-tx)/((hx-tx)**2+base*base*.044))+'rad)';
      if(!transition){
        let soleFit;
        if(locked?.crop.polar===-1){
          locked.native??=projectedBounds(model.mesh.v,locked.crop.polarYaw,locked.pitch);
          soleFit=soleWindow(locked,locked.native,projection);
        }
        const ground=photo.show(W/2+(soleFit?.x??view.x),floor+(soleFit?.y??view.y),
          soleFit?.w??frame.w*view.zoom,soleFit?.h??frame.h*view.zoom,activeView());
        if(hand?.intent.mode==='carry'&&port.classList.contains('photographic'))$('photoBadge').textContent='3D · Release for photo';
        if(ground){
          shadow.style.left=ground.x+'px';shadow.style.top=ground.y+'px';
          shadow.style.width=ground.w+'px';
          shadow.style.transform='translate(-50%,-50%) rotate('+ground.roll+'rad)';
        }
      }
    }
    if(transition||spin||Math.abs(velocity)>.025&&!hand)tick();else previous=0;
  }
  function tick(){if(v===viewer&&!v.raf)v.raf=requestAnimationFrame(draw);}
  v.redraw=tick;
  function resize(){
    if(v!==viewer||!port.clientWidth||!port.clientHeight)return;
    if(W===port.clientWidth&&H===port.clientHeight)return;
    const old=frame,oldW=W,oldH=H;
    W=port.clientWidth;H=port.clientHeight;
    s=Math.min(.91*W,model.mesh.rx*H*.74);size=s/model.mesh.rx;
    floor=full?H*.5:H*.874-size*.515;
    cw=full?W:s*1.19;ch=full?H:size*1.34;dirty=true;
    if(full&&old){
      const next=frameBounds(projectedBounds(model.mesh.v,angle,pitch),W,H);
      const ratio=next.scale/old.scale;
      const start=locked?.presentation==='reference'?null:locked?.start,z=start?view.zoom/start.zoom:1;
      const pan=start?{x:view.x-start.x*z,y:view.y-start.y*z}:null;
      view.x*=ratio;view.y*=ratio;
      if(start){
        start.x*=ratio;start.y*=ratio;
        if(locked.crop.detail||locked.crop.scene){
          const aspect=orientedCrop(locked).aspect;
          const photoScale=Math.min(W/aspect,H)/Math.min(oldW/aspect,oldH);
          view.x=start.x*z+pan.x*photoScale;view.y=start.y*z+pan.y*photoScale;
        }
      }
      if(locked?.presentation==='reference'){
        const aspect=orientedCrop(locked).aspect;
        const next=photoViewport(locked,W,H),before=photoViewport(locked,oldW,oldH);
        const photoScale=Math.min(next.width/aspect,next.height)/Math.min(before.width/aspect,before.height);
        locked.photoView.x*=photoScale;locked.photoView.y*=photoScale;
        locked.photoView=constrainPhoto(locked.photoView);
      }else if(locked&&(locked.crop.detail||locked.crop.scene)){
        view=constrainPhoto(view);
      }
    }
    tick();
  }
  v.resize=new ResizeObserver(resize);v.resize.observe(port);
  function free(){
    locked=null;returnPose=null;
    transition=null;velocity=0;dirty=true;photo?.hide();
    if(full){back3D.hidden=true;guides.hidden=!snapMode;}
  }
  function continue3D(){
    // Preserve the displayed camera, including a partially completed glide.
    if(full&&(locked||transition)&&projection){
      angle=projection.yaw;pitch=projection.pitch;
      const box=frameBounds(projectedBounds(model.mesh.v,angle,pitch),W,H);
      view=projectionToView(projection,box);focus=null;inheritedFraming=true;
    }
    free();syncControls();
  }
  function activeView(){return locked?.presentation==='reference'?locked.photoView:view;}
  function fitZoom(){return locked?.presentation==='aligned'&&locked.crop.detail?locked.start.zoom:1;}
  function constrainPhoto(current){
    const viewport=photoViewport(locked,W,H),aspect=orientedCrop(locked).aspect;
    return clampPhotoView(locked.start,current,viewport.width,viewport.height,aspect);
  }
  function rememberPose(){
    const box=frameBounds(projectedBounds(model.mesh.v,angle,pitch),W,H);
    return {angle,pitch,focus,panning,inheritedFraming,
      view:{zoom:view.zoom,x:view.x/box.scale,y:view.y/box.scale}};
  }
  function predict(box){
    return destination(tour,angle,pitch,view,box,inspecting(focus,view.zoom,angle,pitch)?focus[0]:'');
  }
  function showGuides(){
    const next=predict(frame);
    rail.select(next);
    const frames=photoFrames(tour,angle,pitch,view,frame,W,H,next);
    const msg=frames.length?'Tap a frame for a photo':'3D · Turn for more photos';
    if($('photoBadge').textContent!==msg)$('photoBadge').textContent=msg;
    const keep=new Set();
    for(const {target:t,left,top,width,height} of frames){
      let el=guides.querySelector('[data-shot="'+t.key+'"]');
      if(!el){
        el=node('div','shotFrame '+(t.crop.detail?'detailShot':'wholeShot'));
        el.dataset.shot=t.key;
        const label=button('shotLabel',null,'Image');
        label.type='button';
        label.innerHTML=sym('Image');
        const note=t.mirror?' · Mirrored':t.pair?' · '+t.pair:'';
        label.append(node('span','',t.label+note));
        label.setAttribute('aria-label','Show '+t.label+' photo'+note);
        // Pointer activation belongs to the viewport gesture below;
        // native keyboard and assistive activation arrive without detail.
        label.onclick=e=>{
          e.stopPropagation();
          if(e.detail===0){jumpPhoto(t);back3D.focus({preventScroll:true});}
        };
        el.append(label);guides.append(el);
      }
      el.classList.toggle('primaryShot',t.key===next?.key);
      el.style.transform='translate3d('+left+'px,'+top+'px,0)';
      el.style.width=width+'px';el.style.height=height+'px';
      keep.add(el);
    }
    for(const el of [...guides.children])if(!keep.has(el))el.remove();
  }
  function restorePose(){
    const saved=returnPose,from=projection;
    if(!saved){continue3D();tick();return;}
    free();
    if(saved){
      ({angle,pitch,focus,panning,inheritedFraming}=saved);
      const box=frameBounds(projectedBounds(model.mesh.v,angle,pitch),W,H);
      view={zoom:saved.view.zoom,x:saved.view.x*box.scale,y:saved.view.y*box.scale};
      if(!reduced.matches&&from)transition={from,start:performance.now(),q:0};
    }
    syncControls();tick();
  }
  function jumpPhoto(target){
    if(!target)return;
    const saved=locked?returnPose:rememberPose();
    free();returnPose=saved;spin=false;updatePlay();autoFocus();
    inheritedFraming=false;
    // Keep the user's roll when they are already above or below the boot.
    const polar=target.yaw==null&&Math.abs(target.pitch-pitch)>.61;
    const to=targetAtAngle(target,polar?(H>W?-target.pitch:0):angle);
    angle=to.yaw;pitch=to.pitch;focus=to.focus;
    if(focus)centerDetail();
    else view={zoom:1,x:0,y:0};
    panning=false;
    snap(false,to);syncControls();
  }
  function snap(immediate=false,to=null){
    if(!photo||!snapMode||spin)return;
    velocity=0;dirty=true;tick();
    // Releasing the boot only updates guides. A photo needs a tap or deep link.
    if(!to)return;
    rail.select(to);locked=to;guides.hidden=true;back3D.hidden=false;
    if(to.presentation==='reference'){
      to.photoView??={zoom:1,x:0,y:0};to.start??={...to.photoView};
    }else{
      limitPan(view,frameBounds(projectedBounds(model.mesh.v,angle,pitch),W,H),W,H);
      to.start??={...view};
    }
    photo.load(to);
    if(!immediate&&!reduced.matches&&projection)
      transition={from:projection,start:performance.now(),q:0};
  }
  function syncControls(){
    const current=activeView(),zoomed=current.zoom>1;
    $('resetModel').textContent=Number(current.zoom.toFixed(1))+'×';
    $('resetModel').title=locked?'Fit photo':'Fit to screen';
    $('lessModel').disabled=current.zoom<=fitZoom()+.001;
    $('moreModel').disabled=current.zoom>=maxZoom;
    $('panModel').disabled=!zoomed;
    toggle($('panModel'),panning);
    $('panModel').title=$('panModel').ariaLabel=panning?'Return to one-finger rotation':'Pan with one finger';
    port.classList.toggle('panning',panning);
    if(photo){
      toggle(photoButton,snapMode);
      rail.enable(snapMode);
      $('photoBadge').hidden=!snapMode;
      $('checkPhoto').hidden=snapMode;
    }
    if(snapMode&&photo){
      hint.textContent=panning?'Pan mode · Drag to move':locked?'Drag for 3D · Pinch to zoom':
        'Drag to turn · Two fingers to zoom or pan';
      return;
    }
    hint.textContent=full&&mobile.matches?(zoomed?(panning?'Drag to pan · Pinch to zoom':'Drag to turn · Pinch to zoom'):snapMode?'Tap a frame for a photo':'Drag to turn · Pinch to zoom'):zoomed?(panning?'Drag to pan · Tap the move icon to turn':'Drag to turn · Two fingers to pan'):
      snapMode&&photo?'Drag to turn · Tap a frame for a photo':'Drag to turn · Hold to lift · Pinch to zoom';
  }
  function changeZoom(next,anchor={x:0,y:0},from=activeView(),point=anchor){
    if(transition&&locked){transition=null;dirty=true;}
    else if(transition){
      const ratio=next/from.zoom;
      continue3D();from=view;next=view.zoom*ratio;
    }
    if(locked?.presentation==='reference'){
      const requested=magnify(from,next,anchor,point);
      locked.photoView=constrainPhoto(requested);
      if(locked.photoView.zoom===1)panning=false;
      syncControls();dirty=true;tick();
      return {x:locked.photoView.x-requested.x,y:locked.photoView.y-requested.y,zoom:locked.photoView.zoom-next};
    }
    if(spin){spin=false;updatePlay();snap();}
    // A photo's registered crop may be closer than the normal 5× limit.
    // Let zoom-out start at that scale without jumping back to 5×.
    if(from.zoom>maxZoom&&next>maxZoom){
      const zoom=Math.min(from.zoom,next),ratio=zoom/from.zoom;
      view={zoom,x:point.x-(anchor.x-from.x)*ratio,y:point.y-(anchor.y-from.y)*ratio};
    }else view=magnify(from,next,anchor,point);
    const requested={...view};
    if(view.zoom===1)panning=false;
    if(view.zoom===1&&!locked){focus=null;inheritedFraming=false;}
    if(locked?.crop.detail&&view.zoom<=locked.start.zoom+.001){
      // Keep the macro's native crop as its minimum magnification.
      view={...locked.start};
    }
    if(locked&&(locked.crop.detail||locked.crop.scene))view=constrainPhoto(view);
    if(full&&inheritedFraming){
      // Preserve the adopted crop, but keep part of the product reachable
      // when the shopper starts panning that free camera.
      const box=frameBounds(projectedBounds(model.mesh.v,angle,pitch),W,H);
      const dx=(box.w*view.zoom+W)/2-Math.min(48,W*.2);
      const dy=(box.h*view.zoom+H)/2-Math.min(48,H*.2);
      view.x=clamp(view.x,-dx,dx);view.y=clamp(view.y,-dy,dy);
    }
    syncControls();dirty=true;tick();
    return {x:view.x-requested.x,y:view.y-requested.y,zoom:view.zoom-next};
  }
  const setAngle=(a,p=.045)=>{
    free();inheritedFraming=false;focus=null;spin=false;angle=a;pitch=p;changeZoom(1);updatePlay();snap(true);
  };
  spinButton.onclick=()=>{
    if(!spin){free();autoFocus();if(view.zoom>1){changeZoom(1);free();}}
    spin=!spin;velocity=0;updatePlay();if(!spin)snap();tick();
  };
  for(const [id,y,p] of presets)$(id).onclick=()=>{
    const polar=Math.abs(p)===Math.PI/2;
    if(polar||id==='frontBoot'||id==='backBoot')autoFocus();
    const specific=tour.find(t=>t.key===presetKey[id]);
    if(snapMode&&specific){jumpPhoto(specific);return;}
    setAngle(polar&&H>W?-p:y,p);
  };
  if(photo)photoButton.onclick=()=>{
    snapMode=!snapMode;spin=false;updatePlay();if(locked)restorePose();else free();syncControls();
    if(snapMode)snap();else{photo.dispose();extraDetail();}
    tick();
  };
  $('lessModel').onclick=()=>changeZoom(activeView().zoom/1.5);
  $('moreModel').onclick=()=>{autoFocus();changeZoom(activeView().zoom*1.5);};
  $('resetModel').onclick=()=>{
    if(transition&&!locked)continue3D();
    changeZoom(fitZoom());
  };
  $('panModel').onclick=()=>{panning=!panning;syncControls();};
  $('expandModel').onclick=()=>{manualCompact=expanded();focusView(!expanded());};
  if($('soleBoot')&&!full){
    $('topBoot').remove();$('soleBoot').remove();
    $('fitCaption').textContent='Illustrated preview';$('ironBench')?.remove();
  }
  function liftModel(){
    if(!hand||v!==viewer||fingers.size>1||port.classList.contains('held'))return;
    // Keep the decoded photograph and its exact registration. Long presses
    // never feed the shelf spring, including when the finger drifts.
    hand.intent.mode='carry';tap=null;port.classList.add('held');tick();
  }
  function local(x,y){
    const r=port.getBoundingClientRect(),viewport=photoViewport(locked,r.width,r.height);
    return {x:x-r.left-viewport.x,y:y-r.top-viewport.y};
  }
  function pair(){
    const [a,b]=fingers.values();
    return {d:Math.hypot(a.x-b.x,a.y-b.y)||1,point:local((a.x+b.x)/2,(a.y+b.y)/2)};
  }
  port.oncontextmenu=e=>e.preventDefault();
  port.onpointerdown=e=>{
    if(e.target.closest('.return3D')||e.button!==0||fingers.size===2)return;
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});port.setPointerCapture(e.pointerId);
    clearTimeout(held);spin=false;velocity=0;updatePlay();
    const fromPhoto=!!locked;
    if(transition&&!locked)continue3D();
    if(fingers.size===2){
      hand=tap=null;autoFocus();
      pinch={...pair(),view:{...activeView()}};port.classList.remove('held','turning3D');tick();return;
    }
    hand={fromPhoto,pan:panning||e.shiftKey,shot:e.target.closest('[data-shot]')?.dataset.shot,
      prev:e.clientX,t:e.timeStamp,id:e.pointerId,a:angle,p:pitch,
      origin:{...activeView()},span:s,intent:gesture(e.pointerType==='touch',e.clientX,e.clientY,e.timeStamp)};
    if(view.zoom===1||snapMode&&photo)held=setTimeout(liftModel,HOLD_MS);
  };
  port.onpointermove=e=>{
    if(!fingers.has(e.pointerId))return;
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(fingers.size===2){
      const {d,point}=pair();
      const correction=changeZoom(pinch.view.zoom*d/pinch.d,pinch.point,pinch.view,point);
      // At an image edge or zoom limit, reverse immediately instead of
      // requiring the fingers to travel back across an invisible excess.
      if(correction&&(correction.x||correction.y||correction.zoom))pinch={d,point,view:{...activeView()}};
      return;
    }
    if(!hand||e.pointerId!==hand.id)return;
    const dx=e.clientX-hand.intent.x,dy=e.clientY-hand.intent.y;
    const before=hand.intent.mode;
    const mode=viewerGesture(hand.intent,e.clientX,e.clientY,e.timeStamp,{photo:hand.fromPhoto,pan:hand.pan});
    if(mode==='pending')return;
    clearTimeout(held);tap=null;
    if(mode==='carry'){
      liftModel();return;
    }else if(mode==='pan'){
      port.classList.remove('held');
      const correction=changeZoom(activeView().zoom,{x:0,y:0},hand.origin,{x:dx,y:dy});
      // Only absorb the clipped movement; keep the original pointer
      // anchor and all motion along an unconstrained axis unchanged.
      if(correction){hand.origin.x+=correction.x;hand.origin.y+=correction.y;}
    }else{
      if(before!=='turn'){
        port.classList.remove('held');port.classList.add('turning3D');
        continue3D();autoFocus();
        panning=false;hand.fromPhoto=false;hand.shot=null;
        hand.a=angle;hand.p=pitch;hand.origin={...view};hand.span=s;
        syncControls();
      }
      const span=hand.span*Math.sqrt(view.zoom);
      const pose=viewAngle(hand.a,hand.p,dx,dy,span,full);
      angle=pose.yaw;pitch=pose.pitch;
      velocity=clamp((e.clientX-hand.prev)*4.35/span*1000/Math.max(12,e.timeStamp-hand.t),-6,6);
      hand.t=e.timeStamp;hand.prev=e.clientX;dirty=true;
    }
    tick();
  };
  function doubleTap(e){
    if(tap&&e.timeStamp-tap.t<330&&Math.hypot(tap.x-e.clientX,tap.y-e.clientY)<26){
      const anchor=local(e.clientX,e.clientY);
      const fit=fitZoom();
      tap=null;autoFocus();changeZoom(activeView().zoom>fit+.001?fit:fit*2.5,anchor);
    }else tap={x:e.clientX,y:e.clientY,t:e.timeStamp};
  }
  port.onpointerup=port.onpointercancel=port.onlostpointercapture=e=>{
    if(!fingers.delete(e.pointerId))return;
    clearTimeout(held);tick();
    if(fingers.size)return;
    const mode=hand?.intent.mode;
    port.classList.remove('held','turning3D');
    if(reduced.matches||!hand||e.timeStamp-hand.t>75||e.type!=='pointerup')velocity=0;
    if(mode==='pending'&&e.type==='pointerup'){
      const shot=hand.shot&&tour.find(t=>t.key===hand.shot);
      if(shot){hand=tap=pinch=null;jumpPhoto(shot);return;}
      doubleTap(e);
    }
    hand=pinch=null;
    if((mode==='turn'||mode==='carry'||!port.classList.contains('photographic'))&&!transition&&!locked)snap();
  };
  port.onwheel=e=>{e.preventDefault();changeZoom(activeView().zoom*Math.exp(-e.deltaY*.002),local(e.clientX,e.clientY));};
  port.onkeydown=e=>{
    if(e.target!==port){
      if(e.key.startsWith('Arrow'))e.stopPropagation();
      return;
    }
    if(e.key===' '){e.preventDefault();spinButton.click();}
    else if(e.key.startsWith('Arrow')){
      e.preventDefault();e.stopPropagation();
      const dx=Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft');
      const dy=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp');
      if(panning||e.shiftKey)changeZoom(activeView().zoom,{x:0,y:0},activeView(),{x:-dx*42,y:-dy*42});
      else{
        continue3D();focus=null;spin=false;
        angle+=.2*dx;pitch=clamp(pitch+.2*dy,full?-Math.PI/2:-.5,full?Math.PI/2:.65);
        updatePlay();dirty=true;snap();syncControls();tick();
      }
    }else if(e.key==='0')$('resetModel').click();
    else if(e.key==='+'||e.key==='=')$('moreModel').click();
    else if(e.key==='-')$('lessModel').click();
  };
  v.cleanup=()=>{
    clearTimeout(held);cancelAnimationFrame(idleFrame);rail?.dispose();photo?.dispose();guides?.remove();back3D?.remove();hardware?.dispose();high=null;
  };
  v.capture=()=>{
    // A detail name does not identify the same studio shot in another
    // leather. Resume color changes in 3D at the explored camera instead.
    let pose={angle,pitch,view:{...view},focus:focus?.[0],panning,inheritedFraming};
    if(locked&&returnPose){
      const saved=returnPose,box=frameBounds(projectedBounds(model.mesh.v,saved.angle,saved.pitch),W,H);
      pose={...saved,focus:saved.focus?.[0],panning:false,
        view:{zoom:saved.view.zoom,x:saved.view.x*box.scale,y:saved.view.y*box.scale}};
    }else if(locked&&projection){
      const box=frameBounds(projectedBounds(model.mesh.v,projection.yaw,projection.pitch),W,H);
      pose={angle:projection.yaw,pitch:projection.pitch,view:projectionToView(projection,box),
        focus:undefined,panning:false,inheritedFraming:true};
    }
    return {...pose,expanded:expanded()};
  };
  for(const el of document.querySelectorAll('#angleButtons button,#inspectTools button'))el.disabled=false;
  if(photoButton&&!full){photoButton.remove();$('photoBadge').remove();$('checkPhoto').remove();}
  if((resume?.expanded??(options.get('expand')==='1'))&&full)focusView(true);
  if(firstView==='sole'||firstView==='top'){pitch=(firstView==='sole'?-1:1)*Math.PI/2;angle=H>W?-pitch:0;}
  function centerDetail(){
    const box=frameBounds(projectedBounds(model.mesh.v,angle,pitch),W,H);
    const zoom=clamp(Math.min(W*focus[6],H*(focus[7]??Infinity))/box.scale,1,maxZoom);
    const center=aim(focus,box.scale);
    view={zoom,x:(center.x-box.x)*zoom,y:(center.y-box.y)*zoom};
    panning=false;
  }
  if(resume&&full){
    ({angle,pitch,view}=resume);
    focus=poses.find(p=>p[0]===resume.focus);
    panning=resume.panning??false;
    inheritedFraming=resume.inheritedFraming??false;
    returnPose=resume.returnPose??null;
  }else if(focus)centerDetail();
  const inspect=$('inspectPart');
  if(inspect&&full){
    inspect.disabled=false;
    inspect.onchange=()=>{
      const target=poses.find(p=>p[0]===inspect.value);
      inspect.value='';
      if(!target)return;
      const shot=tour.find(t=>t.key===target[0]);
      if(snapMode&&shot){jumpPhoto(shot);return;}
      free();spin=false;updatePlay();
      inheritedFraming=false;
      focus=target;angle=focus[1];pitch=focus[2];
      focusView(true);centerDetail();syncControls();dirty=true;
      snap(true,targetAtAngle(tour.find(t=>t.key===focus[0]),angle));tick();
    };
  }else inspect?.remove();
  const startTarget=resume?tour.find(t=>t.key===resume.photo):initialTarget;
  const photoStart=resume?.photoStart;
  resume=null;
  let chosen;
  if(startTarget&&snapMode){
    chosen=targetAtAngle(startTarget,startTarget.crop.polar&&!photoStart?(H>W?-startTarget.pitch:0):angle);
    angle=chosen.yaw;pitch=chosen.pitch;focus=chosen.focus;
    if(focus&&!photoStart)centerDetail();
    if(photoStart)chosen.start={...photoStart};
  }
  if(full&&snapMode)rail.enable(true);
  snap(true,chosen);syncControls();
  draw(performance.now());$('modelPoster').hidden=true;updatePlay();
  if(full){
    v.abort=new AbortController();
    if($('ironBench')){
      import('./iron-timing.js?v=24').then(({timingPanel})=>{
        if(v!==viewer)return;
        timingPanel($('ironBench'),v.abort.signal,rebuilt=>{
          model.mesh=rebuilt.mesh;model.rear=rebuilt.rear;model.frontUV=rebuilt.frontUV;
          model.finish=rebuilt.finish;model.light=null;requestedSeam=false;
          model.screen=null;dirty=true;tick();
        });
      }).catch(()=>{if(v===viewer)$('ironBench').hidden=true;});
    }
    finishIron(model,()=>{dirty=true;tick();},v.abort.signal,
      heelFirst||model.hasQuarter&&(firstView===upperViews.back[0]||firstView==='back-quarter'),null,underfoot).then(()=>{
      if(v!==viewer)return;
      baseReady=true;if(settled)extraDetail();
      $('fitCaption').textContent=model.textures.every(Boolean)?'Photo-textured 3D estimate':'3D estimate · Partial finish';
    });
  }
}
document.addEventListener('visibilitychange',()=>viewer?.redraw());
function refreshDetails(){
  if(!focusBoot||focusBoot.unranked||!$('details').open)return;
  const selected=savedList(focusBoot.id);
  const box=$('detailLists');box.replaceChildren();
  for(const l of collection.lists){
    const chosen=selected===l;
    const b=button('pickBtn '+tone(l.id),l.title,chosen?'Check':listIcon(l.id));toggle(b,chosen);
    b.onclick=()=>{assign(focusBoot.id,chosen?'':l.id,false);refreshDetails();};
    b.title=chosen?'Remove from '+l.title:'Move to '+l.title;box.append(b);
  }
  const add=button('pickBtn',null,'Plus');
  add.title=add.ariaLabel='Create list with this boot';add.onclick=()=>editList(null,focusBoot.id);
  box.append(add);
}
function hop(dir){
  if(detailOrder.length<2)return;
  detail(detailOrder[(detailOrder.indexOf(focusBoot)+detailOrder.length+dir)%detailOrder.length]);
}
function detail(r){
  const changing=$('details').open&&fits[focusBoot?.id]?.frame&&fits[r.id]?.frame;
  resume=changing?(viewer?.capture()??resume):null;
  if(changing){
    const url=new URL(location.href);
    url.searchParams.set('boot',r.id);
    const pose=resume?.photo??resume?.focus;
    if(pose)url.searchParams.set('view',pose);else url.searchParams.delete('view');
    for(const [key,value] of [['snap',snapMode],['expand',resume?.expanded]]){
      if(value)url.searchParams.set(key,'1');else url.searchParams.delete(key);
    }
    window.history.replaceState(window.history.state,'',url);
  }
  if(!$('details').open){
    detailOrder=($('compareSheet').open?compareOrder:shown()).flatMap(item=>item.id==='black'?[item,...extraBoots]:[item]);
    if(!detailOrder.includes(r))detailOrder=[r,...detailOrder];
  }
  focusBoot=r;stopViewer();
  const d=$('details'),panel=$('detailContents'),fit=fits[r.id];
  panel.innerHTML=`
   <div class="stickyClose"><button class="close floating" aria-label="Close">${sym('X')}</button></div>
   <div class="visual${fit?' iron':''}">
    ${fit?.frame?'<div id="finishBar" role="group" aria-label="Blacksmith leather"></div>':''}
    <div id="modelPort" tabindex="0" role="group" aria-label="3D boot. Drag or use the arrow keys to rotate.${fit?' Hold a photo to compare with 3D.':''}">
      <div id="modelShadow"></div><div id="modelPoster"></div><canvas id="modelCanvas"></canvas>
    </div>
    ${fit?'<div id="snapRail" role="group" aria-label="Choose a product photo" hidden></div>':''}
    <div id="inspectTools">
      ${fit?'<button disabled id="photoSnap" aria-pressed="false">'+sym('Image')+'Photo frames</button>':''}
      <button disabled id="panModel" aria-label="Pan when zoomed" aria-pressed="false">${sym('Move')}</button>
      <div class="zoomControls">
        <button disabled id="lessModel" aria-label="Zoom out">${sym('Minus')}</button>
        <button disabled id="resetModel" title="Fit to screen">1×</button>
        <button disabled id="moreModel" aria-label="Zoom in">${sym('Plus')}</button>
      </div>
      <button disabled id="expandModel" title="Expand viewer" aria-label="Expand viewer">${sym('Maximize')}</button>
    </div>
    <div id="angleButtons"><button disabled id="sideBoot">Side</button><button disabled id="frontBoot">Front</button><button disabled id="backBoot">Heel</button>${fit?'<button disabled id="topBoot">Top</button><button disabled id="soleBoot">Sole</button>':''}<button disabled id="spinBoot">${sym('Orbit')}Spin</button></div>
    <div class="viewerLine">
      ${fit?.details?`<select id="inspectPart" aria-label="Inspect a detail" disabled><option value="" disabled selected>Inspect detail</option>${fit.details.map(([key,text])=>'<option value="'+key+'">'+text+'</option>').join('')}</select>`:''}
      <p id="gestureHint">Drag to turn · Hold to lift · Pinch to zoom</p>
      ${fit?'<select id="motionMode" aria-label="Motion quality" title="Motion quality. Auto adapts while you turn. All settings sharpen at rest." disabled><option value="auto">Quality · Auto</option><option value="high">Quality · High</option><option value="smooth">Quality · Smooth</option></select>':''}
    </div>
    ${fit?'<button id="checkPhoto" title="Check against Red Wing’s original photography">3D estimate · Photos</button><span id="photoBadge" role="status" hidden>3D</span>':''}
    <div class="switchBoot"><button class="prevModel" aria-label="Previous boot">${sym('ChevronLeft')}</button>
    <span>${detailOrder.indexOf(r)+1} of ${detailOrder.length}</span><button class="nextModel" aria-label="Next boot">${sym('ChevronRight')}</button></div>
   </div>
   <div class="facts">
    <div class="maker"></div><h2 id="detailTitle"></h2><p class="variant"></p>
    ${fit?`<div class="ironInfo"><p id="fitCaption">${fit.sku} · Fitted 3D estimate</p><button id="seePhotos">${sym('Image')}Photos</button></div>`:'<p class="disclaimer">Illustrative 3D model · Tread detail unavailable</p>'}
    ${r.id==='iron'&&new URLSearchParams(location.search).has('bench')?`
      <section id="ironBench" aria-label="Device benchmark">
       <button type="button" class="primary" disabled>Time a rebuild</button>
       <output aria-live="polite">Measure 8 photos and rebuild with the fitted heel on this device.</output>
      </section>`:''}
    ${r.unranked?'<p class="range">No resale sample for this leather.</p>':`<div class="stats"><div><span>Value kept</span><strong>${percent(r.kept)}</strong></div><div><span>Median sale</span><strong>${money(r.sold)}</strong></div><div><span>New price</span><strong>${money(r.retail)}</strong></div></div>
    <div class="retentionLine"><span style="width:${r.kept*100}%"></span></div>
    <p class="range">${r.sales.length} gently used sales · ${money(r.min)} to ${money(r.max)}</p>
    <div id="detailLists" aria-label="Save to a list"></div>`}
    <a class="layBoot" href="boards.html#item/${r.id}">${sym('LayoutGrid')}Start a board</a>
    <a class="layBoot" href="carry.html?add=${r.id}">${sym('Backpack')}Add to EDC flat lay</a>
    <div class="specGroup"></div>
    ${r.unranked?'':`<details id="soldRecords"><summary>View ${r.sales.length} sold listings on Grailed</summary><p></p><div id="sales"></div></details>`}
    <div class="source"></div>
    ${r.id==='iron'?'<a class="compareFits" href="soles.html#8111">Compare the outsoles '+sym('ChevronRight')+'</a><a class="compareFits" href="detail.html">Inspect the laces and stitching '+sym('ChevronRight')+'</a><a class="compareFits" href="toe.html">See the toe before and after '+sym('ChevronRight')+'</a><a class="compareFits" href="reconstruction.html">Compare four reconstructions '+sym('ChevronRight')+'</a>':''}
    ${r.id==='black'?`<a class="compareFits" href="?boot=black&amp;view=quarter&amp;expand=1&amp;snap=1#aisle">Compare the front quarter with the photo ${sym('ChevronRight')}</a>
      <a class="compareFits" href="soles.html#3345">Compare the outsoles ${sym('ChevronRight')}</a>
      <p class="disclaimer">The leather texture and lace tension are estimates. The front and rear photos marked Tied show a pair from Red Wing Berlin. The overhead photo comes from Caine Clothiers.</p>`:''}
    <p class="disclaimer">${r.unranked?'This estimate uses a shared Blacksmith shape fitted to this leather’s photos. Compare the stitching, finish and laces with the originals.':'Median sale ÷ listed new price. Sample checked Dec 11, 2026. Prices vary by size, wear and year.'}</p>
   </div>
   `;
  panel.querySelector('.maker').textContent=r.brand;
  $('detailTitle').textContent=r.name;
  panel.querySelector('.variant').textContent=r.variant;
  if(!r.unranked)$('modelPoster').append(thumbnail(r));
  if($('finishBar'))for(const item of [catalog.get('black'),...extraBoots]){
    const b=button('leather',item.id==='black'?'Black':item.variant.split(' · ')[1].split(' ')[0]);
    b.dataset.leather=item.id;
    b.title=b.ariaLabel=item.variant;
    toggle(b,item===r);
    b.onclick=()=>{if(item!==r)detail(item);};
    $('finishBar').append(b);
  }
  if($('seePhotos'))$('seePhotos').onclick=()=>{
    if($('spinBoot').getAttribute('aria-pressed')==='true')$('spinBoot').click();
    openPhotos(sym,r.link,null,r.id);
  };
  const specs=panel.querySelector('.specGroup');
  for(const [k,value] of [['Upper',r.material],['Toe',r.toe],['Sole',r.sole],['Fastening',r.closure]]){const line=node('div');line.append(node('span','',k),node('b','',value));specs.append(line);}
  if($('soldRecords'))$('soldRecords').querySelector('p').textContent=r.note;
  for(const [price,size,slug] of [...r.sales].sort((a,b)=>b[0]-a[0])){
    const a=link(money(price),'https://www.grailed.com/listings/'+slug);
    a.prepend(node('span','',"Men’s US "+size));$('sales').append(a);
  }
  panel.querySelector('.source').append(link('See the new pair at '+new URL(r.link).hostname.replace(/^www\./,''),r.link));
  if(r.unranked){
    const copper=r.id==='copper';
    panel.querySelector('.source').append(link(copper?'Tied pair at Reserve Supply Company':'Additional pair at stuf|f',copper?
      'https://reservesupplycompany.com/products/blacksmith-style-3343-copper-rough-tough':
      'https://stuf-f.com/products/red-wing-shoes-blacksmith-3340-briar-oil-slick'));
  }
  panel.querySelector('.nextModel').onclick=()=>hop(1);panel.querySelector('.prevModel').onclick=()=>hop(-1);
  panel.querySelector('.switchBoot').hidden=detailOrder.length<2;
  if(!d.open)d.showModal();d.scrollTop=0;refreshDetails();
  const m=requestModel(r.tile,true);if(m)startViewer(r,m);
}
$('details').onclose=()=>{
  const current=new URL(location.href);
  if(catalog.has(current.searchParams.get('boot'))){
    for(const key of ['boot','view','bench','snap','expand'])current.searchParams.delete(key);
    window.history.replaceState(window.history.state,'',current);
  }
  stopViewer();focusBoot=null;$('detailContents').replaceChildren();
  if($('compareSheet').open)renderComparison();
};
let compareOrder=[],compField='kept',compDir=-1,scope='all';
function renderComparison(){
  const saved=Object.keys(collection.saved),tab=$('compareTabs'),table=$('comparison');
  const choices=[['all','All boots',records],['shown','On shelf',shown()],['saved','My picks',records.filter(r=>saved.includes(r.id))],
    ...collection.lists.map(l=>[l.id,l.title,records.filter(r=>collection.saved[r.id]===l.id)])];
  tab.replaceChildren();
  let chosen=choices.find(([k,t,arr])=>k===scope&&arr.length);
  if(!chosen){scope='all';chosen=choices[0];}
  for(const [k,t,arr] of choices){
    if(!arr.length||k==='shown'&&arr.length===records.length)continue;
    const b=button('compTab',t+' ('+arr.length+')');toggle(b,scope===k);
    b.onclick=()=>{scope=k;renderComparison();};tab.append(b);
  }
  const rows=compareOrder=chosen[2].slice().sort((a,b)=>{
    const x=a[compField],y=b[compField];
    const order=typeof x==='number'?x-y:x.localeCompare(y);
    return order*compDir||b.sales.length-a.sales.length;
  });
  table.replaceChildren();
  const head=table.createTHead().insertRow();
  const cols=[['brand','Brand / model'],['kept','Value kept'],['retail','New price'],['sold','Resale'],['gap','Gap'],['n','Sales'],['toe','Toe'],['sole','Sole'],['color','Color'],['material','Upper'],['closure','Fastening']];
  for(const [field,title] of cols){
    const cell=node('th');head.append(cell);
    const b=button('',title);
    if(field===compField){
      cell.setAttribute('aria-sort',compDir===1?'ascending':'descending');b.insertAdjacentHTML('beforeend',sym('ChevronDown'));
      b.classList.toggle('asc',compDir===1);
    }
    b.onclick=()=>{compDir=compField===field?-compDir:metrics[field]?.dir||(field==='n'?-1:1);compField=field;renderComparison();};
    cell.append(b);
  }
  const body=table.createTBody();
  for(const r of rows){
    const row=body.insertRow(),cell=row.insertCell(),b=button('compareBoot',r.name);
    b.querySelector('span').prepend(node('small','',r.brand));
    b.prepend(thumbnail(r));b.onclick=()=>detail(r);cell.append(b);
    for(const label of [percent(r.kept),money(r.retail),money(r.sold),money(r.gap),r.sales.length,r.toe,r.sole,r.color,r.material,r.closure])row.insertCell().textContent=label;
  }
}
$('compare').onclick=()=>{
  const n=activeSaved().length;
  scope=n>=2?'saved':shown().length<records.length?'shown':'all';
  compField=state.metric;compDir=state.direction;renderComparison();$('compareSheet').showModal();
};
let resizeFrame;
new ResizeObserver(()=>{
  cancelAnimationFrame(resizeFrame);
  resizeFrame=requestAnimationFrame(()=>{
    if(!ready)return;
    if(!walking)layout(false);
  });
}).observe(rack);
async function setup(){
  profiles=await decodeSheet('profile');
  for(const r of records)sprites.push(preview(profiles[r.tile]));
  initWalk();
  ready=true;$('bootLoad').hidden=true;repaint();
  const boot=new URLSearchParams(location.search).get('boot');
  if(catalog.has(boot)&&!catalog.get(boot).temporary)detail(catalog.get(boot));
}
setup().catch(()=>{$('bootLoad').textContent='The boots did not load. Refresh the shelf to try again.';});
