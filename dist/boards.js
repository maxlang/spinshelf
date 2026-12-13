import {upkeep} from './upkeep.js';
import {paths} from './icons.js';
import {seeds as original} from './board-seeds.js';
import {community,originSources} from './field-boards.js';
import {controller,tidy,move as reposition} from './board-controls.js';
import {canSpin,mountVanity,poseRatio} from './vanity.js';
import {source} from './objects.js';
import {valueDialog,valueTag} from './value.js';
import {boardChallenge} from './keeper-model.js';
import {openGame} from './keeper.js';
const seeds=original.concat(community);
import {types,product,products,object,swatch,shades,itemsOf,hasType,keywords,matches,totals,caption,titleOf,validBoard,pack,unpack,shuffled,rounds,ranked,blank,place,angle,surfaces,clamp,money,percent,MAX,TRAY,trade,setAside} from './board-model.js';
import {prepare,hit,paint,thumbnail,fetchArt,findGap} from './board-art.js';

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const app=$('#app'),dialog=$('#sheet'),search=$('#search input'),header=$('#top');
const custom={
 hand:'<path d="M7 12V5a1.6 1.6 0 1 1 3.2 0v6-8a1.6 1.6 0 0 1 3.2 0v8-6a1.6 1.6 0 0 1 3.2 0v6-3a1.6 1.6 0 0 1 3.2 0v7.5a6.5 6.5 0 0 1-6.5 6.5H12c-1.8 0-3.3-.7-4.6-2.1l-5-6.3c-1.2-1.6 1-3.5 2.5-2.3L7 13z"/>',
 size:'<path d="M9 4H4v5M4 4l16 16m-5 0h5v-5"/>',
 fit:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
 redo:'<path d="M15 4l6 6-6 6m6-6H9a6 6 0 0 0-6 6v3"/>',
 game:'<path d="M7 4h10v7a5 5 0 0 1-10 0zM7 6H3v2a5 5 0 0 0 5 5m9-7h4v2a5 5 0 0 1-5 5M12 16v4m-4 1h8"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
 bookmark:'<path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z"/>',
 dots:'<g fill="currentColor"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></g>',
 share:'<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M7 11H4v10h16V11h-3"/>',
 pen:'<path d="m3 21 1-5L17 3q1-1 2 0l2 2q1 1 0 2L8 20ZM15 5l4 4"/>',
 stack:'<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5m-20 4 10 5 10-5"/>',
 swatch:'<path d="m4 14 9-9c2-2 5-1 4 1l-8 9 9-6c3-2 4 1 2 3L8 21M3 9l5-5"/>',
 value:'<path d="M3 21h18M5 16v-4m7 4V7m7 9V3"/>',
 grid:'<rect x="3" y="3" width="7" height="10" rx="2"/><rect x="14" y="3" width="7" height="6" rx="2"/><rect x="3" y="17" width="7" height="4" rx="2"/><rect x="14" y="13" width="7" height="8" rx="2"/>'
};
const ic=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+(custom[k]||paths[k]||'')+'</svg>';
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn=(key,icon,label,cl='')=>'<button class="'+cl+'" data-cmd="'+key+'" title="'+esc(label)+'" aria-label="'+esc(label)+'">'+ic(icon)+'</button>';
const external=(url,name)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(name)+'</a>';
const img=p=>'<img draggable="false" alt="" src="'+p.src+'">';
const id=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const storage='spinshelf.boards.v1';
const draftKey='spinshelf.draft.v1';
let saved=[],draft=null,edit=null,mode='explore',type=0,view='boards',order=[...community.slice(0,4),original.find(b=>b.limit),...community.slice(4,6),original[1],...community.slice(6),...original.filter((b,i)=>!b.limit&&i!==1)],timer,game,sort='kept',minimum=1,scrollPos=0;
function read(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
function write(key,data){try{localStorage.setItem(key,JSON.stringify(data));return true}catch{return false}}
function reload(){
  const list=read(storage);
  saved=(Array.isArray(list)?list:[]).filter(x=>/^[\w-]{1,48}$/.test(x?.id)&&validBoard(x?.b)).map(x=>({id:x.id,b:validBoard(x.b)}));
  draft=validBoard(read(draftKey));
}
reload();
function toast(text,action,run){
  clearTimeout(timer);
  const bar=$('#notice');bar.textContent=text;bar.hidden=false;
  if(action){const a=document.createElement('button');a.textContent=action;a.onclick=()=>{bar.hidden=true;run()};bar.append(a)}
  timer=setTimeout(()=>bar.hidden=true,action?6000:2900);
}
function saveLocal(b,key=id()){
  reload();
  const copy=validBoard(b);
  if(!copy||!write(storage,[{id:key,b:copy},...saved.filter(d=>d.id!==key)])){
    toast('Couldn’t save on this device. Copy a share link instead.');return false;
  }
  reload();return key;
}
function dropLocal(key){
  reload();
  if(!write(storage,saved.filter(s=>s.id!==key)))return false;
  reload();return true;
}
let spinner;
function disposeSpin(){spinner?.destroy();spinner=null}
dialog.oncancel=disposeSpin;
function show(title,body,cl=''){
  disposeSpin();
  dialog.className=cl;
  dialog.innerHTML='<div class="modalhead"><h2>'+esc(title)+'</h2>'+btn('close','X','Close')+'</div>'+body;
  dialog.setAttribute('aria-label',title);
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
function close(){disposeSpin();dialog.close()}
function menu(){
  show('More from Spinshelf','<div class="destinations">'+[
    ['#play','game','Play Keepers'],['#game','value','Guess the resale value'],['#challenge','Sparkles','The $100 makeup bag'],['#ranks','value','Resale rankings'],['./#boots','ShoppingBag','Boot shelf'],['carry.html','Backpack','Everyday carry'],['play.html','Play','Play shop'],['./?gear=1#aisle','Box','3D aisle'],['studio.html','Scan','Photo studio'],['fit.html?boot=black&focus=front','Layers','Blacksmith fit lab'],['patches.html','grid','Patch audit']
  ].map(([href,i,t])=>'<a href="'+href+'">'+ic(i)+t+'</a>').join('')+'</div><p class="note">Boards are saved in this browser. Shared links carry a separate, editable snapshot. Products are illustrations. Shades and US prices are approximate.</p>');
}

function tab(key,label){
  return '<button data-cmd="type/'+key+'" aria-pressed="'+(type===key)+'">'+esc(label)+'</button>';
}
function openFeed(){
  const mine=mode==='mine';
  app.innerHTML=(mine?'<div class="myhead"><h1>My boards</h1><p>Saved on this device</p></div>':'')+
    '<div class="tools"><div class="filters">'+[0,4,1,2,5,3].map(i=>tab(i,i===2?'EDC':i?types[i]:mine?'All':'For you')).join('')+'</div>'+
    (mine?'':'<div class="right">'+btn('shuffle','Shuffle','Shuffle boards')+'<div class="switch"><button data-cmd="boards">'+ic('grid')+'Boards</button><button data-cmd="products">'+ic('Box')+'Products</button></div></div>')+'</div>'+
    '<div id="feed"></div>';
  drawFeed();
}
const savedCopy=b=>saved.find(x=>pack(x.b)===pack(b));
function renderCard({b,key,isDraft},i){
  const isMine=mode==='mine',copy=!isMine&&savedCopy(b),href=isDraft?'#draft':isMine?'#local/'+key:b.limit?'#challenge':'#seed/'+key;
  const tile=document.createElement('article');tile.className='tile';
  tile.innerHTML='<a class="cover" href="'+href+'"><canvas class="photo" aria-hidden="true"></canvas>'+
    (b.limit?'<span class="ribbon">'+ic('Sparkles')+'Challenge</span>':'')+
    '<div class="meta"><h2>'+esc(b.title)+'</h2><p>'+(isDraft?'Draft · ':'')+esc(b.origin?totals(b).n+" items · "+source[b.origin][0]:caption(b))+'</p></div></a>'+
    (isMine?btn(isDraft?'discard':'localMenu/'+key,'dots','Options for '+b.title,'overflow'):
    btn('pin/'+key,copy?'Check':'bookmark',copy?'Open saved copy of '+b.title:'Save '+b.title,'pin'+(copy?' marked':'')));
  const c=tile.querySelector('canvas');c.style.aspectRatio='1000/'+b.h;c.style.background=surfaces[b.tone][1];
  const draw=()=>thumbnail(c,b).catch(()=>toast('An illustration could not load. Refresh to try again.'));
  if(i<8)requestAnimationFrame(draw);else{c.run=draw;lazy.observe(c)}
  return tile;
}
const lazy=new IntersectionObserver(list=>{
  for(const e of list)if(e.isIntersecting){lazy.unobserve(e.target);e.target.run()}
},{rootMargin:'500px'});
const columns=()=>innerWidth<650?2:innerWidth<970?3:innerWidth<1480?4:5;
function layoutFeed(){
  const grid=$('#layout');
  if(!grid)return;
  const num=columns(),gap=parseFloat(getComputedStyle(grid).gap),width=(grid.clientWidth-gap*(num-1))/num;
  const heights=Array(num).fill(0);
  for(const card of grid.children)card.style.width=width+'px';
  const sizes=[...grid.children].map(c=>c.getBoundingClientRect().height);
  [...grid.children].forEach((card,i)=>{
    const k=heights.indexOf(Math.min(...heights));
    card.style.transform='translate('+k*(width+gap)+'px,'+heights[k]+'px)';
    heights[k]+=sizes[i]+gap;
  });
  grid.style.height=Math.max(...heights)+'px';
}
function drawFeed(){
  const mine=mode==='mine',list=$('#feed'),query=search.value;
  if(!list)return;
  lazy.disconnect();
  $$('.filters button').forEach((n,i)=>n.setAttribute('aria-pressed',String(n.dataset.cmd==="type/"+type)));
  $$('.switch button').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.cmd===view)));
  if(!mine)$('[data-cmd="shuffle"]').hidden=view!=='boards';
  const data=mine?[...(draft?[{b:draft,isDraft:true}]:[]),...saved.map(s=>({b:s.b,key:s.id}))]:order.map(b=>({b,key:seeds.indexOf(b)}));
  const cards=data.filter(({b})=>hasType(b,types[type])&&matches(b.title+' '+(source[b.origin]?.[0]||'')+' '+itemsOf(b).map(keywords).join(' '),query));
  if(!mine&&view==='products'){
    const objects=products.filter(p=>(!type||p.type===types[type])&&matches(keywords(p),query));
    if(objects.length){
      list.innerHTML=(type===3?'<div class="ranklink"><a href="#ranks">'+ic('value')+'Compare resale value</a><a href="#game">'+ic('game')+'Play a round</a></div>':'')+
        '<div class="productgrid">'+objects.map(productCard).join('')+'</div>';return;
    }
  }else if(cards.length){
    list.innerHTML=(type===3&&!mine?'<div class="ranklink"><a href="#ranks">'+ic('value')+'Compare resale value</a><a href="#game">'+ic('game')+'Play a round</a></div>':'')+'<div id="layout"></div>';const grid=$('#layout');
    cards.forEach((entry,i)=>grid.append(renderCard(entry,i)));layoutFeed();return;
  }
  const empty=mine&&!data.length;
  list.innerHTML='<div class="empty">'+ic(empty?'bookmark':'search')+'<h2>'+(empty?'What would you keep?':'No matches here')+'</h2><p>'+(empty?'Save a board from Explore or start with a blank canvas.':'Try another search or clear your filters.')+'</p>'+
    (empty?'<a class="pill dark" href="#explore">Explore boards</a>':'<button class="pill dark" data-cmd="clear">Clear filters</button>')+'</div>';
}
function productCard(p){
  return '<article class="product"><button class="face" data-cmd="detail/'+p.key+'"><span>'+img(p)+(canSpin(p)?'<span class="tag3d">'+ic('Box')+'3D</span>':'')+'</span><b>'+esc(p.name)+'</b><small>'+esc(p.brand+' · '+p.finish)+'</small><strong>'+
    (p.price?money(p.price)+(p.kept?' · '+percent(p.kept)+' kept':''):p.unranked?'No resale sample':p.rx?'Prescription':p.ref?upkeep[p.key]?.[0]||p.owner||'Unpriced':'Concept')+'</strong></button>'+btn('choose/'+p.key,'Plus','Add '+p.name+' to a board','pin')+'</article>';
}
function swatches(p,action){
  if(!p.hues)return '';
  return '<div class="hues">'+p.series.map(k=>{
    const q=product.get(k);
    const bg=q.hues.length===1?q.hues[0]:'linear-gradient(90deg,'+q.hues.map((h,i)=>h+' '+i*25+'% '+(i+1)*25+'%').join(',')+')';
    return '<button data-cmd="'+action+'/'+k+'" aria-label="'+esc(q.finish)+'" title="'+esc(q.finish)+'" aria-pressed="'+(k===p.key)+'"><span style="background:'+bg+'"></span></button>';
  }).join('')+'<strong>'+esc(p.finish)+'</strong></div>';
}
const bootPath=p=>['black','briar'].includes(p.id)?'fit.html?mode=parts&view=quarter&boot='+p.id:'./?boot='+p.id+'&expand=1#boots';
function info(key){
  const p=object(key);if(!p)return;
  const isBoot=!!p.kept;
  show(p.name,'<div class="detailpic">'+img(p)+'</div><div class="price"><b>'+esc(p.brand)+'</b><b>'+(p.price?money(p.price):p.unranked?'No resale sample':p.rx?'Prescription':p.ref?upkeep[p.key]?.[0]||p.owner||'Unpriced':'Concept')+'</b></div>'+
    (p.series?swatches(p,'detail'):'<p>'+esc(p.finish)+'</p>')+
    (isBoot?'<div class="facts"><div><b>'+percent(p.kept)+'</b>Kept</div><div><b>'+money(p.sold)+'</b>Median sold</div><div><b>'+money(p.gap)+'</b>Price gap</div></div>'+
      '<details><summary>'+p.n+' sold listings on Grailed</summary><div class="sales">'+p.sales.map(([price,size,slug])=>external('https://www.grailed.com/listings/'+slug,money(price)+' · US '+size)).join('')+'</div><p class="note">'+esc(p.note)+'</p></details>'+
      '<p class="note">Median sale divided by US retail. Small sample checked Dec 11, 2026. Age, wear and size vary. Fees excluded.</p>':
      '<p class="note">'+(p.hues?'Illustrative shades and packaging. US list price snapshot from December 2026. No resale data.':p.ref?(p.rx?'Listed in the original collection only.':p.quantity?p.quantity+' '+p.unit+' · '+valueTag(p)+' · US dollar price snapshot. Sizes and formulas can vary by market.':esc(p.owner||'Community selection')+' · Illustrative model. No price recorded.')+' '+external(source[p.ref][2],source[p.ref][0]):esc(p.description)+' No price or resale data.')+'</p>')+
    '<div class="actions">'+spinAction(p)+worthAction(p)+'</div><div class="actions">'+(edit&&(!edit.b.limit||p.series)?'<button data-cmd="insert/'+key+'" class="pill gray">Add here</button>':'')+(isBoot||p.unranked?'<a class="pill gray" href="'+bootPath(p)+'">Inspect in 3D</a>':'')+
    '<button class="pill dark" data-cmd="choose/'+key+'">'+ic('Plus')+'Add to board</button></div>'+
    (p.link?'<p class="source">'+external(p.link,'View original product')+'</p>':''));
}
function choose(k){
  const p=object(k);
  show('Add '+p.name,'<div class="destinations"><button data-cmd="start/'+k+'">'+ic('Plus')+'New board</button>'+
    saved.filter(s=>s.b.items.length<MAX&&(!s.b.limit||p.hues)).map(s=>'<button data-cmd="append/'+k+'/'+s.id+'"><i class="tone" style="background:'+surfaces[s.b.tone][1]+'"></i>'+esc(s.b.title)+'</button>').join('')+'</div>');
}
function savePin(j){
  const b=seeds[j],old=savedCopy(b);
  if(old){location.hash='local/'+old.id;return}
  const key=saveLocal(b);
  if(key){drawFeed();toast('Saved to My boards','Open',()=>location.hash='local/'+key)}
}
function localMenu(key){
  const row=saved.find(x=>x.id===key);if(!row)return;
  show(row.b.title,'<div class="destinations"><button data-cmd="shareLocal/'+key+'">'+ic('share')+'Share board</button><button data-cmd="clone/'+key+'">'+ic('stack')+'Make a copy</button><button data-cmd="delete/'+key+'">'+ic('Trash2')+'Delete board</button></div>');
}

