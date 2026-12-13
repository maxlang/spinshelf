import {BAY,WIDTH,HEIGHT,SLOTS,bound,bayCount,windowBays,slotOf} from './aisle-plan.js?v=7';
import {createCanvasAisle} from './aisle-canvas.js?v=21';
import {stopAt,beginSwipe,trackSwipe,destination} from './wayfinding.js';
export * from './aisle-plan.js?v=7';
const make=(tag,cls,text)=>{
  const x=document.createElement(tag);x.className=cls;
  if(text!=null)x.textContent=text;
  return x;
};
const el=id=>document.getElementById(id),deg=Math.PI/180;
const reduced=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
export function createAisle(options){
  const {photo,select,hold,badge,metric,caption,visible,mini}=options;
  const view=el('hall'),world=el('world'),rail=el('distance'),heading=el('bayName');
  const panels=new Map(),ids=new Map();
  let slots=[],pos=-.60*BAY,goal=pos,yaw=0,angle=0,zoom=1,frame=0,last=0,active=false;
  let swipe=null,buttons=null,repeat=0;
  let here=stopAt(0,0,0),trip=null,progress=null,wheelEnd=0;
  const hint=document.querySelector('.dragTip b'),second=document.querySelector('.dragTip span');
  const getMax=()=>Math.max(0,bayCount(slots.length)-1);
  const light=options.compact?createCanvasAisle(world,options,schedule,(i,side)=>{
    if(trip?.axis)return;
    if(side)go(stopAt(i,side,slots.length));
    else if(!here.face)advance(1);
  }):null;
  const plane=(cls,x,y,z,ry=0,rx=0)=>{
    const o=make('div',cls);
    o.style.transform='translate3d('+x+'px,'+y+'px,'+(-z)+'px) rotateY('+ry+'deg) rotateX('+rx+'deg)';
    return o;
  };
  function surface(){
    const w=view.clientWidth,h=view.clientHeight;
    if(light){
      try{light.draw(w,h,pos,yaw,zoom,goal!==pos||angle!==yaw);}
      catch(err){options.unavailable(err);}
      return;
    }
    const side=Math.sin(yaw)**4;
    const distance=(Math.min(w*.89,h*.98)*(1-side)+Math.min(w*.688,h*.68)*side)*zoom;
    // Set the camera's focal length in CSS pixels, then translate the eye
    // onto the perspective origin before applying the yaw and dolly.
    view.style.perspective=distance+'px';
    world.style.transform='translateZ('+distance+'px) rotateY('+yaw+'rad) translate3d(0,-530px,'+pos+'px)';
  }
  // Far cabinets share a single downsampled texture instead of hundreds
  // of 3D layers. Each near cabinet uses one plane for its products,
  // another for labels and real horizontal faces for the shelves.
  const farSet=new Map();
  function farSkin(){
    const c=document.createElement('canvas');c.width=276;c.height=312;
    const ctx=c.getContext('2d');
    ctx.scale(.3,.3);ctx.fillStyle='#b88758';ctx.fillRect(0,0,920,1040);
    ctx.fillStyle='#204940';ctx.fillRect(6,12,908,96);
    ctx.fillStyle='#ffeac5';ctx.font='bold 39px DM, sans-serif';
    ctx.fillText('Spinshelf',36,75);
    for(let j=0;j<4;j++){
      const base=298+188*j,light=ctx.createLinearGradient(0,base-158,0,base);
      light.addColorStop(0,'#bb976b');light.addColorStop(.21,'#fff3d5');light.addColorStop(1,'#d0baa2');
      ctx.fillStyle=light;ctx.fillRect(18,base-164,884,164);
      for(let k=0;k<4;k++){
        const x=43+211*k;
        if(!slots[0]?.r.temporary&&slots.length){
          const sprite=mini(slots[(j*4+k)%slots.length].r);
          const w=Math.min(166,120*sprite.width/sprite.height),h=w*sprite.height/sprite.width;
          ctx.drawImage(sprite,x+100-w/2,base-h-3,w,h);
        }else{
          ctx.fillStyle='#876551';ctx.fillRect(x+14,base-68,161,65);
          ctx.fillStyle='#bf9776';ctx.fillRect(x+11,base-73,167,11);
        }
        ctx.fillStyle='#fff7ec';ctx.fillRect(x+12,base+3,176,23);
      }
    }
    world.style.setProperty('--far','url("'+c.toDataURL('image/jpeg',.85)+'")');
  }
  function backdrop(n){
    farSet.clear();farSkin();
    // These are small repeated surfaces. A wall remains behind every
    // shelf even if the device drops a compositor layer during a jump.
    for(let i=0;i<n;i++){
      const z=i*BAY;
      const far=[];
      for(const side of [-1,1]){
        const panel=plane('farPanel',side*WIDTH/2,HEIGHT/2,z,side>0?-90:90);
        panel.dataset.bay=String(i+1);
        panel.onclick=()=>{if(!swipe&&Math.abs(goal-z)>BAY){move(z);turn(side*Math.PI/2);}};
        far.push(panel);world.append(panel);
      }
      farSet.set(i,far);
      world.append(plane('ground',0,HEIGHT,z,0,90),plane('roof',0,0,z,0,90));
    }
  }
  function createPanel(i){
    const list=[];
    function add(x){list.push(x);world.append(x);return x;}
    const z=i*BAY;
    for(const far of farSet.get(i))far.hidden=true;
    for(const side of [-1,1]){
      const p=add(plane('cabinet',side*WIDTH/2,HEIGHT/2,z,side>0?-90:90));
      const shell=make('div','liner'),shoes=make('div','productPlane'),cards=make('div','labelPlane');
      p.append(shell,shoes,cards);
      const labels=new Set();
      const sign=make('div','baySign');
      sign.append(make('strong','',String(i+1).padStart(2,'0')+(side<0?'L':'R')));
      const text=make('span');sign.append(text);p.append(sign);
      for(let row=0;row<4;row++){
        const band=make('div','railBoard');
        const y=298+row*188;
        band.style.top=y+'px';
        band.append(make('div','shelfTop'),make('div','shelfEdge'),make('div','shelfBottom'));
        p.append(band);
      }
      const start=i*SLOTS,end=Math.min(slots.length,start+SLOTS);
      for(let j=start;j<end;j++){
        const at=slotOf(j,slots.length);
        if(at.side!==side)continue;
        const {r,family}=slots[j];
        labels.add(family);
        const left=41+at.col*211;
        const base=298+at.row*188;
        const b=make('button','aisleBoot');
        b.type='button';b.dataset.index=j;b.dataset.boot=r.id;b.tabIndex=-1;
        b.style.cssText='left:'+left+'px;top:'+(base-151)+'px;';
        const img=make('img','displayPair');
        img.alt='';img.draggable=false;
        const tag=make('div','priceRail');
        tag.dataset.boot=r.id;
        tag.style.cssText='left:'+left+'px;top:'+(base+3)+'px;';
        tag.append(make('span','',r.name),make('b','',metric(r)));
        if(r.id==='black'&&!r.temporary)b.classList.add('leathers');
        const pin=make('span','aisleStamp');
        b.append(make('span','cast'),img,pin);
        shoes.append(b);cards.append(tag);
        ids.set(j,{b,r,img,pin,tag});
        b.ariaLabel=r.name+(r.id==='black'?' · Three leathers':'')+' · '+caption(r);
        b.onclick=e=>{if(e.detail===0)select(r,j);};
        tag.onpointerdown=e=>b.onpointerdown(e);
        b.onpointerdown=e=>{
          if(!e.isPrimary||e.button!==0||swipe)return;
          if(!img.complete||!img.naturalWidth){
            if(r.temporary){e.stopPropagation();select(r,j);}return;
          }
          const m=img.getBoundingClientRect();
          const width=bound(m.width,68,186),height=width*img.naturalHeight/img.naturalWidth;
          const rect={x:m.x+m.width/2-width/2,y:m.y+m.height/2-height/2,width,height};
          if(hold(r,{source:img,rect,canvas:b,index:j},e))e.stopPropagation();
        };
        const src=photo(r,i);
        if(src)img.src=src;
        else img.classList.add(src===null?'failed':'waiting');
      }
      text.textContent=labels.size===1?[...labels][0]:labels.size>1?[...labels].slice(0,2).join('  /  '):'Spinshelf';
      p.append(make('div','cabinetBase'));
    }
    panels.set(i,list);
  }
  function refresh(){
    if(light)return light.refresh();
    for(const {r,pin,b} of ids.values()){
      const saved=badge(r);
      pin.hidden=!saved;
      if(saved){
        pin.className='aisleStamp '+saved.id;
        pin.textContent=saved.id==='wish'?'♥':saved.id==='maybe'?'✓':'✦';
      }
      b.title=r.name+(saved?' · '+saved.title:'');
    }
  }
  function prune(){
    const keep=new Set(windowBays(slots.length,pos,yaw));
    let modified=false;
    for(const [i,list] of panels)if(!keep.has(i)){
      for(const x of list)x.remove();panels.delete(i);
      for(const far of farSet.get(i))far.hidden=false;
      for(let k=0;k<SLOTS;k++)ids.delete(i*SLOTS+k);modified=true;
    }
    for(const i of keep)if(!panels.has(i)){createPanel(i);modified=true;}
    if(modified){lastState='';refresh();visible([...ids.values()].map(x=>x.r));}
  }
  let lastState='';
  function front(){
    const which=light?here.bay:bound(Math.round(pos/BAY),0,getMax());
    const state=light?[which,here.face,here.right,!!trip?.axis,getMax()].join():[which,Math.sign(Math.sin(yaw)),Math.abs(Math.sin(yaw))<.5,angle,goal<1,goal>=getMax()*BAY-1].join();
    if(state===lastState)return;
    lastState=state;
    if(light){
      const more=which<getMax();
      hint.textContent=here.face?(slots[0]?.r.temporary?'Tap an item to inspect':'Tap a boot to inspect'):'Tap a shelf to turn';
      second.textContent=here.face?'Drag to swap or save':more?'Swipe up to walk':which?'Swipe down to go back':'Swipe to turn';
      el('walkNav').classList.toggle('singleBay',getMax()===0);
      el('floorNext').hidden=!!here.face||!more||!!trip?.axis;
    }
    heading.textContent='Bay '+(which+1)+' / '+(getMax()+1);
    rail.value=String(which+1);
    rail.setAttribute('aria-valuetext',heading.textContent);
    el('walkNext').disabled=light?which===getMax():goal>=getMax()*BAY-1;
    el('walkPrev').disabled=light?which===0:goal<=-.60*BAY+1||(goal<=0&&Math.abs(Math.sin(angle))>.85);
    for(const b of buttons){
      b.disabled=!!light&&!here.right&&b.dataset.face==='90';
      const delta=(light?here.yaw:angle)-Number(b.dataset.face)*deg;
      b.setAttribute('aria-pressed',String(Math.cos(delta)>.92));
    }
    for(const [i,{b}] of ids){
      const here=slotOf(i,slots.length);
      const on=here.bay===which&&(Math.abs(Math.sin(yaw))<.5||Math.sign(Math.sin(yaw))===here.side);
      b.tabIndex=on?0:-1;
    }
  }
  function draw(t){
    frame=0;if(!active)return;
    const dt=last?bound((t-last)/1000,.001,.07):1/60;last=t;
    const rate=reduced()?1:1-Math.exp(-(trip?.axis?34:light?17:13)*dt);
    pos+=(goal-pos)*rate;yaw+=(angle-yaw)*rate;
    if(Math.abs(pos-goal)<.32)pos=goal;
    if(Math.abs(yaw-angle)<.001)yaw=angle;
    surface();if(!light)prune();front();
    if(goal!==pos||angle!==yaw)schedule();else last=0;
  }
  function schedule(){if(active&&!frame)frame=requestAnimationFrame(draw);}
  function go(next,instant=false){
    trip=progress=null;here=next;
    goal=next.pos;angle=next.yaw;
    if(instant||Math.abs(goal-pos)>BAY*2.4)pos=goal;
    if(instant)yaw=angle;
    schedule();
  }
  function move(v){
    if(!active)return;
    const start=Math.abs(Math.sin(angle))>.85?0:-.60*BAY;
    lastState='';goal=bound(v,start,getMax()*BAY);
    if(Math.abs(goal-pos)>BAY*2.4)pos=goal;
    schedule();
  }
  function advance(sign){
    if(light)return go(stopAt(here.bay+sign,here.face,slots.length));
    const next=sign>0?Math.floor(goal/BAY+.04)+1:Math.ceil(goal/BAY-.04)-1;
    if(sign<0&&next<0&&Math.abs(Math.sin(angle))>.85)return;
    move(next*BAY);
  }
  function turn(theta){
    if(!active)return;
    if(light)return go(stopAt(here.bay,Math.round(theta/(Math.PI/2)),slots.length));
    const nearest=Math.round(goal/BAY);
    angle+=Math.atan2(Math.sin(theta-angle),Math.cos(theta-angle));
    if(Math.abs(Math.sin(theta))>.96)move(bound(nearest,0,getMax())*BAY);
    schedule();
  }
  function pan(dx,dy,id){
    if(light){
      if(!trip)trip=beginSwipe(id,performance.now());
      if(trip.id!==id)return;
      progress=trackSwipe(trip,dx,dy,view.clientWidth,view.clientHeight);
      if(!trip.axis||reduced())return;
      const target=destination(here,trip,progress,slots.length);
      const fraction=Math.abs(progress.delta);
      goal=here.pos+(target.pos-here.pos)*fraction;
      angle=here.yaw+(target.yaw-here.yaw)*fraction;
      schedule();return;
    }
    if(Math.abs(dx)>Math.abs(dy)*.53)angle-=dx*2.45/Math.max(270,view.clientWidth);
    if(Math.abs(dy)>Math.abs(dx)*.65)move(goal-dy*3.8);
    schedule();
  }
  function resetPanels(){
    lastState='';panels.clear();ids.clear();world.replaceChildren();
    if(light){
      try{light.reset(slots);}catch(err){options.unavailable(err);}
      return;
    }
    const n=bayCount(slots.length);
    backdrop(n);
    // Recess the two end walls. Extend the ceiling and parquet to meet them.
    for(const [z,rot,word] of [[(n+.46)*BAY,0,'Spinshelf'],[-1.55*BAY,180,slots[0]?.r.gear?'EDC':'Boots']]){
      const end=plane('endWall',0,HEIGHT/2,z,rot);
      const logo=make('img');logo.src='assets/spin.svg';logo.alt='';
      end.append(logo,make('strong','',word));world.append(end);
    }
    for(const k of [-1,n]){
      world.append(plane('ground',0,HEIGHT,k*BAY,0,90),plane('roof',0,0,k*BAY,0,90));
      for(const side of [-1,1])world.append(plane('endSide',side*WIDTH/2,HEIGHT/2,k*BAY,side===1?-90:90));
    }
  }
  el('floorNext').onclick=e=>{if(!e.detail)advance(1);};
  buttons=[...document.querySelectorAll('[data-face]')];
  for(const b of buttons)b.onclick=()=>turn(Number(b.dataset.face)*deg);
  for(const [btn,s] of [[el('walkPrev'),-1],[el('walkNext'),1]]){
    btn.onclick=()=>advance(s);
    if(light)continue;
    btn.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return;
      clearInterval(repeat);repeat=setInterval(()=>advance(s),370);
    };
  }
  function stop(e){
    clearInterval(repeat);
    if(swipe?.floor&&e?.type==='pointerup'&&e.pointerId===swipe.id&&!trip?.axis){
      advance(1);
    }
    if(!e||e.pointerId==null||swipe?.id===e.pointerId)swipe=null;
    if(trip&&(!e||e.pointerId==null||trip.id===e.pointerId)){
      go(destination(here,trip,progress,slots.length,performance.now()-trip.time,e?.type!=='pointerup'));
    }
  }
  for(const event of ['pointerup','pointercancel','blur'])window.addEventListener(event,stop);
  rail.oninput=()=>light?go(stopAt(Number(rail.value)-1,here.face,slots.length)):move((Number(rail.value)-1)*BAY);
  view.onwheel=e=>{
    e.preventDefault();
    if(e.ctrlKey){zoom=bound(zoom*Math.exp(-.002*e.deltaY),.65,1.7);schedule();return;}
    if(light){
      const now=performance.now(),rolling=now<wheelEnd;
      wheelEnd=now+145;
      if(rolling)return;
      if(Math.abs(e.deltaX)>Math.abs(e.deltaY))turn((here.face+Math.sign(e.deltaX))*Math.PI/2);
      else advance(Math.sign(e.deltaY));
      return;
    }
    const scale=e.deltaMode===1?14:e.deltaMode===2?400:1;
    if(Math.abs(e.deltaX)>Math.abs(e.deltaY))angle+=e.deltaX*scale*.003;
    else move(goal+e.deltaY*scale*2.25);
    schedule();
  };
  view.oncontextmenu=e=>e.preventDefault();
  view.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    if(e.target.closest('.farPanel,#emptyWalk'))return;
    view.setPointerCapture(e.pointerId);
    swipe={x:e.clientX,y:e.clientY,id:e.pointerId,floor:!!e.target.closest('#floorNext')};
  };
  view.onpointermove=e=>{
    if(!swipe||e.pointerId!==swipe.id)return;
    pan(e.clientX-swipe.x,e.clientY-swipe.y,e.pointerId);swipe.x=e.clientX;swipe.y=e.clientY;
  };
  window.addEventListener('keydown',e=>{
    if(!active||e.ctrlKey||e.altKey||e.metaKey||e.target.closest('dialog,input,select,textarea')||document.querySelector('dialog[open]'))return;
    const key=e.key.toLowerCase();
    if(key==='w'||key==='arrowup')light?advance(1):move(goal+BAY*.32);
    else if(key==='s'||key==='arrowdown')light?advance(-1):move(goal-BAY*.32);
    else if(key==='a'||key==='arrowleft')turn(light?here.yaw-Math.PI/2:angle-Math.PI/8);
    else if(key==='d'||key==='arrowright')turn(light?here.yaw+Math.PI/2:angle+Math.PI/8);
    else if(key==='home')light?go(stopAt(0,here.face,slots.length)):move(-.60*BAY);
    else if(key==='end')light?go(stopAt(getMax(),here.face,slots.length)):move(getMax()*BAY);
    else if(key==='0')turn(0);
    else if(key==='+'||key==='-'){zoom=bound(zoom*(key==='+'?1.15:1/1.15),.65,1.7);schedule();}
    else return;
    e.preventDefault();
  });
  new ResizeObserver(schedule).observe(view);
  return {
    show(next,reset=false){
      slots=next;active=true;
      if(reset){pos=goal=-.60*BAY;yaw=angle=0;zoom=1;}
      if(slots.length&&slots.length<=16&&reset){yaw=angle=-Math.PI/2;pos=goal=0;}
      goal=bound(goal,-.60*BAY,getMax()*BAY);pos=bound(pos,-.60*BAY,getMax()*BAY);
      if(light){
        const first=slots.length<=16?-1:0;
        go(stopAt(reset?0:here.bay,reset?first:here.face,slots.length),true);
      }
      rail.max=String(getMax()+1);rail.disabled=getMax()===0;
      resetPanels();schedule();
    },
    hide(){
      stop();active=false;cancelAnimationFrame(frame);frame=0;last=0;
      light?.close();panels.clear();farSet.clear();ids.clear();slots=[];world.replaceChildren();
    },
    refresh,pan,
    faceSlot(index){
      if(!light)return false;
      const {bay,side}=slotOf(index,slots.length);
      if(here.face===side&&here.bay===bay)return false;
      go(stopAt(bay,side,slots.length));return true;
    },
    setZoom(v){zoom=v;schedule();},
    load(r,url){
      if(light)return light.load(r,url);
      for(const {r:item,img} of ids.values())if(item===r){
        if(url)img.src=url;
        img.classList.remove('waiting');img.classList.toggle('failed',!url);
      }
    }
  };
}
