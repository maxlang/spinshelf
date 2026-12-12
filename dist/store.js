import {body,grabBody,release,stepBody,place,advance,joint,swapSlots,clamp,zoomAround} from './dynamics.js';
import {renderCase,renderPiece,budPoint,lidPoint} from './earbuds.js';
import {makeRig,renderRig,sliderPoint} from './rig.js';
const $=id=>document.getElementById(id),{sin,cos,abs,PI,min,max,hypot,sign}=Math;
const distance=(p,q)=>hypot(p.x-q.x,p.y-q.y);
const label=(s,compact)=>!compact?s.item.name:!s.item.sample?s.item.name:
  ({pack:'Daypack',audio:'Headphones',buds:'Earbuds',can:'Soma',jar:'Jammy',bottle:'Oro',box:'Oaties',pouch:'Dusk'})[s.item.kind]||s.item.name;
const baseView=()=>({x:0,y:0,z:1});
const related=(a,b)=>Math.atan2(sin(a-b),cos(a-b));
const animated=(s)=>s.item.kind==='buds'||!!s.rig;
const ratioFor=(item)=>({pack:1,audio:.91,buds:.595,bottle:.97,can:.82,box:.9,pouch:.80,jar:.59}[item.kind]??.82);
const shelfYaw={audio:.29,pack:-.16,buds:-.24,box:-.32,can:.09,pouch:.16,bottle:-.06,jar:-.08};
const shelfOrder=['pack','audio','buds','can','pouch','bottle','jar','box'];
const changeIcon=(button,icon,name,label)=>{
  button.removeAttribute('aria-label');
  if(button.dataset.state===name+label && button.textContent===label)return;
  button.dataset.state=name+label;
  const i=document.createElement('i');icon(i,name);button.replaceChildren(i,label);
};
function marker(){
  const dot=document.createElement('span');dot.className='targetDot';$('markers').append(dot);return dot;
}
export function shelfPlan(count,w,h){
  const phone=w<=700;
  const counts=phone?[2,3,3]:[3,5];
  let extra=count-8;
  while(extra>0){
    const k=min(extra,phone?3:4);
    counts.push(k);extra-=k;
  }
  const width=phone?min(w*.964,570):min(w*.825,1380,h*1.82);
  const depth=phone?clamp(h*.043,18,30):clamp(width*.032,25,43);
  const lip=phone?clamp(h*.041,21,26):clamp(h*.041,26,36);
  const start=phone?4:w>960?clamp(h*.087,49,83):29;
  const foot=(phone?20:33)+lip+depth*.55;
  const usable=max(180,h-start-foot);
  const distances=phone?[usable*.368,usable*.315,usable*.317]:[usable*.55,usable*.45];
  let y=start;
  const rows=[],slots=[];
  for(let n=0;n<counts.length && slots.length<count;n++){
    const k=min(counts[n],count-slots.length),H=distances[n]??distances.at(-1);
    y+=H;
    const row={width,depth,lip,x:(w-width)/2,y,n},room=width*(phone?.976:.931);
    rows.push(row);
    for(let j=0;j<k;j++)slots.push({row,x:(w-room)/2+room*(j+.5)/k,w:room/k,y,
      room:H-(n?lip+.68*depth+(phone?12:24):phone?7:17)});
  }
  return {rows,slots,overflow:max(0,y+foot-h)};
}
function fitOnShelf(s,slot){
  const extent=s.item.mesh.extent;
  const pad=s.item.kind==='buds'?1.51:1;
  return min(max(60,slot.room)*ratioFor(s.item),slot.w*.83/extent,slot.room/pad);
}
function wood(row,root){
  const div=document.createElement('div');div.className='shelf';
  const {x,y,width,depth,lip}=row;
  div.style.cssText='left:'+x+'px;right:auto;top:'+(y-depth*.45)+'px;width:'+width+'px;--plank:'+depth+'px;--lip:'+lip+'px;';
  for(const [kind,id] of [['plank','wood'],['fascia','edge']]){
    const el=document.createElement('div'),original=$(id),c=document.createElement('canvas');
    c.width=min(original.width,Math.round(width*1.75));c.height=original.height;
    c.getContext('2d').drawImage(original,0,0,c.width,c.height);
    el.className=kind;el.append(c);div.append(el);
  }
  root.append(div);
}
function nodeFor(parent,name){
  const node=document.createElement('button'),shade=document.createElement('span');
  node.type='button';node.className='stand';node.ariaLabel=name;
  node.innerHTML='<span class="elevation"><canvas></canvas></span>';
  shade.className='shade';shade.ariaHidden='true';parent.append(shade,node);
  return {node,shade,ctx:node.querySelector('canvas').getContext('2d')};
}
function canvasSize(s,w,h,scale){
  const dpr=min(max(devicePixelRatio,1.48),2.15,Math.sqrt(530000/(w*h)));
  const c=s.ctx.canvas;
  const W=max(1,Math.round(w*dpr)),H=max(1,Math.round(h*dpr));
  if(c.width!==W||c.height!==H){c.width=W;c.height=H;s.buffer=null;}
  c.style.width=w+'px';c.style.height=h+'px';s.pixels=scale*dpr;
}
function pixels(s){
  const {ctx}=s;
  if(!s.buffer)s.buffer=ctx.createImageData(ctx.canvas.width,ctx.canvas.height);
  return s.buffer.data;
}
function setFrame(s,w,h,size){
  s.size=size;s.hitW=w;s.hitH=h;
  s.node.style.width=w+'px';s.node.style.height=h+'px';
}
function frame(s,size){
  const {item}=s,{kind,mesh}=item;
  setFrame(s,mesh.extent*size,size,size);
  s.node.dataset.product=kind;
  const w=(kind==='audio'?max(mesh.extent*1.49,1.46):kind==='buds'?1.88:mesh.extent*1.22)*size;
  canvasSize(s,w,size*(kind==='buds'?2.33:kind==='audio'?1.29:1.36),size);
  s.dirty=true;
}
function display(s,b,ground,sw){
  const {node,shade}=s;
  const f=clamp((s.floor-b.y)/max(s.size,1),0,1.1);
  node.style.transform='translate3d('+(b.x-s.hitW/2)+'px,'+(b.y-s.hitH/2)+'px,0) rotate('+b.roll+'rad)';
  node.style.left='0px';node.style.top='0px';
  shade.style.width=sw+'px';shade.style.height=clamp(sw*.134,9,36)+'px';
  shade.style.transform='translate3d('+(b.x-sw/2)+'px,'+(ground-clamp(sw*.134,9,36)/2)+'px,0) scale('+(1+.28*f)+')';
  shade.style.opacity=String(clamp(1-1.17*f,.13,1));
}
function coordinates(s,vec){
  const {b,size}=s,x=vec[0]*size,y=vec[1]*size;
  return {x:b.x+x*cos(b.roll)-y*sin(b.roll),y:b.y+x*sin(b.roll)+y*cos(b.roll)};
}
export function makeStore({icon,paint,getItems,reduced,remember,toast}){
  const root=$('market'),port=$('viewport'),scene=$('camera'),rack=$('shelves'),group=$('shelfItems');
  const points=new Map(),pool=new Map(),dots=[marker(),marker()];
  const hover=document.createElement('div');hover.className='landing';hover.hidden=true;
  let order=[],history=[],slots=[],focus=null,view=baseView(),previous=baseView(),width=0,height=0,overflow=0;
  let grab=null,pinch,raf=0,last=0,spin=false,used=false,ready=false;
  const pieces=[0,1].map(side=>{
    const p={...nodeFor($('parts'),side?'Right earbud':'Left earbud'),side,b:body('bud'),out:false};
    p.node.hidden=p.shade.hidden=true;p.node.dataset.bud=side;
    p.node.onclick=e=>{if(e.detail===0&&focus)putBack(p,true);};
    return p;
  });
  const removed=()=>pieces.map(p=>p.out);
  const announce=msg=>{$('srStatus').textContent=msg;};
  const visible=()=>!root.hidden&&!document.hidden&&ready&&!document.querySelector('dialog[open]');
  function schedule(){if(visible()&&!raf)raf=requestAnimationFrame(loop);}
  function setupItem(item){
    const s={...nodeFor(group,item.name),item,b:body(item.kind),yaw:0,pitch:0,q:joint(),pin:false,angleGoal:null,yawSpeed:0,dirty:true,rig:makeRig(item)};
    s.node.onclick=e=>{if(!e.detail){if(focus)action();else inspect(s);}};
    s.node.onkeydown=e=>{
      if(!focus&&e.shiftKey&&e.key.startsWith('Arrow')){
        e.preventDefault();e.stopPropagation();
        const from=order.indexOf(s),i=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
        let to=from+i;
        if(['ArrowUp','ArrowDown'].includes(e.key)){
          let best=Infinity;
          slots.forEach((a,k)=>{
            if(a.row.n!==s.slot.row.n+i)return;
            if(abs(a.x-s.slot.x)<best){best=abs(a.x-s.slot.x);to=k;}
          });
        }
        trade(from,to);s.node.focus({preventScroll:true});
      }
    };
    return s;
  }
  function defaultOrder(){
    return [...pool.values()].sort((a,b)=>rank(a)-rank(b));
  }
  const rank=s=>s.item.sample?shelfOrder.indexOf(s.item.kind):50;
  function sync(newItems=[]){
    const all=getItems();
    for(const [item,s] of pool)if(!all.includes(item)){
      s.node.remove();s.shade.remove();
      if(focus===s){focus=null;hidePieces();}
      pool.delete(item);
    }
    for(const item of all){
      if(!pool.has(item))pool.set(item,setupItem(item));
      const s=pool.get(item);
      if(s.b.kind!==item.kind||s.rig&&(s.rig.source!==item.mesh||s.rig.mesh.depth!==item.mesh.depth)){
        s.rig=makeRig(item);s.b=body(item.kind);s.q=joint();
      }
    }
    const fresh=all.map(i=>pool.get(i)).filter(s=>!order.includes(s));
    order=order.filter(s=>all.includes(s.item));
    if(!order.length)order=defaultOrder();else order.unshift(...fresh);
    if(newItems.length||fresh.length||history.some(h=>h.length!==order.length))history=[];
    $('undo').disabled=!history.length;
    if(newItems.length){
      if(focus)hidePieces();
      focus=pool.get(newItems[0]);previous=baseView();view=baseView();spin=false;used=false;
    }
  }
  function updateView(){
    view.x=clamp(view.x,-max(0,(width*view.z-width)*.5+width*.06),max(0,(width*view.z-width)*.5+width*.06));
    const floorBound=max(0,(height*view.z-height)*.5+height*.06);
    view.y=clamp(view.y,-floorBound-overflow*view.z,floorBound);
    scene.style.transform='translate3d('+view.x+'px,'+view.y+'px,0) scale('+view.z+')';
    $('fitView').textContent=Math.round(view.z*100)+'%';
    $('minus').disabled=view.z<=.681;$('plus').disabled=view.z>=3.199;
  }
  function zoomTo(factor,pt={x:width/2,y:height/2}){
    view=zoomAround(view,{x:pt.x-width/2,y:pt.y-height/2},factor);updateView();
  }
  function home(){view=baseView();updateView();}
  function setVisible(s,shown){
    s.node.hidden=s.shade.hidden=!shown;
    if(!shown){s.ctx.canvas.width=1;s.ctx.canvas.height=1;s.buffer=null;}
  }
  function initSlot(s,slot,instant=true,airborne=false){
    s.slot=slot;
    const size=fitOnShelf(s,slot);frame(s,size);
    s.floor=slot.y-size*(s.item.kind==='buds'?.506:s.item.views?.502:.515);
    s.ground=slot.y;s.yaw=shelfYaw[s.item.kind]||.1;
    s.angleGoal=null;s.yawSpeed=0;s.pin=false;s.shelfOpen=s.item.kind==='buds';
    if(instant||reduced.matches)place(s.b,slot.x,s.floor);
    else{
      const b=s.b;release(b);
      b.vx=clamp(b.vx,-size*1.55,size*1.55);b.vy=clamp(b.vy,-size*2,size);
      if(!airborne||b.y>s.floor){
        const rise=max(0,b.y-s.floor)+min(48,size*.25);
        b.y=min(s.floor,b.y);b.vy=-Math.sqrt(2*clamp(size*7.9,1160,3490)*min(rise,size*.22));
      }
    }
    s.node.ariaLabel='Explore '+s.item.name;
    s.node.dataset.index=String(order.indexOf(s));s.dirty=true;
  }
  function tags(){
    for(let k=0;k<slots.length;k++){
      const slot=slots[k],s=order[k];
      slot.tag.firstElementChild.textContent=label(s,width<=700);
      slot.tag.classList.toggle('special',animated(s));
      slot.tag.title=s.item.name;
    }
  }
  function overview(){
    const plan=shelfPlan(order.length,width,height);
    slots=plan.slots;overflow=plan.overflow;
    for(const row of plan.rows)wood(row,rack);
    for(let k=0;k<order.length;k++){
      const s=order[k],slot=slots[k],row=slot.row;
      setVisible(s,true);initSlot(s,slot);
      const tag=document.createElement('div');tag.className='location';
      tag.dataset.slot=k;tag.append(document.createElement('span'));
      tag.style.cssText='left:'+slot.x+'px;top:'+(slot.y+row.depth*.55+row.lip*.5)+'px;max-width:'+(slot.w*.94)+'px';
      rack.append(tag);slot.tag=tag;
    }
    tags();rack.append(hover);hover.hidden=true;
  }
  function closeup(){
    overflow=0;
    const s=focus,small=width<=700,kind=s.item.kind;
    const depth=clamp(width*.05,29,60),lip=clamp(width*.03,21,38);
    const ground=height-(depth*.55+lip+(small?18:29)),wide=min(width*(small?1.16:.83),1260);
    wood({x:(width-wide)/2,y:ground,width:wide,depth,lip},rack);
    for(const item of order)setVisible(item,s===item);
    s.tableX=max(0,(width-wide)/2+depth*.25);
    const size=kind==='buds'?min(ground*.54,(width-2*s.tableX)*.351):
      min(ground*(small?.722:.745),width*(kind==='audio'?.74:.8)/s.item.mesh.extent,548);
    frame(s,size);
    s.floor=ground-size*(kind==='buds'?.503:s.item.views?.51:.517);s.ground=ground;
    place(s.b,width/2,s.floor);s.pin=false;s.shelfOpen=false;s.node.ariaLabel='Pick up '+s.item.name;
    for(const p of pieces){
      setFrame(p,size*.55,size*.67,size);canvasSize(p,size*.91,size*.91,size);
      p.floor=ground-size*.17;p.ground=ground;p.returning=p.air=false;
      if(p.out)place(p.b,width/2+(p.side?1:-1)*size*1.07,p.floor);
      p.dirty=true;
    }
    controls();
  }
  function layout(){
    if(root.hidden||!ready)return;
    root.classList.toggle('inspecting',!!focus);
    $('browse').hidden=$('inspectConsole').hidden=!focus;
    $('storeConsole').hidden=!!focus;
    width=port.clientWidth;height=port.clientHeight;
    rack.replaceChildren();
    for(const dot of dots)dot.hidden=true;
    if(focus)closeup();else overview();
    for(const s of focus?[focus]:order)display(s,s.b,s.ground,s.size*s.item.photo.ratio);
    updateView();last=0;schedule();
  }
  function controls(){
    if(!focus)return;
    const s=focus,kind=s.item.kind,open=s.q.goal>.5;
    $('productTitle').textContent=s.item.name;
    $('productTitle').title=s.item.name;
    const act=$('act'),second=$('secondary'),right=$('rightBud');
    second.hidden=false;right.hidden=kind!=='buds';
    const lift=button=>changeIcon(button,icon,s.pin?'Hand':'Grab',s.pin?'Set down':'Pick up');
    let hint='Drag the product to lift it. Swipe the background to turn.';
    if(kind==='pack'&&s.rig){
      changeIcon(act,icon,'MoveHorizontal',open?'Zip up':'Unzip');lift(second);
      hint='Pull the gold zipper. Lift the bag by its handle.';
    }else if(kind==='audio'&&s.rig){
      lift(act);changeIcon(second,icon,open?'UnfoldHorizontal':'FoldHorizontal',open?'Unfold':'Fold cups');
      hint='Move the band sideways. Let go to drop it.';
    }else if(kind==='buds'){
      changeIcon(act,icon,open?'Archive':'PackageOpen',open?'Close lid':'Open case');
      for(const p of pieces){
        const button=p.side?right:second;
        button.hidden=!open;button.ariaLabel=(p.out?'Return ':'Take ')+(p.side?'right':'left')+' earbud';
        const text=(p.out?'Return ':'Take ')+(p.side?'R':'L');
        if(button.textContent!==text)button.textContent=text;
      }
      hint=!open?'Lift the lid or drag the case by its base.':
        pieces.some(p=>p.out)?'Tap a loose bud or drag it back into place.':'Drag an earbud out, or tap one to take it out.';
    }else{
      lift(act);second.hidden=true;
    }
    $('actionHint').textContent=hint;
    $('turn').ariaLabel=$('turn').title=spin?'Stop spinning':'Spin product';
    $('turn').setAttribute('aria-pressed',String(spin));icon($('turn').firstElementChild,spin?'Pause':'Orbit');
    $('turn').disabled=kind==='buds'&&pieces.some(p=>p.out);
  }
  function inspect(s){
    if(!s)return;
    const before=s.node.getBoundingClientRect(),fromShelf=!focus;
    if(fromShelf)previous={...view};
    cancel();hidePieces();focus=s;remember(s.item);
    s.yaw=s.item.kind==='buds'?-.12:0;s.angleGoal=null;s.yawSpeed=0;
    view=baseView();used=false;spin=false;layout();
    if(fromShelf)enter(s,before);
    $('browse').focus({preventScroll:true});
  }
  function enter(s,rect){
    if(reduced.matches||!rect.width||!s.node.animate)return;
    const next=s.node.getBoundingClientRect();
    const dx=rect.left+rect.width/2-next.left-next.width/2,dy=rect.top+rect.height/2-next.top-next.height/2;
    s.node.firstChild.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+(rect.width/next.width)+')'},{transform:'none'}],
      {duration:335,easing:'cubic-bezier(.2,.75,.22,1)'});
  }
  function browse(){
    if(!focus)return;
    const s=focus,before=s.node.getBoundingClientRect();
    cancel();hidePieces();focus=null;spin=false;view=previous;layout();enter(s,before);
    s.node.focus({preventScroll:true});
  }
  function step(dir){
    if(focus)inspect(order[(order.indexOf(focus)+order.length+dir)%order.length]);
  }
  function resetObject(){
    if(!focus)return;
    cancel();hidePieces();focus.q=joint();focus.yaw=focus.yawSpeed=0;focus.angleGoal=null;
    used=spin=false;view=baseView();layout();
  }
  function align(s){
    spin=false;s.yawSpeed=0;
    if(reduced.matches){s.yaw=0;s.angleGoal=null;}else s.angleGoal=0;
    s.dirty=true;
  }
  function lift(s){
    const b=s.b;
    if(s.pin){release(b);s.pin=false;}
    else{
      const high=min(s.size*.355,max(18,s.floor-s.size*(s.item.kind==='buds'?1.052:.524)-7));
      grabBody(b,width*.5,s.floor-high-s.size*.401,0,-s.size*.401);
      if(!reduced.matches){b.omega=1.87;b.vx=.95*s.size;}
      s.pin=true;
    }
    s.dirty=true;used=true;controls();schedule();
  }
  function togglePart(s){
    align(s);s.q.goal=s.q.goal>.5?0:1;
    if(reduced.matches)s.q.p=s.q.goal;
    s.q.v=0;used=true;controls();schedule();
  }
  function action(){
    if(!focus)return;
    if(focus.item.kind==='buds'||focus.rig?.kind==='pack')togglePart(focus);
    else lift(focus);
  }
  function secondary(){
    if(!focus)return;
    if(focus.item.kind==='buds')togglePiece(pieces[0]);
    else if(focus.rig?.kind==='audio')togglePart(focus);
    else lift(focus);
  }
  function setSpin(){
    if(!focus)return;
    spin=!spin;used=true;focus.yawSpeed=0;focus.angleGoal=null;controls();schedule();
  }
  function socketPoint(p){return coordinates(focus,budPoint(focus.yaw,focus.pitch,p.side));}
  function hidePieces(){
    for(const p of pieces){
      p.out=false;p.returning=false;p.node.hidden=p.shade.hidden=true;
      p.buffer=null;p.ctx.canvas.width=p.ctx.canvas.height=1;
    }
  }
  function takeOut(p,direct=false){
    if(!focus||p.out||focus.q.goal<.5)return;
    const s=focus;align(s);used=true;
    p.out=true;p.returning=false;s.dirty=true;s.b.rest=false;
    p.node.hidden=p.shade.hidden=false;
    const pos=socketPoint(p),side=p.side?1:-1;
    place(p.b,pos.x,pos.y);
    p.targetX=clamp(s.b.x+side*s.size*1.07,s.tableX+.32*s.size,width-s.tableX-.32*s.size);
    p.yaw=side*.23;
    p.b.rest=false;
    p.b.vx=(p.targetX-pos.x)*2.95;p.b.vy=-min(.91*s.size,360);
    p.b.omega=side*1.67;p.air=true;
    if(direct){grabBody(p.b,pos.x,pos.y,0,0);p.air=false;}
    if(!direct&&reduced.matches){place(p.b,p.targetX,p.floor);p.air=false;}
    p.dirty=true;controls();schedule();
    announce((side>0?'Right':'Left')+' earbud removed');
  }
  function seat(p){
    p.out=false;p.returning=false;p.node.hidden=p.shade.hidden=true;
    focus.dirty=true;controls();schedule();
    announce((p.side?'Right':'Left')+' earbud returned');
  }
  function putBack(p,instant=false){
    if(!p.out||!focus)return;
    align(focus);focus.q.goal=1;
    if(instant&&reduced.matches){focus.q.p=1;seat(p);return;}
    if(reduced.matches)focus.q.p=1;
    p.returning=true;p.air=false;
    grabBody(p.b,p.b.x,p.b.y,0,0);controls();schedule();
  }
  function togglePiece(p){if(p.out)putBack(p);else takeOut(p);}
  function paintPiece(p,dt){
    const b=p.b,s=focus;
    if(p.returning){
      const socket=socketPoint(p);
      b.grip.x=socket.x;b.grip.y=socket.y-(s.q.p<.8?.33*s.size:0);
      if(s.q.p>.85&&distance(b,socket)<5){seat(p);return;}
    }
    const side=p.side?1:-1;
    if(p.air&&b.floorHits>0&&abs(b.x-p.targetX)<.4)p.air=false;
    const bounds={size:p.size,floor:p.floor,left:s.tableX+p.size*.313,right:width-s.tableX-p.size*.313,
      ceiling:p.size*.309,home:p.air?p.targetX:null,soft:reduced.matches};
    stepBody(b,dt,bounds);
    if(!b.grip&&!p.air&&b.y>s.b.y-.09*s.size&&abs(b.x-s.b.x)<s.size*1.048&&s.b.y>s.floor-.19*s.size){
      const other=pieces[1-p.side];
      let dir=sign(b.x-s.b.x)||side;
      if(other.out&&!other.b.grip&&sign(other.b.x-s.b.x)===dir)dir=side;
      b.x=clamp(s.b.x+dir*s.size*1.056,bounds.left,bounds.right);b.vx=dir*abs(b.vx)*.45;
    }
    const goal=b.grip?side*.34:-side*.97;
    const target=b.grip?0:side*1.14;
    p.yaw+=(goal-p.yaw)*(1-Math.exp(-dt*9));
    p.roll=(p.roll||0)+(target-(p.roll||0))*(1-Math.exp(-dt*10));
    if(p.dirty||p.lastYaw===undefined||abs(p.lastYaw-p.yaw)+abs(p.lastRoll-p.roll)>.002){
      renderPiece(pixels(p),p.ctx.canvas.width,p.ctx.canvas.height,p.pixels,p.side,p.yaw,.13,p.roll);
      p.ctx.putImageData(p.buffer,0,0);p.dirty=false;p.lastYaw=p.yaw;p.lastRoll=p.roll;
    }
    display(p,b,p.ground,p.size*.42);
    return !b.rest||abs(p.roll-target)>.002||abs(p.yaw-goal)>.002;
  }
  function paintItem(s){
    const {item,ctx,rig,yaw,pitch,b,q,pixels:size}=s;
    const {width:w,height:h}=ctx.canvas;
    if(item.kind==='buds'){
      renderCase(pixels(s),w,h,size,yaw,pitch,s.shelfOpen?.93:q.p,s.shelfOpen?[false,false]:removed());
      ctx.putImageData(s.buffer,0,0);
    }else if(rig){
      renderRig(rig,b,q.p,w,h,yaw,pitch,size,pixels(s));
      ctx.putImageData(s.buffer,0,0);
    }else paint(item,ctx,yaw,pitch,size);
    s.dirty=false;
  }
  function updateItem(s,dt){
    const {b,q,item,size,slot}=s,selected=focus===s,held=!!b.grip;
    const isCase=item.kind==='buds',isPack=s.rig?.kind==='pack';
    const progress=advance(q,dt,isCase?138:125,isCase?16:20);
    if(progress||q.p!==s.drawnQ){s.dirty=true;s.drawnQ=q.p;}
    const sw=size*item.photo.ratio;
    const loose=selected&&isCase&&pieces.some(p=>p.out);
    const bound=selected?min(width*.49,s.tableX+(isCase?.795:item.mesh.extent*.49)*size):0;
    const top=selected?(isCase?.51+.45*q.p:.51)*size:0;
    const airborne=held&&!selected;
    const lim={size,floor:airborne?height:s.floor,left:bound,right:width-bound,
      ceiling:top,home:held?null:selected?(loose?width/2:null):slot.x,soft:reduced.matches};
    const was=!b.rest;
    const moving=stepBody(b,dt,lim);
    if(was&&s.rig){
      const key=[b.cups[0].p,b.cups[1].p,b.twist.p,b.cord.p].map(n=>Math.round(n*305)).join(',');
      if(key!==s.pose){s.dirty=true;s.pose=key;}
    }
    let rotation=false;
    if(selected&&grab?.type!=='rotate'){
      if(s.angleGoal!==null){
        const d=related(s.angleGoal,s.yaw);
        if(abs(d)<.002){s.yaw=s.angleGoal;s.angleGoal=null;}
        else s.yaw+=d*(1-Math.exp(-13*dt));
        rotation=true;
      }else if(abs(s.yawSpeed)>.018){
        s.yaw+=s.yawSpeed*dt;s.yawSpeed*=Math.exp(-4.15*dt);rotation=true;
      }else if(spin){s.yaw+=dt*.79;rotation=true;}
    }
    s.pitch=isCase?(s.shelfOpen?.212:.157+.167*q.p):isPack?.025+.105*q.p:item.views?.025:.067;
    if(s.dirty||rotation)paintItem(s);
    if(airborne){
      display(s,b,b.y+.55*size,sw);
      s.shade.style.opacity='.09';
    }else display(s,b,s.ground,sw);
    return moving||rotation||progress;
  }
  function cues(){
    for(const d of dots)d.hidden=true;
    if(!focus||used||grab||spin||abs(related(0,focus.yaw))>.63)return;
    const s=focus;
    let target;
    if(s.rig?.kind==='pack')target=sliderPoint(s.rig,s.yaw,s.pitch,s.q.p);
    else if(s.rig?.kind==='audio')target=[0,-.445,0];
    else if(s.item.kind==='buds')target=lidPoint(s.yaw,s.pitch,s.q.p);
    if(target){
      const a=coordinates(s,target);
      dots[0].style.left=a.x+'px';dots[0].style.top=a.y+'px';dots[0].hidden=false;
    }
  }
  function loop(now){
    raf=0;
    if(!visible()){last=0;return;}
    const dt=last?min(.063,(now-last)/1000):1/60;last=now;
    let run=false;
    if(!focus&&grab?.type==='move'&&grab.last&&view.z>=1){
      const pt=grab.last,before={...view};
      const edge=(v,max)=>v<25?1:v>max-25?-1:0;
      view.x+=edge(pt.x,width)*dt*245;view.y+=edge(pt.y,height)*dt*245;
      if(view.x!==before.x||view.y!==before.y){
        updateView();moveGrip(grab,local(pt));
      }
    }
    if(focus){
      run=updateItem(focus,dt);
      for(const p of pieces)if(p.out)run=paintPiece(p,dt)||run;
      cues();
    }else{
      for(const s of order)if(s.dirty||!s.b.rest||s.q.goal!==s.q.p||s.q.v!==0)run=updateItem(s,dt)||run;
    }
    if(run)schedule();else last=0;
  }
  function closest(point){
    let best=Infinity,index=0;
    slots.forEach((slot,k)=>{
      const d=hypot(point.x-slot.x,1.35*(point.y-slot.y+slot.room*.405));
      if(d<best){best=d;index=k;}
    });
    return index;
  }
  function landing(at){
    hover.hidden=at<0;
    slots.forEach(({tag},k)=>tag.classList.toggle('active',k===at));
    if(at<0)return;
    const slot=slots[at],w=slot.w*.94,h=slot.room*.99;
    hover.style.cssText='width:'+w+'px;height:'+h+'px;left:'+slot.x+'px;top:'+(slot.y-h/2)+'px';
  }
  function rememberOrder(){
    history.push(order.slice());if(history.length>30)history.shift();
    $('undo').disabled=false;
  }
  function changeOrder(newOrder,carried=null){
    order=newOrder;
    for(let k=0;k<order.length;k++){
      const s=order[k];
      if(s.slot!==slots[k]||s===carried){
        const old=s.node.getBoundingClientRect();
        initSlot(s,slots[k],false,s===carried);
        if(s!==carried){
          place(s.b,s.slot.x,s.floor);display(s,s.b,s.ground,s.size*s.item.photo.ratio);
          enter(s,old);
        }
      }
    }
    tags();landing(-1);schedule();
  }
  function trade(a,b){
    if(a<0||a>=order.length||b<0||b>=order.length)return;
    if(a!==b)rememberOrder();
    const s=order[a];changeOrder(swapSlots(order,a,b),s);
    announce(s.item.name+' is on shelf '+(slots[b].row.n+1));
  }
  function shuffle(){
    if(focus||!ready)return;
    const next=order.slice();
    for(let j=next.length-1;j>0;j--){
      const k=Math.floor(Math.random()*(j+1));[next[j],next[k]]=[next[k],next[j]];
    }
    if(next.every((s,i)=>s===order[i]))next.push(next.shift());
    rememberOrder();changeOrder(next);announce('Products shuffled');
  }
  function undo(){
    if(!history.length||focus)return;
    changeOrder(history.pop());$('undo').disabled=!history.length;announce('Last move undone');
  }
  function resetStore(){
    if(focus||!ready)return;
    cancel();home();const original=defaultOrder();
    if(!original.every((s,i)=>s===order[i]))rememberOrder();
    for(const s of order){s.q=joint();s.dirty=true;}
    changeOrder(original);layout();announce('Store reset');
  }
  function page(e){const r=port.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
  function local(a){return {x:width/2+(a.x-width/2-view.x)/view.z,y:height/2+(a.y-height/2-view.y)/view.z};}
  function cancel(){
    clearTimeout(grab?.timer);
    if(grab?.s){
      grab.s.node.classList.remove('carried');release(grab.s.b);grab.s.pin=false;
      if(!focus&&grab.s.slot){place(grab.s.b,grab.s.slot.x,grab.s.floor);grab.s.dirty=true;landing(-1);}
    }
    if(grab?.p){grab.p.returning=false;release(grab.p.b);}
    grab=null;pinch=null;root.classList.remove('dragging');schedule();
  }
  function hitZone(point,s,target){
    if(!s)return 'background';
    const r=distance(point,s.b),k=s.item.kind,size=s.size;
    const front=abs(related(s.yaw,0))<.84;
    if(k==='buds'){
      if(front&&s.q.p>.48){
        for(const p of pieces)if(!p.out&&distance(point,socketPoint(p))<max(22,size*.238))return 'bud'+p.side;
      }
      const lid=coordinates(s,lidPoint(s.yaw,s.pitch,s.q.p));
      if(abs(point.x-lid.x)<size*.70 && abs(point.y-lid.y)<max(size*(s.q.p>.5?.275:.221),22))return 'lid';
    }
    if(s.rig?.kind==='pack'&&front){
      const a=coordinates(s,sliderPoint(s.rig,s.yaw,s.pitch,s.q.p));
      if(abs(point.x-a.x)<max(24,size*.082)&&point.y-a.y>-max(23,size*.07)&&point.y-a.y<max(37,size*.165))return 'zip';
      const start=coordinates(s,sliderPoint(s.rig,s.yaw,s.pitch,0)),end=coordinates(s,sliderPoint(s.rig,s.yaw,s.pitch,1));
      if(point.x>start.x&&point.x<end.x&&abs(point.y-a.y)<max(size*.057,18))return 'zip';
    }
    if(s.rig?.kind==='audio'&&front&&abs(point.x-s.b.x)<size*.2&&point.y<s.b.y-size*.29)return 'handle';
    return target===s.node||r<.34*size?'product':'background';
  }
  function down(e){
    if(!ready||e.button!==0||document.querySelector('dialog[open]'))return;
    const target=e.target.closest('.stand'),label=e.target.closest('[data-slot]'),a=page(e);
    e.preventDefault();points.set(e.pointerId,a);
    port.setPointerCapture(e.pointerId);
    if(points.size>1){
      cancel();
      const [p,r]=[...points.values()],center={x:(p.x+r.x)/2,y:(p.y+r.y)/2};
      pinch={dist:max(10,distance(p,r)),center,start:{...view}};return;
    }
    const pos=local(a),p=target?.dataset.bud!==undefined?pieces[+target.dataset.bud]:null;
    const s=focus||(label?order[+label.dataset.slot]:order.find(s=>s.node===target));
    const zone=p?'loose':focus?hitZone(pos,s,target):s?'product':'background';
    grab={type:'wait',s,p,id:e.pointerId,zone,a,pos,prev:pos,yaw:s?.yaw,origin:{...view},t:e.timeStamp,
      initial:s?.q.p||0,dx:s?pos.x-s.b.x:0,dy:s?pos.y-s.b.y:0};
    if(s&&zone!=='background'){
      s.yawSpeed=0;s.angleGoal=null;
      if(focus){spin=false;controls();}
    }
    if(zone==='handle'||(s&&!focus))grab.timer=setTimeout(()=>{
      if(grab?.id===e.pointerId&&grab.type==='wait'){
        startMotion(grab,pos);schedule();
      }
    },205);
  }
  function startMotion(g,p){
    const {s,zone}=g;
    clearTimeout(g.timer);
    root.classList.add('dragging');
    if(focus){used=true;spin=false;controls();}
    if(zone==='background'){
      g.type=focus&&view.z<=1.04?'rotate':'pan';
      if(focus)focus.angleGoal=null;
    }else if(zone==='zip'||zone==='lid'){
      g.type=zone;s.q.v=0;
    }else if(zone.startsWith('bud')||zone==='loose'){
      if(!g.p){g.p=pieces[+zone.at(-1)];takeOut(g.p,true);}
      g.type='piece';g.p.air=false;g.p.returning=false;
      grabBody(g.p.b,p.x,p.y,0,0);
    }else if(s){
      g.type='move';s.pin=false;s.node.classList.add('carried');
      const dx=clamp(g.dx,-s.size*.33,s.size*.33);
      grabBody(s.b,p.x,p.y,dx,clamp(g.dy,-s.size*.5,s.size*.45));
      if(focus)controls();
      moveGrip(g,p);
    }
  }
  function moveGrip(g,p){
    const {s}=g;
    if(!s?.b.grip)return;
    s.b.grip.x=p.x;s.b.grip.y=p.y-(focus?0:13);
    if(!focus){
      const at=closest(p);
      if(g.to!==at){landing(at);g.to=at;}
    }
  }
  function movePoint(e){
    if(!points.has(e.pointerId))return;
    const a=page(e);points.set(e.pointerId,a);
    if(pinch&&points.size>=2){
      const [p,r]=[...points.values()];
      const {center,start,dist}=pinch;
      view=zoomAround(start,{x:center.x-width/2,y:center.y-height/2},start.z*distance(p,r)/dist);
      view.x+=(p.x+r.x)/2-center.x;view.y+=(p.y+r.y)/2-center.y;updateView();return;
    }
    const g=grab;if(!g||e.pointerId!==g.id)return;
    const p=local(a);g.last=a;
    if(g.type==='wait'){
      if(distance(a,g.a)<5)return;
      startMotion(g,p);
    }
    const {s}=g;
    if(g.type==='pan'){
      view.x=g.origin.x+a.x-g.a.x;view.y=g.origin.y+a.y-g.a.y;updateView();
    }else if(g.type==='rotate'){
      const scale=PI/max(111,min(s.size,400));
      s.yaw=g.yaw+(p.x-g.pos.x)*scale;
      s.yawSpeed=clamp((p.x-g.prev.x)*scale*1000/max(10,e.timeStamp-g.t),-10,10);
      s.dirty=true;
    }else if(g.type==='piece'){
      g.p.b.grip.x=p.x;g.p.b.grip.y=p.y;
    }else if(g.type==='move')moveGrip(g,p);
    else if(g.type==='zip'||g.type==='lid'){
      let value;
      if(g.type==='lid')value=g.initial-(p.y-g.pos.y)/max(54,s.size*.53);
      else{
        const l=coordinates(s,sliderPoint(s.rig,s.yaw,s.pitch,0)),r=coordinates(s,sliderPoint(s.rig,s.yaw,s.pitch,1));
        value=((p.x-l.x)*(r.x-l.x)+(p.y-l.y)*(r.y-l.y))/max(1,distance(l,r)**2);
      }
      s.q.p=s.q.goal=clamp(value,0,1);s.dirty=true;
    }
    g.prev=p;g.t=e.timeStamp;schedule();
  }
  function end(e){
    points.delete(e.pointerId);
    if(points.size<2)pinch=null;
    const g=grab;if(!g||g.id!==e.pointerId)return;
    if(e.type!=='pointerup'){clearTimeout(g.timer);cancel();return;}
    const {s,p,zone}=g,at=local(page(e));
    clearTimeout(g.timer);grab=null;root.classList.remove('dragging');
    if(g.type==='wait'){
      if(!focus){if(s)inspect(s);return;}
      if(zone==='zip'||zone==='lid')togglePart(s);
      else if(zone.startsWith('bud'))togglePiece(pieces[+zone.at(-1)]);
      else if(zone==='loose')putBack(p);
      else if(zone==='product'||zone==='handle')lift(s);
      else if(zone==='background'&&view.z!==1)home();
    }else if(g.type==='move'){
      s.node.classList.remove('carried');release(s.b);
      if(!focus)trade(order.indexOf(s),closest(at));
      else{
        s.b.vx=clamp(s.b.vx,-s.size*2,s.size*2);
        s.b.vy=clamp(s.b.vy,-s.size*2,s.size*2);
      }
    }else if(g.type==='piece'){
      if(distance(at,socketPoint(p))<max(30,s.size*.24))putBack(p);
      else{
        release(p.b);
        p.b.vx=clamp(p.b.vx,-s.size*2,s.size*2);p.b.vy=clamp(p.b.vy,-s.size*2,s.size*2);
      }
    }else if(g.type==='lid'||g.type==='zip'){
      const q=s.q;
      q.goal=g.type==='lid'?+(q.p>=.47):q.p<.08?0:q.p>.91?1:q.p;
      if(reduced.matches)q.p=q.goal;
      controls();
    }else if(g.type==='rotate'&&(reduced.matches||e.timeStamp-g.t>100))s.yawSpeed=0;
    schedule();
  }
  port.addEventListener('pointerdown',down);
  port.addEventListener('pointermove',movePoint);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])port.addEventListener(type,end);
  port.addEventListener('contextmenu',e=>e.preventDefault());
  port.addEventListener('wheel',e=>{
    e.preventDefault();
    if(overflow>0&&!e.ctrlKey&&!e.metaKey&&abs(e.deltaY)>0){
      view.y-=e.deltaY*(e.deltaMode?18:1);updateView();return;
    }
    zoomTo(view.z*Math.exp(-clamp(e.deltaY*(e.deltaMode?18:1),-130,130)*.0026),page(e));
  },{passive:false});
  $('plus').onclick=()=>zoomTo(view.z*1.25);
  $('minus').onclick=()=>zoomTo(view.z/1.25);
  $('fitView').onclick=$('fullView').onclick=home;
  $('act').onclick=action;$('secondary').onclick=secondary;
  $('rightBud').onclick=()=>togglePiece(pieces[1]);
  $('shuffle').onclick=shuffle;$('undo').onclick=undo;$('resetStore').onclick=resetStore;
  $('turn').onclick=setSpin;$('resetObject').onclick=resetObject;
  $('backOne').onclick=()=>step(-1);$('forwardOne').onclick=()=>step(1);
  $('browse').onclick=browse;
  document.addEventListener('keydown',e=>{
    if(!visible()||e.target.closest('input,textarea,select,dialog')||e.defaultPrevented)return;
    if(e.key==='Escape'){if(grab)cancel();else if(focus)browse();else home();return;}
    if(e.ctrlKey||e.metaKey){if(!focus&&e.key==='z'){e.preventDefault();undo();}return;}
    if(e.key==='+'||e.key==='=')zoomTo(view.z*1.25);
    if(e.key==='-')zoomTo(view.z/1.25);
    if(e.key==='0')home();
    if(focus&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
      const dir=e.key==='ArrowRight'?1:-1;e.preventDefault();
      if(e.shiftKey){spin=false;focus.angleGoal=null;focus.yaw+=dir*PI/12;focus.dirty=true;used=true;controls();schedule();}
      else step(dir);
    }
  });
  window.addEventListener('blur',()=>{if(grab)cancel();points.clear();});
  document.addEventListener('visibilitychange',()=>{last=0;schedule();});
  document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',schedule));
  const resize=new ResizeObserver(()=>{
    if(!root.hidden&&ready&&(width!==port.clientWidth||height!==port.clientHeight)){
      cancel();layout();
    }
  });
  resize.observe(port);
  function show(newItems=[]){
    const wasVisible=!root.hidden&&ready;
    root.hidden=false;ready=true;root.classList.add('ready');$('storeLoading').hidden=true;
    $('market').querySelector('.shopGrain').style.backgroundImage=document.querySelector('#studio .wallTexture').style.backgroundImage;
    sync(newItems);
    if(wasVisible&&focus&&!newItems.length)browse();
    else if(!wasVisible&&!newItems.length){focus=null;view=previous=baseView();hidePieces();}
    layout();schedule();
  }
  function hide(){
    cancel();points.clear();spin=false;root.hidden=true;
    for(const s of pool.values()){s.buffer=null;s.ctx.canvas.width=s.ctx.canvas.height=1;}
    hidePieces();focus=null;
  }
  function clear(){
    hide();for(const s of pool.values()){s.node.remove();s.shade.remove();}
    pool.clear();history=[];order=[];
  }
  return {show,hide,clear,sync,layout,visible:()=>!root.hidden};
}