// Board editor. Work on a copy until Save, even when following a shared URL.
const spinAction=p=>canSpin(p)?'<button class="pill dark" data-cmd="spin/'+p.key+'">'+ic('Box')+'Spin in 3D</button>':'';
const worthAction=p=>p.rx?'':'<button class="pill gray" data-cmd="worth/'+p.key+'">'+ic('value')+esc(valueTag(p))+'</button>';
function inspect(i){
  const r=edit.b.items[i],p=object(r[0]);
  if(swatch(r[0])||!canSpin(p))info(p.key);
  else spin(p);
}
function spin(p){
  if(!canSpin(p))return;
  const row=current(),use=row&&row[0]===p.key;
  show(p.name,'<div class="spinStage"><canvas id="orbit"></canvas><span>'+esc(p.brand)+'</span></div>'+
    '<div class="orbittools">'+btn('turnL','RotateCcw','Turn left')+btn('zoomL','Minus','Zoom out')+'<button data-cmd="reset3d">Reset</button>'+btn('zoomR','Plus','Zoom in')+btn('turnR','RotateCw','Turn right')+'</div>'+
    '<div class="note">Drag to turn. Pinch or scroll to zoom. Packaging is illustrative.</div>'+
    '<div class="actions">'+(use?'<button class="pill dark" data-cmd="pose">Use this angle</button>'+(row.length===7?'<button class="pill gray" data-cmd="defaultPose">Original angle</button>':''):'<button class="pill dark" data-cmd="detail/'+p.key+'">Product details</button>')+'</div>', 'spinView');
  spinner=mountVanity($('#orbit'),p,use&&row.length===7?row.slice(5):null);
}
function origins(){
  show('Behind this board',originSources(edit.b).map(([sub,title,url,desc])=>'<div class="origin"><small>'+esc(sub)+'</small>'+external(url,title+' ↗')+'<p>'+esc(desc)+'</p></div>').join('')+
    '<p class="note">The link credits the starting collection. Anyone can edit their copy. Products are illustrations, and prices are US dollar snapshots. A shelf can include alternatives and prescriptions. It does not give instructions for use.</p>');
}
function openBoard(board,key=null,staged=false){
  edit?.view?.destroy();
  const b=validBoard(board);
  if(!b){
    app.innerHTML='<div class="empty"><h1>Board unavailable</h1><p>This copy is missing or its link is incomplete.</p><a class="pill dark" href="#explore">Explore boards</a></div>';return;
  }
  edit={b,key,sel:b.items.length>6?-1:b.items.findIndex(r=>!swatch(r[0])),history:[],future:[],dirty:staged,stamp:0,drag:false,loading:!!b.items.length};
  app.innerHTML='<div class="editbar">'+btn('leave','X','Close board')+
    '<button class="title" data-cmd="rename"><span></span>'+ic('pen')+'</button>'+
    btn('undo','Undo2','Undo')+btn('redo','redo','Redo')+
    '<button aria-label="Share" class="pill gray" data-cmd="share">'+ic('share')+'<span>Share</span></button>'+
    '<button class="pill create" data-cmd="save">Save</button></div>'+
    '<section class="desk"><div id="workspace"><div id="artspace"><canvas tabindex="0" id="work" aria-label="Drag a piece to move it. Pinch or scroll to zoom. Use arrow keys to nudge."></canvas>'+
    '<div class="boardLoad" role="status" hidden>Loading products…</div><div class="selection" hidden><button data-grip="turn" title="Drag to rotate" aria-label="Drag to rotate">'+ic('RotateCw')+'</button><button data-grip="scale" title="Drag to resize" aria-label="Drag to resize">'+ic('size')+'</button></div>'+
    '<button class="brushTip" data-cmd="unpaint" hidden>Drag to swatch · Cancel</button><button class="start" data-cmd="add">'+ic('Plus')+'Add a product</button></div>'+
    '<div class="zoomdock"><button id="moveBoard" data-cmd="pan" aria-pressed="false" title="Move board" aria-label="Move board">'+ic('hand')+'</button>'+btn('zoomout','Minus','Zoom out')+
    '<button id="scaleRead" data-cmd="fit" aria-label="Fit whole board" title="Fit whole board">100%</button>'+btn('zoomin','Plus','Zoom in')+
    '<button data-cmd="arrange">'+ic('LayoutGrid')+'Tidy</button>'+btn('expand','fit','Toggle large canvas')+'</div></div>'+
    '<aside id="panel"><div id="tally"></div><div id="palette"></div><div class="editing"></div><div id="props"></div><div id="maybe"></div><div id="pieces"></div></aside></section>';
  if(edit.loading)$('.boardLoad').hidden=false;
  edit.view=controller(edit,{snapshot,refresh,draft:keepDraft,open:inspect});
  refresh();
  if(staged)keepDraft();
}


