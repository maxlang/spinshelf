import {angle,clamp,swatch,MAX,object} from './board-model.js';
import {box,hit,paint} from './board-art.js';
export function move(row,x,y,s,r,height){
  row.splice(1,4,clamp(Math.round(x),0,1000),clamp(Math.round(y),0,height),clamp(Math.round(s),42,1150),angle(r));
}
// Fit the entire sheet, with the same coordinate system for hit testing,
// rim handles, camera zoom, pointer drags and PNG output.
export function projectViewport(width,height,h,z=1,cx=500,cy=h/2){
  const scale=Math.min((width-24)/1000,(height-24)/h)*clamp(z,1,6);
  const w=1000*scale,t=h*scale;
  const left=w<=width?(width-w)/2:clamp(width/2-cx*scale,width-w,0);
  const top=t<=height?(height-t)/2:clamp(height/2-cy*scale,height-t,0);
  return {scale,left,top,w,t,width,height,cx:(width/2-left)/scale,cy:(height/2-top)/scale};
}
export function tidy(b,loose=false,bounds=box){
  const n=b.items.length;if(!n)return;
  const narrow=b.items.filter(r=>{let a=bounds(r);return a.w/a.h<.57}).length/n;
  const cols=Math.max(1,Math.ceil(Math.sqrt(n*1000/b.h*(1+.91*narrow))-.14)),rows=Math.ceil(n/cols);
  const dx=946/cols,dy=(b.h-56)/rows;
  b.items.forEach((row,i)=>{
    const k=i%cols,j=Math.floor(i/cols),last=Math.min(cols,n-j*cols);
    const {w,h}=bounds(row),a=loose?[4,-7,8,-3,-5,6,-6][i%7]:0;
    const r=Math.abs(a)*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    const size=row[3]*Math.min(dx/(w*c+h*s),dy/(h*c+w*s))*(loose?.84:.882);
    move(row,500+(k-.5*(last-1))*dx,28+(j+.5)*dy,Math.min(size,n===1?600:750),a,b.h);
  });
}
export function controller(e,{snapshot,refresh,draft,open}){
  const stage=document.querySelector('#artspace'),c=stage.querySelector('#work'),outline=stage.querySelector('.selection');
  const view=document.querySelector('#scaleRead'),hand=document.querySelector('#moveBoard');
  let v,zoom=1,panMode=false,drag=null,prevTap,drawFrame=0,timeout,space=false;
  const touches=new Map();
  const row=()=>e.b.items[e.sel];
  function draw(){
    if(!c.isConnected||e.loading)return;
    const width=clamp(Math.round(v.w*Math.max(1.5,devicePixelRatio)),720,Math.floor(2340/Math.max(1,e.b.h/1000)));
    paint(c,e.b,{width,active:e.sel,lift:e.drag,frame:false});
    handles();
  }
  function schedule(){if(!drawFrame)drawFrame=requestAnimationFrame(()=>{drawFrame=0;draw()})}
  function handles(){
    const r=row();
    outline.hidden=!!e.loading||!r||!!e.brush||panMode||!!e.drag;
    if(outline.hidden)return;
    const a=box(r);
    Object.assign(outline.style,{left:v.left+a.x*v.scale+'px',top:v.top+a.y*v.scale+'px',width:Math.max(30,a.w*v.scale+8)+'px',height:Math.max(30,a.h*v.scale+8)+'px',transform:'translate(-50%,-50%) rotate('+r[4]+'deg)'});
  }
  function frame(z=zoom,x=v?.cx??500,y=v?.cy??e.b.h/2){
    const old=zoom;zoom=clamp(z,1,6);
    v=projectViewport(stage.clientWidth,stage.clientHeight,e.b.h,zoom,x,y);
    c.style.width=v.w+'px';c.style.height=v.t+'px';c.style.transform='translate3d('+v.left+'px,'+v.top+'px,0)';
    view.textContent=Math.round(zoom*100)+'%';
    document.querySelector('[data-cmd="zoomout"]').disabled=zoom<=1;
    document.querySelector('[data-cmd="zoomin"]').disabled=zoom>=6;
    handles();
    if(old!==zoom){clearTimeout(timeout);timeout=setTimeout(draw,170)}
  }
  function magnify(x,y,z){
    const scale=clamp(z,1,6)/zoom;
    frame(z,x+(v.cx-x)/scale,y+(v.cy-y)/scale);
  }
  function focus(i){
    const r=e.b.items[i];if(!r)return;
    frame(clamp(470/r[3],1.65,4.2),r[1],r[2]);
  }
  const point=ev=>{const rect=stage.getBoundingClientRect();return {x:ev.clientX-rect.left,y:ev.clientY-rect.top}};
  const world=p=>({x:(p.x-v.left)/v.scale,y:(p.y-v.top)/v.scale});
  const two=()=>{
    const [a,b]=touches.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  };
  stage.onwheel=ev=>{
    ev.preventDefault();
    const p=world(point(ev));
    magnify(p.x,p.y,zoom*Math.exp(-clamp(ev.deltaY*(ev.deltaMode?15:1),-200,200)*.0038));
  };
  function endMove(){
    if(e.drag){e.drag=false;draft();refresh()}
  }
  stage.onpointerdown=ev=>{
    if(e.loading||touches.size>=2||ev.button>1||ev.target.closest('.brushTip,.start'))return;
    const a=point(ev),p=world(a);stage.setPointerCapture(ev.pointerId);
    touches.set(ev.pointerId,a);
    if(touches.size===2){
      endMove();const m=two();drag={kind:'zoom',m,center:world(m),zoom};prevTap=null;return;
    }
    let kind=ev.target.closest('[data-grip]')?.dataset.grip;
    if(e.brush&&e.b.items.length<MAX){
      snapshot();const r=[e.brush];move(r,p.x,p.y,250,-9,e.b.h);
      e.sel=0;e.b.items.unshift(r);e.brush=null;e.drag=true;
      document.querySelector('.brushTip').hidden=true;
      kind='brush';schedule();
    }else if(panMode||space||ev.button===1)kind='pan';
    else if(!kind){
      const i=hit(e.b,p.x,p.y,e.sel);
      if(i>=0&&i!==e.sel){e.sel=i;refresh();document.querySelector('#panel').scrollTop=0}
      kind=i<0?'space':'piece';
    }
    const r=row()?.slice();
    drag={kind,p,start:a,r,cx:v.cx,cy:v.cy,changed:false,time:Date.now()};
    if(kind==='scale'||kind==='turn'){
      drag.d=Math.max(5,Math.hypot(p.x-r[1],p.y-r[2]));drag.radians=Math.atan2(p.y-r[2],p.x-r[1]);
    }
  };
  stage.onpointermove=ev=>{
    if(!touches.has(ev.pointerId)||!drag)return;
    const a=point(ev);touches.set(ev.pointerId,a);
    if(touches.size===2){
      const m=two(),z=clamp(drag.zoom*m.d/drag.m.d,1,6),s=v.scale*z/zoom;
      frame(z,drag.center.x-(m.x-v.width/2)/s,drag.center.y-(m.y-v.height/2)/s);return;
    }
    const {kind,start,r}=drag;
    if(!drag.changed&&Math.hypot(a.x-start.x,a.y-start.y)<4)return;
    drag.changed=true;prevTap=null;
    if(kind==='space'||kind==='pan'){
      frame(zoom,drag.cx-(a.x-start.x)/v.scale,drag.cy-(a.y-start.y)/v.scale);return;
    }
    if(!r||!row())return;
    if(!e.drag){snapshot();e.drag=true}
    const p=world(a),dx=p.x-drag.p.x,dy=p.y-drag.p.y;
    const [,x,y,s,rot]=r;
    if(kind==='piece')move(row(),x+dx,y+dy,s,rot,e.b.h);
    if(kind==='brush')move(row(),p.x-dx/2,p.y-dy/2,Math.hypot(dx,dy),Math.atan2(dy,dx)*180/Math.PI,e.b.h);
    if(kind==='scale')move(row(),x,y,s*Math.hypot(p.x-x,p.y-y)/drag.d,rot,e.b.h);
    if(kind==='turn')move(row(),x,y,s,rot+(Math.atan2(p.y-y,p.x-x)-drag.radians)*180/Math.PI,e.b.h);
    schedule();
  };
  stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=ev=>{
    if(!touches.delete(ev.pointerId))return;
    if(touches.size){drag={kind:'pan',changed:true,start:[...touches.values()][0],cx:v.cx,cy:v.cy};return}
    if(!drag)return;
    const {kind,changed,start,time}=drag;drag=null;
    endMove();handles();
    if(changed||ev.type!=='pointerup'||!['space','piece'].includes(kind))return;
    if(prevTap&&time-prevTap.time<340&&Math.hypot(start.x-prevTap.x,start.y-prevTap.y)<25){
      prevTap=null;
      if(kind==='space')frame(1);else open(e.sel);
    }else{
      prevTap={time,...start};
      if(kind==='space'){e.sel=-1;refresh()}
    }
  };
  function pan(on){panMode=on;hand.setAttribute('aria-pressed',String(on));stage.classList.toggle('panning',on);handles()}
  const shortcuts=ev=>{
    if(document.querySelector('dialog[open]')||!stage.isConnected||ev.target.matches('input,textarea,select'))return;
    if(ev.code==='Space'&&!ev.target.closest('button,a')){ev.preventDefault();space=ev.type==='keydown';return}
    if(ev.type!=='keydown')return;
    if(ev.key==='0')frame(1);
    if(['+','=','-'].includes(ev.key))frame(zoom*(ev.key==='-'?.75:1.333));
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[ev.key];
    if(!delta||!row()||ev.target.closest('button,a'))return;
    ev.preventDefault();const [,x,y,s,r]=row(),u=ev.shiftKey?12:2;
    snapshot();move(row(),x+u*delta[0],y+u*delta[1],s,r,e.b.h);draft();refresh();
  };
  window.addEventListener('keydown',shortcuts);window.addEventListener('keyup',shortcuts);
  frame(1);const observer=new ResizeObserver(()=>{frame();schedule()});observer.observe(stage);
  return {draw,focus,handles,pan,fit:()=>frame(1),zoom:f=>frame(zoom*f),move:()=>pan(!panMode),
    resetDrag:()=>{drag=null;touches.clear();e.drag=false},
    destroy:()=>{window.removeEventListener('keydown',shortcuts);window.removeEventListener('keyup',shortcuts);observer.disconnect();cancelAnimationFrame(drawFrame);clearTimeout(timeout)}};
}
