import {stock,ids,byId,fresh,readSession,money,cost,balance,move,bin,validBudget,proposal,applyTrade,suggest,fitsNow,deal,newBoxes,shuffle} from './play-model.js';
import {basket,boxArt,cardArt,icon} from './play-art.js';
import {createToy} from './play-toy.js?v=24';

const $=id=>document.getElementById(id),one=q=>document.querySelector(q);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const modes=['belt','box','cards','room'];
const panel=$('panel'),content=$('contents'),storeKey='spinshelf.play.1';
let state=fresh(),active='iron',mode='',filter='all',undo=[],sound=false,context,timer;
const noop=()=>{};
const el=(tag,cls='',text='')=>{const a=document.createElement(tag);a.className=cls;a.textContent=text;return a;};
const html=(tag,cls,markup)=>{const a=el(tag,cls);a.innerHTML=markup;return a;};
const button=(label,cls,fn)=>{const a=el('button',cls,label);a.type='button';a.onclick=fn;return a;};
const link=(label,cls,url)=>{const a=el('a',cls,label);a.href=url;return a;};
const pic=id=>{const img=el('img');img.src=byId.get(id).src;img.draggable=false;img.alt='';return img;};
const titleText=(el,name)=>{el.setAttribute('aria-label',name);el.title=name;};
const tagFor=id=>bin(state,id)==='maybe'?'In Maybe':bin(state,id)==='bag'?'In bag':'';
const currency=id=>money(byId.get(id).price);
const current=()=>byId.get(active);
const groups=['maybe','bag'];
const baskets=groups.map($);
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
try{state=readSession(localStorage.getItem(storeKey));}catch{}
function toast(text){
  clearTimeout(timer);$('toast').textContent=text;$('toast').hidden=false;
  timer=setTimeout(()=>$('toast').hidden=true,2400);
}
function feedback(action){
  if(!sound)return;
  try{
    context??=new AudioContext();if(context.state==='suspended')context.resume();
    const notes={put:[327,490,655],click:[440],draw:[588,784],open:[392,494,587,784],back:[494,392],bump:[190,150]};
    (notes[action]||notes.click).forEach((n,i)=>{
      const at=context.currentTime+i*.056,osc=context.createOscillator(),gain=context.createGain();
      osc.type='sine';osc.frequency.setValueAtTime(n,at);osc.frequency.exponentialRampToValueAtTime(n*.965,at+.08);
      gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.063,at+.006);gain.gain.exponentialRampToValueAtTime(.0001,at+.205);
      osc.connect(gain);gain.connect(context.destination);osc.start(at);osc.stop(at+.22);
    });
  }catch{sound=false;toast('Sound is unavailable in this browser');}
}
$('sound').onclick=()=>{
  sound=!sound;feedback('draw');
  $('sound').setAttribute('aria-pressed',String(sound));$('sound').firstElementChild.innerHTML=icon(sound?'Sound':'Mute');
};
function animate(node,frames,duration=300,easing='cubic-bezier(.22,.7,.28,1)'){
  if(reduced.matches||!node.animate)return null;
  return node.animate(frames,{duration,easing});
}
function pop(node){
  animate(node,[{transform:'scale(.96) translateY(3px)'},{transform:'scale(1.06) translateY(-5px)'},{transform:'none'}],390);
}
function confetti(node){
  if(reduced.matches)return;
  const r=node.getBoundingClientRect();
  for(let i=0;i<21;i++){
    const s=el('b'),x=r.left+r.width/2,y=r.top+r.height*.36;
    s.style.cssText='left:'+x+'px;top:'+y+'px;background:'+['#f45827','#137e65','#ffbf20','#498df3','#f9f8de'][i%5];
    $('flight').append(s);
    const dx=(Math.random()-.5)*r.width*2.35,h=45+Math.random()*117;
    const fx=animate(s,Array.from({length:12},(_,j)=>{
      const f=j/11;return {transform:'translate('+f*dx+'px,'+(f*f*(h*4+154)-f*4*h)+'px) rotate('+(f*590+i*22)+'deg)',opacity:Math.min(1,3-3*f)};
    }),660+Math.random()*360,'linear');
    if(fx)fx.onfinish=()=>s.remove();else s.remove();
  }
}
function fly(id,start,to){
  if(reduced.matches||!start)return;
  const dest=to.getBoundingClientRect(),w=Math.min(155,innerWidth*.31);
  const s=pic(id);s.style.cssText='width:'+w+'px;height:'+w+'px;left:0;top:0';
  $('flight').append(s);
  const x=dest.x+dest.width/2,y=dest.y+dest.height*.44;
  const path=Array.from({length:13},(_,i)=>{
    const k=i/12,dx=start.x+(x-start.x)*k-w*.5,dy=start.y+(y-start.y)*k-w*.5-240*k*(1-k);
    return {transform:'translate('+dx+'px,'+dy+'px) rotate('+((x-start.x)*.037*k)+'deg) scale('+(1-k*.5)+')',opacity:k===1?0:1};
  });
  const a=animate(s,path,370,'cubic-bezier(.14,.26,.44,1)');if(a)a.onfinish=()=>s.remove();else s.remove();
}
function center(node){
  const r=node.getBoundingClientRect();return {x:r.x+r.width*.5,y:r.y+r.height*.5};
}
function highlight(x,y,id){
  let result='';
  for(const node of baskets){
    const b=node.getBoundingClientRect(),c=node.querySelector('.crate').getBoundingClientRect();
    const inside=id&&x>=b.left&&x<=b.right&&y>=Math.max(b.top,c.top-40)&&y<=b.bottom;
    node.classList.toggle('is-over',!!inside);
    if(inside)result=node.id;
  }
  return result;
}
const toy=createToy($('toy'),{preview:$('preview'),action:$('act'),spin:$('spin'),feedback,highlight,
  onDrop:(id,where)=>place(id,where,center($('toy')))});