function current(){return edit?.b.items[edit.sel]}
function keepDraft(){
  if(!edit?.dirty)return;
  draft=validBoard(edit.b);write(draftKey,draft);
}
function snapshot(){
  const e=edit;
  e.future=[];e.history.push({b:validBoard(e.b),sel:e.sel,dirty:e.dirty});
  if(e.history.length>45)e.history.shift();e.dirty=true;
}
function mutate(run){
  const before=totals(edit.b).complete;
  snapshot();run();refresh();keepDraft();
  if(!before&&totals(edit.b).complete)toast('Bag complete! You’re within $100.','Share',()=>share(edit.b));
}
function redraw(){edit?.view?.draw()}
function budgetLine(b,t){
  const game=boardChallenge(b);
  if(game)return '<a class="boardPlay" href="'+game.href+'">'+ic('game')+(game.score?'Can you match '+game.score+' points?':'Play the original deal')+'</a>';
  const link=({shelf:'skin',ritual:'skin',office:'edc',tech:'edc',kitchen:'home',cheap:'home'})[b.origin];
  const over=b.budget&&t.cost*100>b.budget;
  return '<div class="boardLine">'+
    (t.cost||b.budget||!t.n?'<button data-cmd="budget" class="'+(over?'red':'')+'">'+(b.budget?money(Math.abs(b.budget/100-t.cost))+(over?' over · ':' left · ')+money(b.budget/100)+' budget':'Set budget')+ic('pen')+'</button>':'')+
    (link?'<a class="boardPlay" href="#play/'+link+'">'+ic('game')+'Play '+({skin:'skincare',home:'kitchen',edc:'EDC'})[link]+'</a>':'')+'</div>';
}
function setBudget(){
  const b=edit.b;
  show('Set a board budget','<p class="note">Enter a US dollar limit. Only priced products on the board count. You can go over while trying things out. Move extras to Maybe or swap them back in.</p><input id="amount" aria-label="Board budget in dollars" placeholder="e.g. 100" type="number" min="0.01" max="1000000" step="0.01" inputmode="decimal" value="'+(b.budget?b.budget/100:'')+'"><div class="actions">'+
    (b.budget?'<button data-cmd="noBudget" class="pill gray">Remove limit</button>':'')+'<button data-cmd="applyBudget" class="pill dark">Set budget</button></div><small class="note">Your board budget is included in the share link. Personal cost estimates stay here.</small>');
  const a=$('#amount');a.required=true;a.focus();a.select();a.onkeydown=ev=>{if(ev.key==='Enter')handle('applyBudget')};
}
function refresh(){
  const e=edit,b=e.b,row=current(),p=row&&object(row[0]),stroke=row&&swatch(row[0]);
  $('#tally').classList.toggle('budgeted',!!(b.budget||b.deal));
  e.brush=null;$('.brushTip').hidden=true;
  const n=++e.stamp;
  prepare(b).then(()=>{if(edit===e&&n===e.stamp){e.loading=false;$('.boardLoad').hidden=true;redraw()}}).catch(()=>{
    if(edit!==e||n!==e.stamp)return;
    e.loading=false;$('.boardLoad').hidden=true;redraw();toast('An illustration failed to load.','Retry',refresh);
  });
  $('.title span').textContent=document.title=b.title;
  $('[data-cmd=save]').textContent=e.key&&!e.dirty?'Saved':e.key||!b.items.length?'Save':'Save copy';
  $('[data-cmd=save]').disabled=!!e.key&&!e.dirty;
  $('.start').hidden=!!b.items.length;
  $('#work').style.background=surfaces[b.tone][1];
  const t=totals(b),hasMakeup=b.items.some(r=>object(r[0]).series?.length>1);
  $('#tally').innerHTML=b.limit?'<div class="goal'+(t.complete?' won':t.cost>100?' over':'')+'"><b>'+money(t.cost)+' / $100</b><span>'+
      (t.cost>100?'Remove '+money(t.cost-100):t.complete?'Complete · '+money(100-t.cost)+' left':t.missing.length===1?'Needs '+({'Eyes':'eye makeup','Lips':'lip color','Cheeks':'cheek color'}[t.missing[0]]):'Missing '+t.missing.join(' + ').toLowerCase())+'</span></div><div class="meter"><i style="width:'+Math.min(t.cost,100)+'%"></i></div>':
     '<b>'+t.n+(t.n===1?' product':' products')+'</b>'+
     (t.cost?'<span>'+money(t.cost)+(t.unpriced?' + '+t.unpriced+' unpriced':'')+'</span>':'')+
     (b.origin?'<button class="originlink" data-cmd="sources">'+esc(source[b.origin][0])+' · '+(b.origin==='shelf'||b.origin==='ritual'?'Shelf inventory':'Source')+' ↗</button>':'')+
     (t.kept?'<button class="kept" data-cmd="basis">'+percent(t.kept)+' kept on boots</button>':'')+budgetLine(b,t);
  $('#palette').innerHTML='<button class="pill dark" data-cmd="add">'+ic('Plus')+'Add products</button>'+
    '<button class="pill gray" data-cmd="tone"><i class="tone" style="background:'+surfaces[b.tone][1]+'"></i>Surface</button>'+
    (hasMakeup?btn('remix','Shuffle','Shuffle shades','gray'):'');
  $('[data-cmd=redo]').disabled=!e.future.length;
  $('[data-cmd=undo]').disabled=!e.history.length;
  $('.editing').innerHTML=row?btn('minus','Minus','Shrink')+btn('plus','Plus','Enlarge')+btn('left','RotateCcw','Rotate left')+btn('right','RotateCw','Rotate right')+btn('layer','stack','Bring to front')+btn('remove','Trash2','Remove'):'';
  $('#maybe').innerHTML=(p&&!stroke?'<button data-cmd="aside">'+ic('Archive')+'Set aside</button>':'')+
    (p&&!stroke||b.maybe.length||b.limit?'<button data-cmd="tray">'+ic('ShoppingBag')+'Maybe ('+b.maybe.length+')</button>':'');
  const drawBtn='<button class="pill gray" data-cmd="paint">'+ic('swatch')+'Paint a swatch</button>';
  $('#props').innerHTML=!p?(b.limit?'<p class="guide">Put together a look for eyes, lips and cheeks for $100 or less. Set aside any extras in Maybe.</p>':'<p class="guide">Drag a product to move it. Use the handles to turn or resize. Pinch or scroll to zoom.'+(b.items.some(r=>canSpin(object(r[0])))?' Double-tap a beauty product for 3D.':'')+'</p>'):
    '<div class="label"><button class="name" data-cmd="detail/'+p.key+'">'+(stroke?'Swatch · ':'')+esc(p.name)+'</button>'+
    '<span>'+(!stroke&&p.price?money(p.price):'')+'</span></div><div class="byline">'+esc(p.brand)+(p.series?'':' · '+esc(p.finish))+'</div>'+
    (!stroke?'<div class="pickActions">'+spinAction(p)+worthAction(p)+(p.unranked?'<a class="pill dark" href="'+bootPath(p)+'">Inspect in 3D</a>':'')+'</div>':'')+
    (upkeep[p.key]?'<button class="supportLink" data-cmd="worth/'+p.key+'">'+esc(upkeep[p.key][0])+' · View evidence ↗</button>':'')+
    (p.series?swatches(p,'shade')+
      (!stroke?'<div class="stamp">'+p.hues.map((h,i)=>'<button class="pill gray" data-cmd="stamp/'+i+'" title="Make a movable swatch"><i class="dab" style="background:'+h+'"></i>'+(p.hues.length===1?'Stamp':'Shade '+(i+1))+'</button>').join('')+(p.hues.length===1?drawBtn:'')+'</div>':'<div class="stamp">'+drawBtn+'</div>'):
    p.kept?'<div class="saleline"><button data-cmd="detail/'+p.key+'">'+percent(p.kept)+' kept · '+money(p.sold)+' median · '+p.n+' sales</button><a href="'+bootPath(p)+'">Inspect in 3D</a></div>':p.ref?'<p class="guide">'+(p.rx?'Prescription · Inventory only':p.quantity?p.quantity+' '+p.unit+' · '+external(p.link,'Price source ↗'):esc(p.owner||'From '+source[p.ref][0]))+'</p>':'<p class="guide">'+esc(p.description)+(p.unranked?' · No resale sample for this leather.':' · Concept item, unpriced.')+'</p>')+
    (b.limit?'<p class="guide hint">Cover eyes, lips and cheeks for $100 or less. Items in Maybe don’t count.</p>':'<p class="guide hint">Pinch or scroll to zoom. Drag the background to pan.</p>');
  drawPieces();
}
function pieceList(){
  const {b,sel}=edit,query=$('#findPiece')?.value||'';
  const list=$('#pieceList');if(!list)return;
  list.innerHTML=b.items.map(([k],i)=>{
    const p=object(k),name=(swatch(k)?'Swatch · ':'')+p.name;
    if(!matches(keywords(p),query))return '';
    return '<button data-cmd="select/'+i+'" aria-pressed="'+(i===sel)+'">'+
      (swatch(k)?'<i class="dab" style="background:'+shades(k)+'"></i>':img(p))+
      '<span><b>'+esc(name)+'</b><small>'+esc([p.brand,p.finish,p.owner].filter(Boolean).join(' · '))+'</small></span><em>'+((!swatch(k)&&p.price)?money(p.price):p.rx?'Rx':ic('search'))+'</em></button>';
  }).join('')||'<p class="note">No matching items</p>';
}
function drawPieces(){
  const b=edit.b;
  if(!b.items.length){$('#pieces').innerHTML='';return}
  if(!$('#pieceList')){
    $('#pieces').innerHTML='<div class="listhead"><b>On this board</b><span></span></div><input id="findPiece" type="search" aria-label="Find an item on this board" placeholder="Find and zoom to an item"><div id="pieceList"></div>';
    $('#findPiece').oninput=pieceList;
  }
  $('#findPiece').hidden=b.items.length<6&&!$('#findPiece').value;
  $('.listhead span').textContent=b.items.length+' / '+MAX;pieceList();
}
function arrange(){
  show('Arrange this board','<div class="destinations">'+
    '<button data-cmd="tidy">'+ic('LayoutGrid')+'Line up in rows</button>'+
    '<button data-cmd="loose">'+ic('Shuffle')+'Stagger the angles</button>'+
    '<button data-cmd="smaller">'+ic('Minus')+'Shrink all by 15%</button>'+
    '<button data-cmd="larger">'+ic('Plus')+'Enlarge all by 15%</button></div><p class="note">Keeps your products and 3D angles. Use Undo to go back.</p>');
}
function historyStep(redo){
  const e=edit,stack=redo?e.future:e.history;if(!stack.length)return;
  e.view.resetDrag();
  (redo?e.history:e.future).push({b:validBoard(e.b),sel:e.sel});
  Object.assign(e,stack.pop());e.dirty=true;refresh();keepDraft();
}


