// Load just the requested original. The photo layer is independent of
// model/camera state and owns at most one in-memory blob URL.
import {gallery} from './iron-sources.js?v=8';
const photos=[
  [7,'Laces and hardware'],[2,'Toe and instep'],[5,'Leather and stitching'],
  [0,'Side profile'],[6,'Tongue and lining'],[3,'Inside quarter'],
  [4,'Outsole'],[1,'On foot']
];
export function openPhotos(sym,link,focus=null){
  const d=document.createElement('dialog');
  d.id='ironPhotos';d.setAttribute('aria-label','Red Wing Iron Ranger 8111 photos');
  d.innerHTML=`
    <div class="photoBar"><b>Red Wing · Iron Ranger</b><button class="close" aria-label="Close photos">${sym('X')}</button></div>
    <div class="original"><span role="status"></span><img draggable="false" hidden>
      <button class="magnify" disabled aria-label="Zoom photo">${sym('ZoomIn')}</button></div>
    <div class="photoNav"><button aria-label="Previous photo">${sym('ChevronLeft')}</button>
      <span aria-live="polite"></span><button aria-label="Next photo">${sym('ChevronRight')}</button></div>`;
  document.body.append(d);
  const port=d.querySelector('.original'),img=d.querySelector('img'),label=d.querySelector('.photoNav span');
  const [close,zoom,prev,next]=d.querySelectorAll('button'),status=port.querySelector('span');
  let current=0,request,url,scale=1,x=0,y=0,drag=null,base=null;
  const fingers=new Map(),limit=(a,max)=>Math.max(-max,Math.min(max,a));
  function paint(){
    const max=(scale-1)*port.clientWidth/2;
    x=limit(x,max);y=limit(y,max);
    img.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')';
    zoom.innerHTML=sym(scale>1?'Minimize':'ZoomIn');
    zoom.setAttribute('aria-label',scale>1?'Fit photo':'Zoom photo');
    port.classList.toggle('zoomed',scale>1);
  }
  function reset(){
    request?.abort();
    img.hidden=true;img.removeAttribute('src');
    if(url)URL.revokeObjectURL(url);
    url=null;zoom.disabled=true;drag=base=null;fingers.clear();scale=1;x=y=0;paint();
  }
  async function show(i,target=null){
    reset();current=(i+photos.length)%photos.length;
    const [index,name]=photos[current];
    label.textContent=name;
    const count=document.createElement('small');
    count.textContent=(current+1)+' of '+photos.length;
    label.append(count);img.alt='Iron Ranger 8111 · '+name;
    status.textContent='Loading photo…';
    request=new AbortController();
    const {signal}=request;
    try{
      const get=url=>fetch(url,{mode:'cors',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal});
      let res=target?await get(gallery[index].replace('1200x1200','2400x2400')).catch(()=>null):null;
      if(signal.aborted)return;
      if(!res?.ok)res=await get(gallery[index]);
      if(!res.ok)throw Error('Photo unavailable');
      const blob=await res.blob();if(signal.aborted)return;
      img.src=url=URL.createObjectURL(blob);
      await img.decode();if(signal.aborted)return;
      status.textContent='';img.hidden=false;zoom.disabled=false;
      if(target){
        scale=target[3];x=(.5-target[1])*port.clientWidth*scale;y=(.5-target[2])*port.clientHeight*scale;
        paint();
      }
    }catch{
      if(!signal.aborted){
        status.textContent='Photo unavailable. ';
        const a=document.createElement('a');a.href=link;a.textContent='View on Red Wing';a.target='_blank';a.rel='noreferrer noopener';status.append(a);
      }
    }
  }
  function magnify(dx=0,dy=0){
    if(img.hidden)return;
    scale=scale>1?1:2.25;x=-dx*(scale-1);y=-dy*(scale-1);paint();
  }
  zoom.onclick=()=>magnify();
  prev.onclick=()=>show(current-1);next.onclick=()=>show(current+1);
  close.onclick=()=>d.close();
  d.onclick=e=>{if(e.target===d)d.close();};
  d.onkeydown=e=>{
    e.stopPropagation();
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();show(current+(e.key==='ArrowLeft'?-1:1));}
  };
  const distance=()=>{const [a,b]=fingers.values();return Math.hypot(a.x-b.x,a.y-b.y)||1;};
  port.onpointerdown=e=>{
    if(e.button!==0||img.hidden||e.target.closest('button'))return;
    port.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(fingers.size===1)drag={x:e.clientX,y:e.clientY,left:x,top:y};
    else{drag=null;base=scale/distance();}
  };
  port.onpointermove=e=>{
    if(!fingers.has(e.pointerId))return;
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(fingers.size>=2)scale=Math.max(1,Math.min(6,base*distance()));
    else if(drag&&scale>1){x=drag.left+e.clientX-drag.x;y=drag.top+e.clientY-drag.y;}
    else return;
    paint();
  };
  port.onpointerup=port.onpointercancel=port.onlostpointercapture=e=>{
    if(!fingers.delete(e.pointerId)||!drag)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag=null;
    if(e.type!=='pointerup')return;
    if(scale===1&&Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))show(current+(dx<0?1:-1));
    else if(Math.hypot(dx,dy)<6){
      const box=port.getBoundingClientRect();
      magnify(e.clientX-box.left-box.width/2,e.clientY-box.top-box.height/2);
    }
  };
  d.onclose=()=>{reset();d.remove();};
  d.showModal();show(focus?Math.max(0,photos.findIndex(p=>p[0]===focus[0])):0,focus);
}