function save(s,push=true){
  if(s===state||JSON.stringify(s)===JSON.stringify(state))return false;
  if(push){undo.push(state);if(undo.length>48)undo.shift();}
  state=s;
  try{localStorage.setItem(storeKey,JSON.stringify(state));}catch{}
  refresh();return true;
}
function reverse(){
  if(!undo.length)return;
  if(panel.open)panel.close();
  save(undo.pop(),false);feedback('back');toast('Undone');
}
$('undo').onclick=reverse;
function place(id,where,start){
  const was=bin(state,id);
  if(was===where){if(where)openList(where);return;}
  const next=move(state,id,where);
  if(next===state&&where==='bag'){feedback('bump');trade(id);return;}
  if(panel.open)panel.close();
  if(where&&start)fly(id,start,$(where).querySelector('.crate'));
  save(next);feedback(where==='bag'?'put':where?'draw':'back');
  if(where)pop($(where).querySelector('.crate'));
  if(where==='bag'&&balance(state)===0){confetti($('budget'));toast('Perfect fit · '+money(state.limit)+' exactly');}
  else if(!start)toast(byId.get(id).short+(where==='bag'?' added to bag':where?' set aside':' returned to shelf'));
}
for(const b of baskets){
  const [back,front]=basket(b.id),crate=b.querySelector('.crate');
  crate.insertAdjacentHTML('afterbegin',back);crate.insertAdjacentHTML('beforeend',front);
  crate.onclick=()=>state[b.id].length?openList(b.id):place(active,b.id,center($('toy')));
  b.querySelector('.storeItem').onclick=()=>place(active,b.id,center($('toy')));
}
function refresh(){
  $('budget').querySelector('strong').textContent=money(balance(state))+' left';
  titleText($('budget'),'Edit play budget · '+money(balance(state))+' left');
  $('summary').querySelector('span').textContent=money(cost(state.bag))+' of '+money(state.limit);
  one('.gauge div').style.width=(state.limit?100*cost(state.bag)/state.limit:0)+'%';
  $('undo').disabled=!undo.length;
  for(const b of baskets){
    const list=state[b.id],n=list.length,bag=b.id==='bag';
    const pile=b.querySelector('.pile');pile.replaceChildren();
    list.slice(-3).forEach((id,i,arr)=>{
      const img=pic(id),k=i-(arr.length-1)/2;
      img.style.transform='translateX('+(k*38)+'%) rotate('+(k*16+(i%2?6:-5))+'deg)';
      pile.append(img);
    });
    const patch=b.querySelector('.patch');
    patch.classList.toggle('has',!!n);
    patch.querySelector('span').textContent=n+(n===1?' item':' items');
    const title=bag?'Bag':'Maybe';
    const crate=b.querySelector('.crate');
    titleText(crate,n?'Open '+title+' · '+n+(n===1?' item':' items'):'Add '+current().short+' to '+title);
    const has=list.includes(active),swap=bag&&!fitsNow(state,active)&&state.bag.length&&current().price<=state.limit;
    const btn=b.querySelector('.storeItem');btn.classList.toggle('has',has);
    btn.innerHTML='<i>'+icon(has?'Check':swap?'ArrowLeftRight':'Plus')+'</i><span>'+(has?'View '+title.toLowerCase():swap?'Swap in':bag?'Add to bag':'Maybe')+'</span>';
  }
  $('swap').hidden=!state.bag.length||state.bag.includes(active)||!fitsNow(state,active);
  const item=current();$('pieceName').textContent=item.name;$('tag').textContent=currency(active);
  $('finish').textContent=item.finish;$('location').textContent=tagFor(active);$('location').hidden=!tagFor(active);
  $('act').querySelector('i').innerHTML=icon(item.boot?'Scan':item.id==='pack'?'Backpack':item.id==='audio'?'Headphones':item.id==='watch'?'RotateCw':'PackageOpen');
  for(const o of document.querySelectorAll('.offer,.collect')){
    const id=o.dataset.id;
    o.dataset.where=bin(state,id);o.classList.toggle('current',active===id);
    o.setAttribute('aria-pressed',String(id===active));
    const chip=o.querySelector('small');if(chip)chip.dataset.mark=o.dataset.where==='bag'?'✓ ':o.dataset.where==='maybe'?'♡ ':'';
  }
  if(mode==='room')shelf();
}
function choose(id,start){
  if(!byId.has(id))return;
  if(active===id){toy.reset();return;}
  active=id;feedback('click');
  if(start)fly(id,start,$('toy'));
  toy.show(current());refresh();
  animate($('toy'),[{opacity:.3,transform:'translateY(-14px) scale(.82)'},{opacity:1,transform:'none'}],320);
}
function show(title){
  $('panelTitle').textContent=title;content.replaceChildren();panel.scrollTop=0;
  if(!panel.open)panel.showModal();
  $('close').focus({preventScroll:true});
}
$('close').onclick=()=>panel.close();
panel.onclick=e=>{
  const r=panel.getBoundingClientRect();
  if(e.target===panel&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))panel.close();
};
const group=(...nodes)=>{const a=el('div','actions');a.append(...nodes);return a;};
const primary=(label,fn)=>button(label,'primary',fn);
const secondary=(label,fn)=>button(label,'secondary',fn);
const paragraph=txt=>el('p','',txt);
const line=(txt,value)=>{const a=el('div','titleLine',txt);a.append(el('b','',value));return a;};
function titled(id,amount=true){
  const it=byId.get(id);
  const t=el('span','',it.name);
  t.append(el('small','',(amount?currency(id)+' · ':'')+it.finish));
  return t;
}
function mini(label,name,fn){
  const b=button('','round',fn);b.innerHTML='<i>'+icon(name)+'</i>';titleText(b,label);return b;
}
function openList(where){
  const bag=where==='bag',items=state[where];
  show(bag?'Your bag':'Maybe basket');
  if(bag)content.append(line(money(cost(items))+' of '+money(state.limit),money(balance(state))+' left'));
  else content.append(paragraph('Try these again or move a favorite to your bag. Maybe doesn’t use your budget.'));
  if(!items.length)content.append(paragraph(bag?'Your bag is empty. Try an item, then tap Add to bag.':'No items set aside yet.'));
  const list=el('div','list');
  for(const id of [...items].reverse()){
    const row=el('div','row'),next=bag?'maybe':'bag';
    const chooseBtn=button('','',()=>{panel.close();choose(id);});
    chooseBtn.append(pic(id),titled(id));titleText(chooseBtn,'Try '+byId.get(id).short);
    row.append(chooseBtn,mini(bag?'Move to Maybe':'Add to bag',bag?'Heart':'ShoppingBag',()=>place(id,next)),
      mini('Return '+byId.get(id).short+' to shelf','X',()=>{save(move(state,id,''));feedback('back');openList(where);}));
    list.append(row);
  }
  content.append(list);
  if(bag&&items.length){
    content.append(link('Lay out my bag','primary',kitURL()),paragraph('Open these pieces on the table to arrange them and save a photo.'));
  }
  content.append(group(secondary(bag?'Maybe ('+state.maybe.length+')':'Bag ('+state.bag.length+')',()=>openList(bag?'maybe':'bag')),
    secondary('Edit budget',budget)));
  if(items.length)content.append(button('Return all to shelf','quiet',()=>{save({...state,[where]:[]});panel.close();feedback('back');}));
}
function kitURL(){return 'carry.html?kit='+state.bag.join(',');}
$('summary').onclick=()=>openList('bag');
$('lay').onclick=()=>state.bag.length?openList('bag'):showEmpty();
function showEmpty(){
  show('Build a flat lay');
  content.append(paragraph('Put pieces into your bag to lay them out together and save a photo. You can also start with a collection from the store.'),
    primary('Keep browsing',()=>panel.close()),link('Open the flat lay studio','secondary','carry.html'));
}
function trade(add,limit=state.limit,manual=false){
  const amount=add?byId.get(add).price:0,shortfall=cost(state.bag)+amount-limit;
  show(add?'Make a trade':'Make room in your budget');
  if(add){
    const selected=el('div','row picked');selected.append(pic(add),titled(add));
    content.append(selected);
  }
  const setAside=()=>place(add,'maybe');
  const picks=suggest(state.bag,shortfall);
  if(picks===null){
    content.append(paragraph('This piece costs '+money(amount-limit)+' more than your entire budget. You can keep it in Maybe for free.'),
      primary(bin(state,add)==='maybe'?'Leave in Maybe':'Set aside in Maybe',()=>bin(state,add)==='maybe'?panel.close():setAside()),
      secondary('Edit budget',budget));return;
  }
  const wanted=new Set(manual&&!picks.length&&state.bag.length?[state.bag.at(-1)]:picks);
  content.append(paragraph((shortfall>0?'You need '+money(shortfall)+' more. ':'')+'Choose what to move from your bag to Maybe.'));
  const list=el('div','list'),result=line('Left after trade','');
  const commit=primary(add?'Confirm swap':'Change budget',()=>{
    const next=applyTrade(state,add,[...wanted],limit);
    if(next===state)return;
    save(next);panel.close();feedback('put');pop(one('#bag .crate'));
    toast(add?'Swap complete · '+money(balance(state))+' left':'Budget updated');
  });
  function compute(){
    const next=proposal(state,add,[...wanted],limit),n=balance(next);
    const value=result.querySelector('b');
    value.textContent=n<0?money(-n)+' short':money(n);value.classList.toggle('negative',n<0);
    commit.disabled=n<0||!wanted.size;
  }
  for(const id of state.bag){
    const row=el('label','row'),input=el('input');input.type='checkbox';input.checked=wanted.has(id);
    input.onchange=()=>{if(input.checked)wanted.add(id);else wanted.delete(id);compute();};
    row.append(input,pic(id),titled(id,false),el('b','','+'+currency(id)));list.append(row);
  }
  compute();content.append(list,result,commit);
  if(add&&bin(state,add)!=='maybe')content.append(secondary('Put '+byId.get(add).short+' in Maybe',setAside));
  if(!add)content.append(secondary('Back to budget',budget));
}
function budget(){
  show('Set your budget');
  const input=el('input');input.type='number';input.min=0;input.max=99999;input.inputMode='numeric';input.step=1;input.value=state.limit;
  input.setAttribute('aria-label','Budget in play dollars');
  const chips=el('div','pills');
  for(const n of [150,300,500,1000])chips.append(button(money(n),'',()=>{input.value=n;calc();}));
  const confirm=primary('Set budget',()=>{
    const limit=input.valueAsNumber;
    if(!validBudget(limit))return;
    if(cost(state.bag)>limit){trade(null,limit);return;}
    save({...state,limit});panel.close();feedback('draw');
  });
  const status=paragraph('');
  function calc(){
    const n=input.valueAsNumber,used=cost(state.bag);confirm.disabled=!validBudget(n);
    status.textContent=confirm.disabled?'Enter a whole dollar amount between $0 and $99,999.':
      n<used?'Choose items to set aside before lowering your budget.':money(used)+' in your bag · '+money(n-used)+' left';
    confirm.textContent=n<used?'Choose items to set aside':'Set budget';
  }
  input.oninput=calc;input.onkeydown=e=>{if(e.key==='Enter')confirm.click();};calc();
  content.append(paragraph('This is play money. All prices are for the demo. Nothing is purchased or charged.'),input,chips,status,confirm,
    secondary('View bag',()=>openList('bag')));
  if(state.bag.length||state.maybe.length)content.append(button('Clear both baskets','quiet',()=>{save({...fresh(),limit:state.limit});panel.close();toast('Baskets cleared · Undo to restore');}));
}
$('budget').onclick=budget;
function inspect(){
  const it=current(),id=it.id,where=bin(state,id);
  show(it.name);const img=pic(id);img.className='photo';content.append(img,line(it.finish,currency(id)),paragraph(it.description));
  const row=group();
  if(where!=='maybe')row.append(secondary('Maybe',()=>place(id,'maybe')));
  if(where!=='bag')row.append(primary(fitsNow(state,id)?'Add to bag':'Check budget',()=>place(id,'bag')));
  if(where)row.append(secondary('Put back',()=>place(id,'')));
  content.append(row);
  if(state.bag.length&&where!=='bag'&&fitsNow(state,id))content.append(secondary('Trade for a bag item',()=>trade(id,state.limit,true)));
  if(it.boot)content.append(link('Full boot viewer','secondary','./?boot='+id+'&expand=1&snap=1#boots'));
  content.append(el('p','notice',it.boot?'This is a 3D estimate. Check the boot viewer for reference details.':'This is a miniature made for the demo. Its materials and moving parts are illustrative.'));
}
$('swap').onclick=()=>trade(active,state.limit,true);
$('info').onclick=inspect;
$('help').onclick=()=>{
  show('Play shop');
  content.append(paragraph('Try twelve 3D miniatures with one shared budget. Prices are fictional and no purchases are made.'));
  for(const [key,text] of [['Belt','Tap or pull a piece off the belt. Swipe sideways to scroll. Drag straight to either basket to sort it.'],
    ['Hand','Drag the model to turn it. Pinch, double tap or scroll to zoom. Try the action button for each piece.'],
    ['Basket','Maybe is free. Bag uses your budget. Tap a filled basket to see what’s inside or return a pick.'],
    ['Shuffle','Open a free box for a surprise, or deal three cards. Tap a selected card again to flip it.'],
    ['Hanger','Use the fitting room to see what fits your budget. Pick something over budget to try a trade.']]){
      const row=el('div','helpLine');row.append(html('i','',icon(key)),el('span','',text));content.append(row);
  }
  content.append(secondary('Set budget',budget),group(link('EDC flat lay','quiet','carry.html'),link('Boots','quiet','./#boots'),link('Photo audit','quiet','quality.html')));
};