function changeShade(k){
  const row=current(),old=object(row[0]);if(!old.series?.includes(k)||old.key===k)return;
  mutate(()=>{
    if(swatch(row[0]))row[0]='~'+k+row[0].slice(-1);
    else row[0]=k;
  });
}
function remix(){
  mutate(()=>{
    const changes=new Map();
    for(const row of edit.b.items){
      const p=object(row[0]);if(!p.series||p.series.length<2)continue;
      if(!changes.has(p.key))changes.set(p.key,shuffled(p.series.filter(k=>k!==p.key))[0]);
      row[0]=swatch(row[0])?'~'+changes.get(p.key)+row[0].slice(-1):changes.get(p.key);
    }
  });
}
async function addProduct(k,restore=-1){
  const b=edit.b,source=place(b,k);if(!source){toast('This board is full. Remove an item first.');return}
  const e=edit,stamp=e.stamp;
  try{await Promise.all([prepare(b),fetchArt(k)])}catch{close();toast('Could not load this product. Please try again.');return}
  if(e!==edit||e.stamp!==stamp||e.b!==b||b.items.length>=MAX)return;
  const spot=findGap(b,source);
  const multi=dialog.open&&!!$('#pick');
  if(!multi)close();
  edit.view.fit();
  mutate(()=>{
    if(restore>=0)b.maybe.splice(restore,1);
    if(swatch(k)){
      b.items.unshift(spot);edit.sel=0;
    }else{
      b.items.push(spot);edit.sel=b.items.length-1;
    }
  });
  if(multi&&dialog.open)refreshPicker();
}
function move(row,x,y,s,r){
  reposition(row,x,y,s,r,edit.b.h);
}
function saveBoard(){
  const e=edit,stored=saveLocal(e.b,e.key||undefined);
  if(!stored)return;
  e.key=stored;e.dirty=false;
  if(draft&&pack(draft)===pack(e.b)){draft=null;write(draftKey,null)}
  history.replaceState(null,'','#local/'+stored);
  refresh();toast('Saved to My boards','View all',()=>location.hash='mine');
}
function nameBoard(){
  show('Name your board','<input id="titleInput" maxlength="48" aria-label="Board name" autocomplete="off"><button class="pill dark wide" data-cmd="name">Done</button>');
  const field=$('#titleInput');field.value=edit.b.title;field.focus();field.select();
  field.onkeydown=e=>{if(e.key==='Enter')$('[data-cmd=name]').click()};
}
function tray(){
  const e=edit,b=e.b,selected=current(),p=selected&&!swatch(selected[0])?object(selected[0]):null;
  const total=totals(b);
  show('Maybe ('+b.maybe.length+')','<p class="note">Set aside a product to keep it out of the total. '+
    (p?'You can swap it with '+esc(p.name)+' or put it back on the board.':'Select a product on your board to trade it for an item here.')+'</p>'+
    b.maybe.map((k,j)=>{
      const q=object(k),cost=p?.price&&q.price?total.cost-p.price+q.price:null;
      return '<div class="swap"><div class="price">'+img(q)+'<div><b>'+esc(q.name)+'</b><small>'+esc(q.finish)+(q.price?' · '+money(q.price):'')+'</small></div>'+btn('forget/'+j,'X','Remove from Maybe')+'</div>'+
        '<div class="actions"><button class="pill gray" data-cmd="restore/'+j+'">Put back</button>'+
        (p?'<button class="pill dark" data-cmd="trade/'+j+'">Swap'+(cost!==null&&!total.unpriced?' · '+money(cost)+' total':'')+'</button>':'')+'</div></div>';
    }).join('')+(p?'<button class="pill wide gray" data-cmd="aside">'+ic('Archive')+'Set aside '+esc(p.name)+'</button>':''));
}
function tonePicker(){
  show('Surface','<div class="colors">'+surfaces.map(([name,t],i)=>'<button data-cmd="setTone/'+i+'" aria-label="'+name+'" title="'+name+'" style="background:'+t+'">'+(i===edit.b.tone?ic('Check'):'')+'</button>').join('')+'</div>');
}
function overview(){
  const t=totals(edit.b);
  show('Boot resale value','<h3>'+percent(t.kept)+' kept · '+money(t.sold)+' combined median prices</h3><p class="note">Sum of median sales divided by the total retail price of the boots listed below. Excludes styles without a resale sample. Small samples from Dec 11, 2026.</p><div class="destinations">'+itemsOf(edit.b).filter(p=>p.kept).map(p=>'<button data-cmd="detail/'+p.key+'">'+esc(p.name)+' · '+percent(p.kept)+' kept</button>').join('')+'</div>');
}
let addGroup=1;
function picker(){
  const b=edit.b;
  addGroup=b.limit?1:types.indexOf(itemsOf(b)[0]?.type);
  if(addGroup<0)addGroup=0;
  show('Add products','<div class="pickTop"><input type="search" placeholder="Search products, brands and shades" aria-label="Find products" id="look">'+
    (b.limit?'':'<div class="filters">'+[0,4,1,2,5,3].map(i=>'<button data-cmd="group/'+i+'">'+(i===2?'EDC':types[i])+'</button>').join('')+'</div>')+
    '</div><div id="pick"></div><div class="pickEnd"><small role="status"></small><button class="pill dark" data-cmd="close">Done</button></div>','picker');
  $('#look').oninput=()=>{if(!b.limit&&$('#look').value)addGroup=0;refreshPicker()};
  refreshPicker();
}
function refreshPicker(){
  const b=edit.b,cost=totals(b).cost,limit=b.limit||b.budget/100,query=$('#look').value;
  $$('#sheet .filters button').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.cmd==='group/'+addGroup)));
  $('.pickEnd small').textContent=b.items.length+' / '+MAX+' on board'+(limit?' · '+money(cost)+' of '+money(limit):'');
  $('#pick').innerHTML=products.filter(p=>(!addGroup||p.type===types[addGroup])&&matches(keywords(p),query)).map(p=>{
    const n=b.items.filter(r=>r[0]===p.key).length;
    return '<button data-cmd="insert/'+p.key+'" '+(b.items.length>=MAX?'disabled':'')+'>'+img(p)+'<span><b>'+esc(p.name)+'</b><small>'+esc([p.brand,p.finish].filter(Boolean).join(' · '))+'</small></span><strong>'+(p.price?money(p.price):p.rx?'Rx':'')+(limit&&p.price+cost>limit?'<small class="red">'+money(p.price+cost-limit)+' over</small>':'')+'</strong>'+(n?'<i class="qty">'+n+'</i>':ic('Plus'))+'</button>';
  }).join('')||'<p class="note">No matches here. Try another name or group.</p>';
}


