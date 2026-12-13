import {hasFit} from './boot-fits.js?v=24';
// Small-screen camera. Project vertical faces into a single viewport rather
// than putting a full-size compositing surface behind every rack and wall.
import {BAY,HEIGHT,SLOTS,bayCount,bound,slotOf} from './aisle-plan.js?v=7';

export const FACE_LIMIT=4;
export const FACE_W=552, FACE_H=624, PIXELS=640000;
const MID=HEIGHT/2;
export function compactAisle(nav,width,force=false){
  return force || width<=820 || nav.maxTouchPoints>0 ||
    /iPhone|iPad|iPod|Android|Mobile/i.test(nav.userAgent) ||
    (nav.deviceMemory>0&&nav.deviceMemory<=4);
}
export function bufferSize(w,h,dpr){
  const scale=Math.min(1.6,dpr||1,1280/Math.max(1,w,h),Math.sqrt(PIXELS/Math.max(1,w*h)));
  return [Math.max(1,Math.floor(w*scale)),Math.max(1,Math.floor(h*scale))];
}
export function camera(w,h,pos,yaw,zoom){
  const sn=Math.sin(yaw),cs=Math.cos(yaw),side=sn**4;
  const half=bound(w/h*590,470,674);
  const forward=Math.min(w*.73,h*.93),across=half*Math.min(w*.965/BAY,h*.96/HEIGHT);
  return {w,h,pos,sn,cs,half,f:(forward*(1-side)+across*side)*zoom};
}