// The belt has a single world coordinate. When a product exits on the
// left it re-enters on the right with the treads still in phase.
const roll=$('conveyor'),offers=[];
let running=!reduced.matches,offset=0,slot=0,speed=0,lastTime=0,frame=0,holdUntil=0,grip;
function sizes(){
  const width=offers[0]?.offsetWidth||1;
  if(slot)offset=offset/slot*width;
  slot=width;
  $('rubber').style.setProperty('--slat',slot/4+'px');positionBelt();
}
function positionBelt(){
  if(!slot)return;
  const span=slot*offers.length;
  offset=(offset%span+span)%span;
  for(const [i,o] of offers.entries()){
    const x=((i+1)*slot-offset+span)%span-slot;
    o.style.transform='translate3d('+x+'px,0,0)';
  }
  $('rubber').style.backgroundPosition='0 0,'+(-offset)+'px 0';
}
function beltTick(t){
  frame=0;
  if(document.hidden||mode!=='belt'||panel.open||grip)return;
  const dt=Math.min(.05,(t-(lastTime||t))/1000);lastTime=t;
  if(Math.abs(speed)>2){offset+=dt*speed;speed*=Math.exp(-dt*4.7);}
  else if(running&&t>holdUntil)offset+=dt*slot/4.8;
  positionBelt();
  if(running||Math.abs(speed)>2)frame=requestAnimationFrame(beltTick);
}
function runBelt(){
  if(!frame&&mode==='belt'&&!grip){lastTime=0;frame=requestAnimationFrame(beltTick);}
}
function toggleBelt(run){
  running=run;speed=0;
  $('pause').firstElementChild.innerHTML=icon(run?'Pause':'Play');titleText($('pause'),run?'Pause belt':'Start belt');
  runBelt();
}
$('pause').onclick=()=>{toggleBelt(!running);feedback('click');};
document.addEventListener('visibilitychange',runBelt);panel.onclose=runBelt;
function startChoice(node,id,kind,tap){
  node.onclick=e=>{if(e.detail===0)tap();};
  node.onpointerdown=e=>{
    if(grip||e.button!==0||!e.isPrimary)return;
    node.setPointerCapture(e.pointerId);speed=0;
    grip={id,node,kind,pointer:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,lastX:e.clientX,lastT:e.timeStamp};
  };
  node.onpointermove=e=>{
    if(!grip||e.pointerId!==grip.pointer){
      if(kind==='card'&&e.pointerType==='mouse'&&!node.classList.contains('flip')){
        const r=node.getBoundingClientRect(),fx=(e.clientX-r.left)/r.width-.5,fy=(e.clientY-r.top)/r.height-.5;
        node.firstChild.style.transform='rotateY('+fx*23+'deg) rotateX('+(-fy*21)+'deg) translateY(-2%)';
        node.style.setProperty('--glint',(-20+fx*75)+'%');
      }
      return;
    }
    const g=grip,dx=e.clientX-g.x,dy=e.clientY-g.y;
    if(g.move==='slide'&&dy>Math.max(52,Math.abs(dx)*.42)){g.move=null;speed=0;}
    if(!g.move&&Math.hypot(dx,dy)>7){
      g.move=dy<Math.max(52,Math.abs(dx)*.42)&&Math.abs(dx)>Math.abs(dy)*1.85?'slide':'lift';
      if(g.move==='lift'){
        const a=g.ghost=pic(id);a.style.width=a.style.height=Math.min(innerWidth*.29,136)+'px';
        $('flight').append(a);node.style.opacity='.42';feedback('click');
      }
    }
    if(g.move==='slide'&&kind==='belt'){
      const d=g.lastX-e.clientX;
      offset+=d;speed=Math.max(-1650,Math.min(1650,d*1000/Math.max(8,e.timeStamp-g.lastT)));
      positionBelt();
    }else if(g.ghost){
      g.ghost.style.transform='translate('+e.clientX+'px,'+(e.clientY-23)+'px) translate(-50%,-50%) rotate('+Math.max(-17,Math.min(17,dx*.12))+'deg)';
      highlight(e.clientX,e.clientY,id);
    }
    g.lastX=e.clientX;g.lastT=e.timeStamp;
  };
  node.onpointerleave=()=>{if(kind==='card'&&node.firstChild){node.firstChild.style.transform='';node.style.removeProperty('--glint');}};
  node.onpointerup=node.onpointercancel=node.onlostpointercapture=e=>{
    const g=grip;if(!g||e.pointerId!==g.pointer||g.node!==node)return;
    grip=null;node.style.opacity='';g.ghost?.remove();
    if(e.type==='pointerup'){
      const start={x:e.clientX,y:e.clientY};
      if(!g.move)tap();
      else if(g.move==='lift'){
        const where=highlight(start.x,start.y,id);
        if(where)place(id,where,start);
        else if(start.y>g.y+5)choose(id,start);
      }else if(kind==='card'&&Math.abs(start.x-g.x)>32)drawHand();
    }else speed=0;
    highlight();
    if(e.timeStamp-g.lastT>85||!running)speed=0;
    holdUntil=performance.now()+780;runBelt();
  };
}
for(const it of stock){
  const o=button('','offer',noop);o.dataset.id=it.id;
  titleText(o,'Try '+it.short+' · '+currency(it.id));
  o.append(pic(it.id),el('small','',currency(it.id)));
  o.onfocus=()=>{if(!o.matches(':focus-visible'))return;toggleBelt(false);offset=it.index*slot-(roll.clientWidth-slot)/2;positionBelt();};
  startChoice(o,it.id,'belt',()=>choose(it.id,center(o)));
  offers.push(o);roll.append(o);
}
roll.addEventListener('wheel',e=>{
  if(Math.abs(e.deltaX)<Math.abs(e.deltaY)&&!e.shiftKey)return;
  e.preventDefault();offset+=e.deltaX||e.deltaY;holdUntil=performance.now()+800;positionBelt();
},{passive:false});
new ResizeObserver(sizes).observe(roll);
let hand=[],deck=[],seen=[],boxes=[],opened=new Set(),hints=false;
function drawHand(){
  const draw=deal(deck,hand);deck=draw.deck;hand=draw.hand;
  $('hand').replaceChildren();
  for(const id of hand){
    const it=byId.get(id),o=html('button','collect',cardArt(it));
    o.dataset.id=id;o.style.setProperty('--tone',it.tone);o.classList.toggle('current',active===id);
    titleText(o,'Try '+it.short+' · '+currency(id)+'. Tap again to flip.');
    startChoice(o,id,'card',()=>{
      if(active!==id){choose(id,center(o));return;}
      o.onpointerleave();o.classList.toggle('flip');feedback('click');
      titleText(o,o.classList.contains('flip')?it.name+' · '+it.finish+' · '+it.description:'Flip '+it.short);
    });
    $('hand').append(o);
    animate(o,[{transform:'translateX(48%) translateY(-21%) rotateY(150deg) scale(.8)',opacity:.12},{transform:'none',opacity:1}],320+hand.indexOf(id)*75);
  }
  feedback('draw');
}
$('deal').onclick=drawHand;
function boxLabels(){
  const done=opened.size===boxes.length;
  [...one('.cartons').children].forEach((node,i)=>{
    const it=byId.get(boxes[i]),revealed=opened.has(it.id);
    node.lastElementChild.textContent=revealed?currency(it.id):hints?it.family:'';
    titleText(node,revealed?'Try '+it.short:'Open box '+(i+1)+(hints?' · '+it.family:''));
  });
  titleText($('hints'),done?'New boxes':hints?'Hide hints':'Show box hints');
  $('hints').firstElementChild.innerHTML=icon(done?'RefreshCcw':'Bulb');
  $('hints').setAttribute('aria-pressed',String(hints&&!done));
  $('tip').textContent=done?'Refresh for three more free boxes':hints?'Pick a category to reveal a piece':'Tap a box or lift its lid · Free to open';
}
function fillBoxes(){
  if(seen.length===ids.length)seen=[];
  boxes=newBoxes(seen);opened.clear();
  const row=one('.cartons');row.replaceChildren();
  for(const [i,id] of boxes.entries()){
    const node=html('button','parcel',boxArt(i));
    const lid=node.querySelector('.lid');
    function reveal(){
      if(opened.has(id)){choose(id,center(node));return;}
      opened.add(id);seen.push(id);
      node.querySelector('.surprise').append(pic(id));node.classList.add('open');
      feedback('open');confetti(node);choose(id,center(node));boxLabels();
    }
    let initial;
    node.onpointerdown=e=>{if(e.isPrimary&&e.button===0){node.setPointerCapture(e.pointerId);initial=e.clientY;}};
    node.onpointermove=e=>{
      if(initial!=null&&!opened.has(id))lid.style.transform='translateY('+Math.min(0,Math.max(-80,e.clientY-initial))+'px)';
    };
    node.onpointerup=e=>{
      if(initial==null)return;
      const d=e.clientY-initial;initial=null;lid.style.transform='';
      if(d<10)reveal();
    };
    node.onpointercancel=node.onlostpointercapture=()=>{initial=null;lid.style.transform='';};
    node.onclick=e=>{if(!e.detail)reveal();};
    row.append(node);
    animate(node,[{transform:'translateY(-25px)',opacity:.2},{transform:'none',opacity:1}],360+i*80);
  }
  boxLabels();
}
$('hints').onclick=()=>{if(opened.size===boxes.length)fillBoxes();else{hints=!hints;boxLabels();}feedback('click');};
$('edit').onclick=budget;
function rackEdges(){
  const rack=$('clothes');
  $('rackBack').hidden=rack.scrollLeft<3;
  $('rackNext').hidden=rack.scrollLeft+rack.clientWidth>=rack.scrollWidth-3;
}
for(const [btn,dir] of [['rackNext',1],['rackBack',-1]])$(btn).onclick=()=>{
  const rack=$('clothes');
  rack.scrollBy({left:dir*rack.clientWidth*.78,behavior:reduced.matches?'instant':'smooth'});
};
$('clothes').onscroll=rackEdges;
new ResizeObserver(rackEdges).observe($('clothes'));
function shelf(){
  const tabs=$('filters'),rack=$('clothes'),scroll=rack.scrollLeft;
  const opts={all:'All',fits:'Fits budget',maybe:'Maybe ('+state.maybe.length+')',bag:'Bag ('+state.bag.length+')'};
  tabs.replaceChildren();rack.replaceChildren();
  for(const [id,name] of Object.entries(opts)){
    const b=button(name,'',()=>{filter=id;shelf();rack.scrollLeft=0;rackEdges();});
    b.setAttribute('aria-pressed',String(id===filter));tabs.append(b);
  }
  const show=filter==='all'?ids:filter==='fits'?ids.filter(id=>bin(state,id)!=='bag'&&fitsNow(state,id)):state[filter];
  for(const id of show){
    const it=byId.get(id);
    const b=button('','shelfItem',()=>choose(id,center(b)));
    b.dataset.where=bin(state,id);b.classList.toggle('current',active===id);
    titleText(b,'Try '+it.short+' · '+currency(id)+(tagFor(id)?' · '+tagFor(id):''));
    b.append(pic(id),el('b','',it.short),el('small','',currency(id)));rack.append(b);
  }
  if(!show.length){
    const hint=filter==='fits'?'Try a trade from All.':filter==='bag'?'Tap Add to bag on a piece you like.':'Tap Maybe to set a piece aside.';
    rack.append(paragraph(hint));
  }
  rack.scrollLeft=scroll;rackEdges();
  $('tip').textContent=!state.bag.length?'Build a '+money(state.limit)+' kit ·':balance(state)===0?'Exact fit! Try a swap ·':money(balance(state))+' left · Try a trade ·';
}
function route(){
  const next=location.hash.slice(1);
  mode=modes.includes(next)?next:'belt';
  if(panel.open)panel.close();
  document.body.dataset.mode=mode;
  const tips={belt:'Pull an item down to try it · Drag to turn',cards:'Tap to try · Tap again to flip · Swipe to deal'};
  for(const id of modes){
    $(id).hidden=id!==mode;
    const a=one('a[href="#'+id+'"]');
    if(id===mode)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  }
  if(mode==='belt'){sizes();runBelt();}
  if(mode==='cards'&&!hand.length)drawHand();
  if(mode==='box')boxes.length?boxLabels():fillBoxes();
  if(mode==='room')shelf();
  if(tips[mode])$('tip').textContent=tips[mode];
}
window.addEventListener('hashchange',route);
window.addEventListener('keydown',e=>{
  if(panel.open||e.defaultPrevented)return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();reverse();}
  if(e.key==='Escape')toy.reset();
});
toggleBelt(running);route();refresh();toy.show(current());