let shared;
function share(b){
  shared=validBoard(b);const url=new URL(location.href);url.hash='kit/'+pack(b);
  show('Share this board','<div class="sendpic"><canvas></canvas></div><h3>'+esc(b.title)+'</h3>'+
    '<p class="note">Anyone with the link can remix this snapshot. Your saved board stays on this device.</p><input id="shareUrl" aria-label="Remix link" readonly>'+
    '<div class="actions"><button class="pill dark" data-cmd="copy">'+ic('Link')+'Copy link</button>'+
    (navigator.share?'<button class="pill gray" data-cmd="native">'+ic('share')+'Share</button>':'')+
    '<button class="pill gray" data-cmd="export">'+ic('Image')+'Save PNG</button></div>');
  $('#shareUrl').value=url.href;$('#shareUrl').onclick=e=>e.target.select();
  thumbnail($('.sendpic canvas'),shared).catch(()=>{});
}
async function copyLink(){
  const input=$('#shareUrl'),copy=$('[data-cmd=copy]');
  try{await navigator.clipboard.writeText(input.value);copy.innerHTML=ic('Check')+'Copied'}
  catch{input.focus();input.select();copy.textContent='Copy selected text'}
}
async function exportArt(){
  try{
    const b=shared,c=document.createElement('canvas');await prepare(b);paint(c,b,{width:1800});
    const blob=await new Promise(resolve=>c.toBlob(resolve));
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=b.title.replace(/[^a-zA-Z0-9_-]+/g,'-')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000);
  }catch{show('Export failed','<p>One of the images did not load. Reopen the board and try again.</p>')}
}