// Clip a wall segment in camera space before dividing by depth. Texture
// coordinates are perspective-correct even when the camera straddles a bay.
export function projectFace({w,pos,sn,cs,f},ax,az,bx,bz){
  const a=ax*cs-(az-pos)*sn,b=bx*cs-(bz-pos)*sn;
  const d=ax*sn+(az-pos)*cs,e=bx*sn+(bz-pos)*cs;
  let lo=0,hi=1;
  function clip(p,q){
    if(p<0&&q<0)return false;
    if(p<0)lo=Math.max(lo,p/(p-q));
    if(q<0)hi=Math.min(hi,p/(p-q));
    return hi>lo;
  }
  if(!clip(d-1,e-1)||!clip(d*w*.5+a*f,e*w*.5+b*f)||!clip(d*w*.5-a*f,e*w*.5-b*f))return;
  const x=t=>w/2+(a+(b-a)*t)*f/(d+(e-d)*t);
  const k=t=>f/(d+(e-d)*t);
  const left=bound(Math.round(x(lo)),0,w),right=bound(Math.round(x(hi)),0,w);
  if(right<=left)return;
  const start=k(lo),end=k(hi);
  const sample=p=>(lo*start*(1-p)+hi*end*p)/(start+(end-start)*p);
  return {left,right,start,end,lo,hi,x,k,sample,width:right-left};
}
export function walls(cam,n){
  const out=[],v=cam.half;
  const add=(bay,side,...points)=>{
    const span=projectFace(cam,...points);
    if(span)out.push({...span,bay,side,key:bay*2+(side===1?1:0),rack:!!side&&bay>=0&&bay<n});
  };
  // The eye stays between the walls. The two end caps and side panels
  // partition the entire viewport, including the entrance and final bay.
  for(let i=-1;i<=n;i++){
    const a=(i-.5)*BAY,b=a+BAY;
    add(i,-1,-v,a,-v,b);add(i,1,v,b,v,a);
  }
  add(n+1,0,-v,(n+.5)*BAY,v,(n+.5)*BAY);
  add(-2,0,v,-1.5*BAY,-v,-1.5*BAY);
  return out;
}
export function nearFaces(spans){
  return spans.filter(s=>s.rack&&s.width>=12)
    .sort((a,b)=>b.width-a.width).slice(0,FACE_LIMIT);
}
export function cellBox(face,row,col,w,h){
  const a=Math.max(face.lo,(37+col*212)/BAY),b=Math.min(face.hi,(245+col*212)/BAY);
  if(b<=a)return;
  const x=bound(face.x(a),0,w),right=bound(face.x(b),0,w);
  const scale=face.k((a+b)*.5);
  const y=bound(h*.5+(121+row*200-MID)*scale,0,h);
  const bottom=bound(h*.5+(318+row*200-MID)*scale,0,h);
  if(right-x<3||bottom-y<3)return;
  return {x,y,width:right-x,height:bottom-y};
}
function gradient(ctx,y,h,stops){
  const g=ctx.createLinearGradient(0,y,0,y+h);
  for(const [p,c] of stops)g.addColorStop(p,c);
  return g;
}
function environment(ctx,cam){
  const {w,h,pos,sn,cs,f,half}=cam;
  ctx.fillStyle=gradient(ctx,0,h,[[0,'#fcf7e9'],[.48,'#c9bfa7'],[.51,'#b1a796'],[.85,'#e8e0d0'],[1,'#d7caba']]);
  ctx.fillRect(0,0,w,h);
  // Floor joints and strips of ceiling lights run parallel to the aisle.
  function line(x,z,X,Z,ystart,width,color){
    const a=x*cs-(z-pos)*sn,b=X*cs-(Z-pos)*sn;
    const d=x*sn+(z-pos)*cs,e=X*sn+(Z-pos)*cs;
    const near=f*MID/(h*.55);
    if(d<near&&e<near)return;
    const lo=d<near?(near-d)/(e-d):0,hi=e<near?(near-d)/(e-d):1;
    const p=f/(d+(e-d)*lo),q=f/(d+(e-d)*hi);
    const u=w/2+p*(a+(b-a)*lo),v=w/2+q*(a+(b-a)*hi);
    ctx.beginPath();ctx.moveTo(u,h/2+ystart*p);ctx.lineTo(v,h/2+ystart*q);
    ctx.lineTo(v,h/2+(ystart+width)*q);ctx.lineTo(u,h/2+(ystart+width)*p);
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
  }
  const base=Math.round(pos/BAY);
  for(let i=base-7;i<=base+7;i++){
    const z=(i-.5)*BAY;
    for(let j=0;j<3;j++)line(-half,z+j*BAY/3,half,z+j*BAY/3,MID,2.5,'#8d7b624a');
    for(const s of [-1,1]){
      const x=half*s*.43;
      line(x,z+42,x,z+BAY-42,-MID,56,'#fff6cd8a');
      line(x,z+42,x,z+BAY-42,-MID,36,'#fffef8');
      line(x,z,x,z+BAY,MID,3,'#a98c67a6');
    }
  }
}
function texture(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw new Error('Canvas is unavailable');
  ctx.scale(w/BAY,h/HEIGHT);
  return ctx;
}
function endWall(ctx){
  ctx.fillStyle='#18433e';ctx.fillRect(0,0,BAY,HEIGHT);
  ctx.fillStyle='#102d2c66';
  for(let x=0;x<BAY;x+=18)ctx.fillRect(x,0,2,HEIGHT);
  ctx.fillStyle='#fff0d2';ctx.font='bold 125px DM, sans-serif';ctx.textAlign='center';
  ctx.fillText('Spinshelf',460,545);
  ctx.fillStyle='#bc8c5a';ctx.fillRect(0,995,BAY,45);
}
function cabinet(ctx,title,items){
  ctx.fillStyle='#775138';ctx.fillRect(0,0,BAY,HEIGHT);
  ctx.fillStyle='#c89560';ctx.fillRect(6,0,BAY-12,HEIGHT);
  ctx.fillStyle='#214a40';ctx.fillRect(10,12,900,90);
  ctx.textAlign='left';ctx.font='bold 43px DM,sans-serif';ctx.fillStyle='#fff1d3';
  ctx.fillText(title,37,72,838);
  for(let j=0;j<4;j++){
    const y=111+j*200;
    ctx.fillStyle=gradient(ctx,y,165,[[0,'#8e6749'],[.09,'#d5b68f'],[.22,'#fff6dc'],[.64,'#f8efe0'],[1,'#d2bea3']]);
    ctx.fillRect(22,y,876,162);
    ctx.fillStyle=gradient(ctx,y+162,38,[[0,'#ffdfa7'],[.08,'#d9aa75'],[.89,'#b98652'],[1,'#7f502e']]);
    ctx.fillRect(11,y+162,898,38);
    ctx.fillStyle='#fce1b4';ctx.fillRect(22,y+151,876,11);
  }
  ctx.fillStyle=gradient(ctx,911,124,[[0,'#684228'],[.19,'#b48251'],[.94,'#dfa969'],[1,'#925b34']]);
  ctx.fillRect(10,911,900,129);ctx.fillStyle='#644636';ctx.fillRect(400,955,120,12);
  ctx.textAlign='center';
  for(const it of items){
    const {row,col,img,label,number,pin}=it,center=141+col*212,base=263+row*200;
    ctx.fillStyle='#48261140';ctx.beginPath();ctx.ellipse(center,base-3,89,10,0,0,Math.PI*2);ctx.fill();
    const w=img?.naturalWidth||img?.width,h=img?.naturalHeight||img?.height;
    if(w&&h){
      const s=Math.min(187/w,139/h);
      if(it.button?.classList?.contains('lifted'))ctx.globalAlpha=.15;
      ctx.drawImage(img,center-w*s/2,base-h*s,w*s,h*s);
      ctx.globalAlpha=1;
    }else{
      ctx.fillStyle='#997356';ctx.fillRect(center-63,base-53,126,49);
      ctx.fillStyle='#cca885';ctx.fillRect(center-67,base-57,134,11);
    }
    ctx.fillStyle='#fffdf4';ctx.fillRect(center-101,base+12,202,34);
    ctx.fillStyle='#271e18';ctx.font='bold 22px DM,sans-serif';
    ctx.fillText(label,center-(number?29:0),base+36,number?135:193);
    if(number){ctx.fillStyle='#0a6953';ctx.fillText(number,center+66,base+36,61);}
    if(hasFit(it.r?.id)){
      ctx.fillStyle='#17483c';ctx.fillRect(center+44,base-133,53,34);
      ctx.fillStyle='#fffdf4';ctx.fillText('3D',center+70,base-108);
      if(it.r.id==='black'){
        for(const [j,color] of ['#202025','#b06c3f','#683330'].entries()){
          ctx.beginPath();ctx.arc(center+54+j*16,base-85,9,0,Math.PI*2);
          ctx.fillStyle='#fffaf1';ctx.fill();
          ctx.beginPath();ctx.arc(center+54+j*16,base-85,7,0,Math.PI*2);
          ctx.fillStyle=color;ctx.fill();
        }
      }
    }
    if(pin){
      ctx.fillStyle=pin==='wish'?'#c7294c':'#116396';ctx.beginPath();
      ctx.arc(center-76,base-111,21,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='white';ctx.fillText(pin==='wish'?'♥':'✓',center-76,base-103);
    }
  }
}
// In a perpendicular view this is a single blit. Elsewhere adjacent opaque
// strips share integer screen edges, with no oversized intermediate bitmap.
function projectTexture(ctx,face,texture,h,moving){
  const {left,width,start,end,sample}=face;
  const count=Math.min(width,Math.ceil(width/(moving?3:1)),1+Math.ceil(Math.abs(end-start)*MID/(moving?3:1)));
  let x=left,s=sample(0)*texture.width;
  for(let i=1;i<=count;i++){
    const right=left+Math.round(width*i/count),u=sample((right-left)/width)*texture.width;
    const height=(start+(end-start)*((x+right)*.5-left)/width)*HEIGHT;
    if(u>s)ctx.drawImage(texture,s,0,u-s,texture.height,x,(h-height)*.5,right-x,height);
    x=right;s=u;
  }
}

export function createCanvasAisle(world,{photo,select,hold,badge,metric,caption,visible,mini,unavailable},schedule,jump){
  world.classList.add('flatWorld');
  const screen=document.createElement('canvas');
  screen.className='walkScene';screen.setAttribute('aria-hidden','true');
  const pool=[];
  let ctx,far,end,rows=[],targets=[],stale=true,tap=null;
  screen.oncontextlost=()=>{if(ctx)unavailable();};
  function release(bin){
    for(const it of bin.items)it.button.remove();
    bin.items=[];bin.key=null;
  }
  function close(){
    for(const bin of pool){release(bin);bin.ctx.canvas.width=0;}
    pool.length=0;
    if(end)end.canvas.width=0;
    if(far)far.canvas.width=0;
    screen.width=0;screen.remove();end=far=ctx=tap=null;targets=[];rows=[];
  }
  function reset(next){
    for(const bin of pool)release(bin);
    rows=next;targets=[];stale=true;
    world.append(screen);
    ctx=screen.getContext('2d',{alpha:false});
    if(!ctx)throw new Error('Canvas is unavailable');
    if(!end){end=texture(368,416);endWall(end);}
    if(!far)far=texture(230,260);
    const items=[];
    for(let j=0;j<16&&rows.length;j++){
      const {r}=rows[j%rows.length];
      items.push({row:j>>2,col:j%4,img:r.temporary?null:mini(r),label:''});
    }
    cabinet(far,'Spinshelf',items);
  }
  function setImage(bin,it,url){
    if(!url)return;
    const img=new Image();
    img.onload=()=>{
      if(!bin.items.includes(it))return;
      it.img=img;bin.dirty=true;schedule();
    };
    img.src=url;
  }
  function attach(bin,face){
    const {side,bay,key}=face;
    bin.key=key;bin.dirty=true;
    const names=new Set();
    for(let i=bay*SLOTS;i<Math.min((bay+1)*SLOTS,rows.length);i++){
      const at=slotOf(i,rows.length);
      if(at.side!==side)continue;
      const {r,family}=rows[i];names.add(family);
      const b=document.createElement('button');
      b.type='button';b.className='walkHit';b.hidden=true;
      b.setAttribute('data-boot',r.id);
      b.setAttribute('aria-label',r.name+(r.id==='black'?' · Three leathers':'')+' · '+caption(r));world.append(b);
      const it={...at,r,label:r.name,number:metric(r),button:b};
      bin.items.push(it);
      if(r.temporary)setImage(bin,it,photo(r));else it.img=mini(r);
      b.onclick=e=>{if(!e.detail)select(r,i);};
      b.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0)return;
        if(!it.img){
          tap={x:e.clientX,y:e.clientY,record:r,id:e.pointerId};
          return;
        }
        const box=b.getBoundingClientRect(),src=it.img,ratio=(src.naturalWidth||src.width)/(src.naturalHeight||src.height);
        const width=Math.min(bound(box.width,69,166),146*ratio),height=width/ratio;
        const rect={x:box.x+box.width/2-width/2,y:box.y+box.height*.42-height/2,width,height};
        if(hold(r,{source:src,rect,canvas:b,index:i},e))e.stopPropagation();
      };
    }
    bin.title=String(bay+1).padStart(2,'0')+(side<0?'L':'R')+'    '+([...names].slice(0,2).join(' / ')||'Spinshelf');
  }
  function sync(near){
    let changed=stale;stale=false;
    for(const bin of pool)if(bin.key!==null&&!near.some(f=>f.key===bin.key)){release(bin);changed=true;}
    for(const f of near){
      let bin=pool.find(b=>b.key===f.key);
      if(!bin){
        bin=pool.find(b=>b.key===null);
        if(!bin){bin={ctx:texture(FACE_W,FACE_H),items:[]};pool.push(bin);}
        attach(bin,f);changed=true;
      }
      f.bin=bin;
      if(bin.dirty){
        for(const it of bin.items)it.pin=badge(it.r)?.id;
        cabinet(bin.ctx,bin.title,bin.items);bin.dirty=false;
      }
    }
    if(changed)visible(pool.flatMap(b=>b.items.map(it=>it.r)));
  }
  function draw(w,h,pos,yaw,zoom,moving){
    if(!w||!h||!ctx)return;
    const [width,height]=bufferSize(w,h,devicePixelRatio);
    if(screen.width!==width)screen.width=width;
    if(screen.height!==height)screen.height=height;
    const cam=camera(width,height,pos,yaw,zoom),faces=walls(cam,bayCount(rows.length));
    sync(nearFaces(faces));
    environment(ctx,cam);targets=[];
    for(const face of faces){
      const bin=face.bin;
      const texture=bin?bin.ctx.canvas:face.rack?far.canvas:end.canvas;
      if(face.side&&!face.rack){
        const y0=(height-HEIGHT*face.start)/2,y1=(height-HEIGHT*face.end)/2;
        ctx.fillStyle='#173e39';ctx.beginPath();ctx.moveTo(face.left,y0);
        ctx.lineTo(face.right,y1);ctx.lineTo(face.right,height-y1);ctx.lineTo(face.left,height-y0);
        ctx.closePath();ctx.fill();
      }else projectTexture(ctx,face,texture,height,moving);
      if(face.rack)targets.push({left:face.left/width,right:face.right/width,
        start:MID*face.start/height,end:MID*face.end/height,bay:face.bay,side:face.side});
      if(!bin)continue;
      for(const {button:b,row,col} of bin.items){
        const box=cellBox(face,row,col,width,height);
        if(!box){b.hidden=true;continue;}
        b.hidden=false;
        b.style.cssText='left:'+box.x*w/width+'px;top:'+box.y*h/height+'px;width:'+box.width*w/width+'px;height:'+box.height*h/height+'px';
      }
    }
  }
  function refresh(){for(const bin of pool)bin.dirty=true;schedule();}
  function load(r,url){
    for(const bin of pool)for(const it of bin.items)if(it.r===r)setImage(bin,it,url);
  }
  screen.onpointerdown=e=>{
    if(e.isPrimary&&e.button===0)tap={x:e.clientX,y:e.clientY,id:e.pointerId};
  };
  // Match the projected trapezoid, including its sloping top and bottom.
  // Empty floor below the horizon is also a forward target.
  world.parentElement.addEventListener('pointerup',e=>{
    if(e.pointerId!==tap?.id)return;
    const start=tap;tap=null;
    if(!start||!ctx||Math.hypot(e.clientX-start.x,e.clientY-start.y)>6)return;
    if(start.record){select(start.record);return;}
    const box=screen.getBoundingClientRect(),p=(e.clientX-box.left)/box.width;
    const target=targets.find(f=>p>=f.left&&p<f.right);
    const dy=(e.clientY-box.top)/box.height-.5;
    if(target&&Math.abs(dy)<=target.start+(target.end-target.start)*(p-target.left)/(target.right-target.left))jump(target.bay,target.side);
    else if(dy>.06)jump(null,0);
  });
  world.parentElement.addEventListener('pointercancel',()=>{tap=null;});
  return {reset,draw,refresh,load,close};
}