// Value is a disclosed historical ratio, never a resale prediction.
const caveat='66 Grailed sales across 12 styles, checked Dec 11, 2026. Small samples differ in age, size and wear. Fees excluded.';
function gameNav(){
  return '<div class="switch gameNav"><a href="#game" aria-pressed="'+(mode==='game')+'">'+ic('game')+'Value game</a><a href="#ranks" aria-pressed="'+(mode==='ranks')+'">'+ic('value')+'Rankings</a></div>';
}
function play(reset=false){
  if(!game||reset)game={pairs:rounds(),choices:[],turn:0};
  const {pairs,choices,turn}=game;
  const score=choices.filter((p,i)=>p.kept===Math.max(...pairs[i].map(q=>q.kept))).length;
  const finish=turn===pairs.length,pair=pairs[turn],pick=choices[turn];
  let body=gameNav();
  if(finish){
    body+='<h1>'+score+' out of 5</h1><p>Here are the five boots you picked. Tap a pair to see the sales.</p><div class="results">'+choices.map(p=>'<button data-cmd="detail/'+p.id+'">'+img(product.get(p.id))+'<b>'+esc(p.name)+'</b><span>'+percent(p.kept)+' kept</span></button>').join('')+'</div>'+
      '<div class="actions"><button class="pill dark" data-cmd="lineup">'+ic('grid')+'Make a board</button><button class="pill gray" data-cmd="reset">Play again</button><a class="pill gray" href="#ranks">All rankings</a></div>';
  }else{
    const winner=pair[0].kept>pair[1].kept?pair[0]:pair[1];
    body+='<div class="progress">'+pairs.map(([a,b],i)=>'<i class="'+(choices[i]?(choices[i].kept===Math.max(a.kept,b.kept)?'good':'miss'):turn===i?'now':'')+'"></i>').join('')+'</div>'+
      '<p class="count">Round '+(turn+1)+' of 5 · '+score+' correct</p><h1>'+(pick?(pick===winner?'You got it!':esc(winner.name)+' kept more.'):'Which held its value better?')+
      '</h1><p>'+(pick?'Median sold price as a share of retail. Tap a boot to check the sales.':'Pick the boot that sold for a larger share of its original retail price.')+'</p>'+
      '<div class="match">'+pair.map((p,i)=>'<div class="gamepiece'+(pick?(p===winner?' win':' other'):'')+'"><button class="option" data-cmd="'+(pick?'detail/'+p.id:'guess/'+i)+'">'+
        (pick?'<strong>'+(p===winner?ic('Check'):'')+percent(p.kept)+' kept</strong>':'')+img(product.get(p.id))+
        '<small>'+esc(p.brand)+'</small><b>'+esc(p.name)+'</b><span>'+money(p.retail)+' new</span>'+
        (pick?'<span>'+money(p.sold)+' median</span><u>'+p.n+' sales</u>':'')+'</button>'+
        (pick?btn('choose/'+p.id,'Plus','Add '+p.name+' to a board','pin'):'')+'</div>').join('')+'</div>'+
        (pick?'<button class="pill dark next" data-cmd="next">'+(turn===4?'See my picks':'Next round')+'</button>':'');
  }
  app.innerHTML='<section class="game">'+body+'<p class="note">'+caveat+'</p></section>';
}
function rankings(){
  const list=ranked(sort,minimum);
  app.innerHTML='<section class="game ranks">'+gameNav()+'<h1>What holds its value?</h1><p>Compare the percentage kept with the dollars lost. Tap a row to inspect the evidence.</p>'+
    '<div class="ranktools"><div class="filters"><button data-cmd="sort/kept" aria-pressed="'+(sort==='kept')+'">Most retained</button><button data-cmd="sort/gap" aria-pressed="'+(sort==='gap')+'">Smallest loss</button></div><button id="min" aria-pressed="'+(minimum>1)+'" data-cmd="minimum">'+ic(minimum>1?'Check':'Square')+'5+ sales</button></div>'+
    '<div class="table"><div class="labels"><b>Boot</b><b>Retail</b><b>Median</b><b>Kept</b><b>Loss</b></div>'+
    list.map(p=>'<div><button data-cmd="detail/'+p.id+'" class="record"><span>'+img(product.get(p.id))+'<span><b>'+esc(p.name)+'</b><small>'+esc(p.brand)+' · '+p.n+' sales</small></span></span>'+
      '<span>'+money(p.retail,true)+'</span><span>'+money(p.sold,true)+'</span><b class="'+(sort==='kept'?'accent':'')+'">'+percent(p.kept)+'</b><b class="'+(sort==='gap'?'accent':'')+'">'+money(p.gap,true)+'</b></button>'+btn('choose/'+p.id,'Plus','Add '+p.name+' to a board')+'</div>').join('')+'</div>'+
    '<p class="note">Median sale ÷ retail gives the share kept. Loss is retail minus the median. Table rounded for display. '+caveat+'</p></section>';
}
function startingWith(p){
  const b=blank();if(!p)return null;
  b.title=p.name+' picks';b.items=[[p.key,500,525,p.kept?720:580,p.kept?0:-12]];return b;
}
function begin(b){
  const x=pack(b);location.hash='start/'+x;
}
function lineup(){
  const b=blank();b.title='My five picks';b.h=1280;b.tone=5;
  b.items=game.choices.map((p,i)=>[p.id,...[[266,248,438,-7],[724,268,440,5],[493,640,487,-2],[246,1020,440,9],[741,1010,446,-8]][i]]);
  begin(b);
}
function handle(cmd){
  const [key,arg,code]=cmd.split('/'),n=Number(arg);
  const e=edit,row=current(),entry=saved.find(x=>x.id===arg);
  switch(key){
    case'close':close();break;
    case'type':type=n;drawFeed();break;
    case'shuffle':order=shuffled(order);drawFeed();break;
    case'boards':case'products':view=key;drawFeed();break;
    case'clear':type=0;search.value='';drawFeed();break;
    case'pin':savePin(n);break;
    case'detail':info(arg);break;
    case'choose':choose(arg);break;
    case'start':{const b=startingWith(product.get(arg));close();begin(b);break}
    case'append':{
      const st=saved.find(x=>x.id===code);if(!st)break;
      const b=validBoard(st.b),a=place(b,arg);if(!a)break;
      b.items.push(a);close();
      if(e?.key===code&&e.dirty){addProduct(arg);break}
      if(saveLocal(b,code)){
        if(e?.key===code)openBoard(b,code);if(mode==='mine')drawFeed();
        toast('Added to '+b.title,'Open',()=>location.hash='local/'+code);
      }
      break;
    }
    case'localMenu':localMenu(arg);break;
    case'clone':{
      const b=validBoard(entry.b);b.title=titleOf('Copy of '+b.title);
      close();if(saveLocal(b))drawFeed();break;
    }
    case'delete':close();if(dropLocal(arg)){drawFeed();toast('Board deleted','Undo',()=>{saveLocal(entry.b,arg);drawFeed()})}break;
    case'discard':{
      const copy=draft;draft=null;write(draftKey,null);drawFeed();toast('Draft discarded','Undo',()=>{draft=copy;write(draftKey,copy);drawFeed()});break;
    }
    case'leave':location.hash=e.key||mode==='draft'?'mine':'explore';break;
    case'add':picker();break;
    case'budget':setBudget();break;
    case'applyBudget':{
      const input=$('#amount');if(!input.reportValidity())break;
      const cents=Math.round(input.valueAsNumber*100);close();mutate(()=>{e.b.budget=cents});break;
    }
    case'noBudget':close();mutate(()=>{delete e.b.budget});break;
    case'group':addGroup=n;refreshPicker();break;
    case'insert':addProduct(arg);break;
    case'aside':
      close();
      if(e.b.maybe.length===TRAY){toast('Maybe is full. Remove something first.');break}
      mutate(()=>{setAside(e.b,e.sel);e.sel=e.b.items.findIndex(([k])=>!swatch(k))});break;
    case'tray':tray();break;
    case'forget':mutate(()=>e.b.maybe.splice(n,1));tray();break;
    case'restore':addProduct(e.b.maybe[n],n);break;
    case'trade':close();mutate(()=>trade(e.b,e.sel,n));break;
    case'stamp':if(row)addProduct('~'+row[0]+arg);break;
    case'paint':{
      if(e.b.items.length===MAX){toast('The board is full. Remove a piece first.');break}
      e.brush=swatch(row[0])?row[0]:'~'+row[0]+'0';fetchArt(e.brush);
      const tip=$('.brushTip');tip.hidden=false;
      e.view.pan(false);e.view.handles();break;
    }
    case'unpaint':e.brush=null;$('.brushTip').hidden=true;e.view.handles();break;
    case'remix':remix();break;
    case'select':e.sel=n;refresh();e.view.pan(false);e.view.focus(n);$('#panel').scrollTop=0;break;
    case'shade':changeShade(arg);break;
    case'tone':tonePicker();break;
    case'setTone':close();mutate(()=>e.b.tone=n);break;
    case'undo':case'redo':historyStep(key==='redo');break;
    case'zoomin':case'zoomout':e.view.zoom(key==='zoomin'?1.33:1/1.33);break;
    case'fit':e.view.fit();break;
    case'pan':e.view.move();break;
    case'expand':document.body.classList.toggle('large');break;
    case'sources':origins();break;
    case'spin':spin(object(arg));break;
    case'turnL':case'turnR':spinner?.turn(key==='turnL'?-45:45);break;
    case'zoomL':case'zoomR':spinner?.zoom(key==='zoomL'?.8:1.25);break;
    case'reset3d':spinner?.reset();break;
    case'pose':case'defaultPose':{
      const [yaw,pitch]=spinner.pose();close();
      if(row)mutate(()=>{
        const pose=key==='pose'?[angle(yaw),clamp(Math.round(pitch),-90,90)]:null;
        const size=row[3]*poseRatio(object(row[0]),row.slice(5),pose);
        row.length=5;row[3]=clamp(Math.round(size),42,1150);
        if(pose)row.push(...pose);
      });
      break;
    }
    case'worth':valueDialog(object(arg),{show,read,write,esc,img,external});break;
    case'arrange':arrange();break;
    case'tidy':case'loose':case'smaller':case'larger':{
      close();
      if(e.b.items.length)prepare(e.b).then(()=>{
        if(edit!==e)return;
        mutate(()=>{
          if(key==='tidy'||key==='loose')tidy(e.b,key==='loose');
          else for(const r of e.b.items)move(r,r[1],r[2],r[3]*(key==='smaller'?.85:1.15),r[4]);
          e.sel=-1;e.view.fit();
        });
      });break;
    }
    case'remove':mutate(()=>{e.b.items.splice(e.sel,1);e.sel=Math.min(e.sel,e.b.items.length-1)});break;
    case'layer':mutate(()=>{e.b.items.splice(e.sel,1);e.sel=e.b.items.push(row)-1});break;
    case'minus':case'plus':case'left':case'right':
      if(row)mutate(()=>move(row,row[1],row[2],row[3]*({plus:1.12,minus:1/1.12}[key]||1),row[4]+({left:-12,right:12}[key]||0)));break;
    case'basis':overview();break;
    case'rename':nameBoard();break;
    case'name':{const t=titleOf($('#titleInput').value);close();mutate(()=>e.b.title=t);break}
    case'save':saveBoard();break;
    case'shareLocal':share(entry.b);break;
    case'share':share(e.b);break;
    case'copy':copyLink();break;
    case'native':navigator.share({title:shared.title,url:$('#shareUrl').value}).catch(()=>{});break;
    case'export':exportArt();break;
    case'guess':if(!game.choices[game.turn]){game.choices.push(game.pairs[game.turn][n]);play()}break;
    case'next':if(game.choices[game.turn]){game.turn++;play();window.scrollTo(0,0)}break;
    case'reset':play(true);break;
    case'lineup':lineup();break;
    case'sort':sort=arg;rankings();break;
    case'minimum':minimum=minimum===1?5:1;rankings();break;
  }
}
function route(){
  const [page,part]=location.hash.slice(1).split('/');
  const prev=mode,wasFeed=prev==='mine'||prev==='explore';
  if(wasFeed)scrollPos=window.scrollY;
  mode=page||'explore';
  if(edit){keepDraft();edit.view.destroy()}
  reload();edit=null;lazy.disconnect();close();
  $('#notice').hidden=true;header.classList.remove('searching');
  const feed=mode==='explore'||mode==='mine',playing=['play','game','ranks'].includes(mode);
  const editing=!feed&&!playing;
  document.body.className=editing?'editor':playing?'playing':'browsing';
  header.hidden=editing;
  $$('#tabs a').forEach(a=>a.setAttribute('aria-current',a.hash===(playing?'#play':'#'+mode)?'page':'false'));
  document.title=(mode==='mine'?'My boards':mode==='play'?'Keepers':playing?'Resale value':'Explore boards')+' · Spinshelf';
  if(feed){
    if(prev!==mode&&wasFeed||mode==='mine'){type=0;search.value='';scrollPos=0}
    openFeed();
  }else if(playing){if(mode==='play')openGame(part,{app,show,read,write,esc,img,begin,ic,copyLink,info});else if(mode==='game')play();else rankings()}
  else{
    const b=mode==='challenge'?seeds.find(x=>x.limit):mode==='new'?blank():mode==='seed'?seeds[Number(part)]:mode==='item'?startingWith(product.get(part)):
      mode==='local'?saved.find(x=>x.id===part)?.b:mode==='draft'?draft:mode==='kit'||mode==='start'?unpack(part):null;
    openBoard(b,mode==='local'?part:null,mode==='draft'||mode==='start'||mode==='item');
    if(mode==='kit'&&edit)toast('Shared copy · Remix and save your own');
  }
  window.scrollTo(0,feed?scrollPos:0);
}
$$('[data-icon]').forEach(n=>n.innerHTML=ic(n.dataset.icon));
document.addEventListener('click',ev=>{
  const el=ev.target.closest('[data-cmd]');
  if(el){handle(el.dataset.cmd);return}
  if(ev.target.closest('a')&&dialog.open)close();
  if(ev.target===dialog){const r=dialog.getBoundingClientRect();if(ev.clientY<r.top||ev.clientY>r.bottom||ev.clientX<r.left||ev.clientX>r.right)close()}
});
$('#menu').onclick=menu;
$('#find').onclick=()=>{header.classList.toggle('searching');if(header.classList.contains('searching'))search.focus();else{search.value='';drawFeed()}};
search.oninput=()=>{drawFeed();scrollTo(0,0)};
document.addEventListener('keydown',ev=>{
  if(dialog.open||ev.target.matches('input'))return;
  if(edit&&ev.key==='Escape')handle(edit.brush?'unpaint':'leave');
  if(edit&&ev.key==='z'&&(ev.metaKey||ev.ctrlKey)){ev.preventDefault();handle(ev.shiftKey?'redo':'undo')}
});
window.addEventListener('resize',()=>{layoutFeed();if(edit)redraw()});
window.addEventListener('storage',()=>{reload();if(!edit)drawFeed()});
window.addEventListener('hashchange',route);
document.fonts.ready.then(layoutFeed);
history.scrollRestoration='manual';
route();
