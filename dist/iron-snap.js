// Photo poses in the same camera convention as iron.js. The two polar
// views can roll with the camera, so the toe never has to flip on release.
import {gallery,rearView} from './iron-sources.js?v=8';
const frontView='https://cdn11.bigcommerce.com/s-yw2pxvv7b5/images/stencil/1280x1280/products/19941/64622/3F_8111__01683.1788048212.jpg?c=4';
const overhead='https://cdn.shopify.com/s/files/1/0730/0929/9798/files/RedWingShoesAmberHarness8111LeatherIronRangerBootsTop.png?v=1796821645&width=1000';
const half=Math.PI/2;
// Curves cut only the adjacent shoe and cast shadow from a pair. The rest
// of the perimeter comes from the live photo, including the eyelet holes.
const profile={source:gallery[0],box:[199,424,886,556],
  clip:'M195 410H1090V910L1007 933 Q865 979 740 973 Q685 976 638 965 Q531 929 454 930 L454 963 440 966 440 978 Q273 977 206 958Z'};
const quarter={source:gallery[2],box:[180,422,721,553],
  clip:'M178 410H405 Q418 445 421 458 L427 471.5 C452.5 469.5 470 472 471.5 484 L473 495 Q478.5 495.5 475.5 512 Q476.5 520.5 464.5 522 C470.5 529.5 474 538.5 476 549 Q484.5 546 485 557.5 L484.5 566.5 Q490 572 491 591 Q502.5 589.5 499 611 L513.5 630.5 Q522.5 623.5 522 636.5 L542.5 655.5 Q559 650 556.5 664.5 L586 684 Q597.5 677.5 598 688 L612.5 693.5 Q630 691 632.5 703.5 Q659 727.5 657.5 752.5 L703.5 774.5 L730 783 C804 755 864 792 870 873 L891 874 899 910 Q845 936 763 949 Q662 978 470 972 Q411 968 368 937 Q329 915 282 911 L282 956 Q220 951 185 937Z'};
const rearQuarter={source:gallery[3],box:[99,428,744,553],scale:1.027,
  clip:'M82 410H817L811 468C807 537 793 610 800 677C809 741 844 827 822 881L835 884L839 962Q742 984 572 975L571 932Q511 923 417 945Q330 974 222 949Q139 931 103 900Z'};
const heel={source:rearView,box:[483,218,358,701],format:[960,960],alpha:true};
const front={source:frontView,box:[214,0,202,368],format:[416,400],
  clip:'M213 0H416V359 Q349 375 220 361Z'};
const top={source:overhead,box:[457,90,258,723],format:[900,900],alpha:true,polar:1,polarYaw:-half,axis:[711,-5.5,1]};
const sole={source:gallery[4],box:[405,109,366,979],polar:-1,polarYaw:half};
export const photoPoses=[
  {label:'Side',yaw:.02,pitch:-.067,crop:{...profile,scale:1.02},mirror:true},
  {label:'Quarter',yaw:.65,pitch:-.02,crop:{...quarter,scale:1.02},mirror:true},
  {label:'Front',yaw:half-.055,pitch:.245,crop:front},
  {label:'Quarter',yaw:Math.PI-.76,pitch:.052,crop:quarter},
  {label:'Side',yaw:Math.PI-.066,pitch:-.034,crop:{...profile,scale:1.02}},
  {label:'Back quarter',yaw:-Math.PI+.424,pitch:-.018,crop:rearQuarter,mirror:true},
  {label:'Heel',yaw:-half-.044,pitch:.112,crop:heel},
  {label:'Back quarter',yaw:-.594,pitch:-.018,crop:rearQuarter},
  {label:'Top',pitch:half,crop:top},
  {label:'Sole',pitch:-half,crop:sole}
];
export function nearestPhoto(yaw,pitch,targets=photoPoses){
  let score=-Infinity,pose;
  for(const target of targets){
    const delta=(target.yaw??yaw)-yaw;
    const dot=Math.cos(pitch)*Math.cos(target.pitch)*Math.cos(delta)+Math.sin(pitch)*Math.sin(target.pitch);
    if(dot>score){
      pose={...target,yaw:yaw+Math.atan2(Math.sin(delta),Math.cos(delta))};
      score=dot;
    }
  }
  // Sparse galleries leave some views unsupported. A distant photo
  // would turn the shoe away from the detail the shopper is inspecting.
  return targets!==photoPoses&&score<Math.cos(.48)?null:pose;
}

// Preserve pale highlights inside the boot. Only remove near-neutral
// pixels reachable from the edges. Scan inward from each side of the
// silhouette without allocating a flood-fill queue on the phone.
export function maskSurround(a,w,h,alpha){
  if(alpha){
    for(let i=3;i<a.length;i+=4)a[i]=Math.min(255,(a[i]-147)*3);
    return;
  }
  function edge(start,step,n){
    for(let k=0,i=start;k<n;k++,i+=step){
      if(!a[i+3])continue;
      const gray=Math.min(a[i],a[i+1],a[i+2]);
      if(gray<149)break;
      a[i+3]=Math.min(a[i+3],(205-gray)*4.55);
    }
  }
  for(let y=0;y<h;y++){
    edge(4*y*w,4,w);edge(4*((y+1)*w-1),-4,w);
  }
  for(let x=0;x<w;x++){
    edge(4*x,4*w,h);edge(4*((h-1)*w+x),-4*w,h);
  }
}

// Only one cropped photograph survives decoding. The backing store is
// independent of screen magnification. Retry at catalog size on failure.
async function download(crop,signal,preview){
  const get=source=>fetch(source,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal});
  if(preview&&crop.source.includes('1200x1200')){
    const small=await get(crop.source.replace('1200x1200','300x300')).catch(()=>null);
    if(small?.ok)return small.blob();
    signal.throwIfAborted();
  }else if(!preview&&!crop.format){
    const big=await get(crop.source.replace('1200x1200','2400x2400')).catch(()=>null);
    if(big?.ok)return big.blob();
    signal.throwIfAborted();
  }
  const res=await get(crop.source);
  if(!res.ok)throw Error('Photo unavailable');
  return res.blob();
}
export async function cropPhoto(crop,signal,preview=false,downloads){
  const request=downloads?.get(crop.source)??download(crop,signal,preview);
  downloads?.set(crop.source,request);
  const blob=await request;
  signal.throwIfAborted();
  const url=URL.createObjectURL(blob),img=new Image();
  try{
    img.src=url;await img.decode();signal.throwIfAborted();
    const [w,h]=crop.format??[1200,1200],[x,y,cw,ch]=crop.box;
    if(Math.abs(img.naturalWidth/img.naturalHeight-w/h)>.01)throw Error('Unexpected photo format');
    const scale=Math.min(preview?144/Math.max(cw,ch):2,img.naturalWidth/w);
    const c=document.createElement('canvas');
    c.width=Math.round(cw*scale);c.height=Math.round(ch*scale);
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.scale(scale,scale);ctx.translate(-x,-y);
    if(crop.clip)ctx.clip(new Path2D(crop.clip));
    ctx.drawImage(img,0,0,w,h);
    if(crop.detail||crop.scene)return c;
    const frame=ctx.getImageData(0,0,c.width,c.height);
    maskSurround(frame.data,c.width,c.height,crop.alpha);
    ctx.putImageData(frame,0,0);
    return c;
  }finally{URL.revokeObjectURL(url);img.removeAttribute('src');}
}

// The reference card leaves room for the return control. Rendering,
// anchored zoom and resize all use this same photo coordinate system.
export function photoViewport(target,w,h){
  const reference=target?.presentation==='reference';
  return {width:reference?Math.max(48,w-28):w,height:reference?Math.max(48,h-76):h,
    x:w/2,y:h/2-(reference?18:0)};
}

// The native toe direction belongs to the source. The projected rectangle,
// not the unrotated JPEG, sets the zoom, pan limits and resize ratio.
export function orientedCrop({crop,yaw},width=crop.box[2],height=crop.box[3]){
  const {polar=0,polarYaw=-half*polar}=crop;
  const turn=polar*(polarYaw-(yaw??polarYaw));
  const rotation=Math.atan2(Math.sin(turn),Math.cos(turn));
  const a=Math.abs(Math.cos(rotation)),b=Math.abs(Math.sin(rotation));
  const w=width*a+height*b,h=height*a+width*b;
  return {rotation,w,h,aspect:w/h};
}

export function referenceWindow(target,view,w,h,width=target.crop.box[2],height=target.crop.box[3]){
  const rect=orientedCrop(target,width,height);
  const viewport=photoViewport(target,w,h);
  const win=detailWindow(target.start??view,view,viewport.width,viewport.height,rect.aspect);
  return {x:viewport.x+win.x,y:viewport.y+win.y,scale:win.size/rect.h,rotation:rect.rotation,
    width:win.size*rect.aspect,height:win.size};
}

// Use one pan/zoom window for the photograph and its 3D comparison.
export function detailWindow(start,view,w,h,aspect=1){
  const ratio=Math.max(1,view.zoom/start.zoom);
  const size=.974*Math.min(w/aspect,h);
  const edgeY=(ratio-1)*size/2,edgeX=edgeY*aspect;
  const clamp=(t,edge)=>Math.max(-edge,Math.min(edge,t));
  return {x:clamp(view.x-start.x*ratio,edgeX),y:clamp(view.y-start.y*ratio,edgeY),size:size*ratio};
}

// Store the visible pan, not an invisible overshoot beyond the image.
// Keeping the start offset preserves a registered macro's camera.
export function clampPhotoView(start,view,w,h,aspect=1){
  const ratio=Math.max(1,view.zoom/start.zoom),win=detailWindow(start,view,w,h,aspect);
  return {...view,x:start.x*ratio+win.x,y:start.y*ratio+win.y};
}

// A pending image must never replace a newer pose. A short return drag
// to the same view reuses the one already decoded crop.
export function photoLayer(port,badge,redraw,decode=cropPhoto){
  let current,request,ready,photo;
  function hide(){
    request?.abort();current=request=ready=null;
    badge.textContent='3D';
    port.classList.remove('photographic');
    port.classList.remove('macroPhoto');
    port.classList.remove('referencePhoto');
    port.classList.remove('overheadPhoto');
    port.style?.setProperty('--detail-window','none');
  }
  function dispose(){
    hide();
    if(photo){photo.remove();photo.width=0;photo=null;}
  }
  async function load(target){
    if(photo?.crop===target.crop){hide();current=ready=target;return;}
    dispose();current=target;
    request=new AbortController();
    const {signal}=request;
    badge.textContent='Loading · '+target.label;
    try{
      const c=await decode(target.crop,signal);
      if(signal.aborted||current!==target){c.width=0;return;}
      photo=c;photo.crop=target.crop;photo.id='modelPhoto';photo.setAttribute('aria-hidden','true');
      port.append(c);ready=target;redraw();
    }catch{if(!signal.aborted)badge.textContent='3D · Photo unavailable';}
  }
  function show(x,y,w,h,view){
    if(!ready)return;
    const {yaw,crop,mirror}=ready;
    if(ready.presentation==='reference'){
      const win=referenceWindow(ready,view,port.clientWidth,port.clientHeight,photo.width,photo.height);
      photo.style.width=photo.width*win.scale+'px';photo.style.height=photo.height*win.scale+'px';
      photo.style.transform='translate3d('+win.x+'px,'+win.y+'px,0) translate(-50%,-50%) rotate('+win.rotation+'rad)';
      if(crop.polar)port.classList.add('overheadPhoto');
      const text='Photo · '+ready.label+(mirror?' · Mirrored':ready.pair?' · '+ready.pair:'');
      if(badge.textContent!==text)badge.textContent=text;
      port.style?.setProperty('--detail-window','none');
      port.classList.add('referencePhoto');port.classList.add('photographic');
      return;
    }
    if(crop.detail||crop.scene){
      const start=ready.start??view;
      const aspect=photo.width/photo.height;
      const win=detailWindow(start,view,port.clientWidth,port.clientHeight,aspect);
      if(crop.detail){
        const x=(port.clientWidth-win.size)/2,y=(port.clientHeight-win.size)/2;
        const inset=[y+win.y,x-win.x,y-win.y,x+win.x].map(a=>Math.max(0,a)+'px').join(' ');
        port.style?.setProperty('--detail-window','inset('+inset+' round 10px)');
      }else port.style?.setProperty('--detail-window','none');
      photo.style.width=win.size*aspect+'px';photo.style.height=win.size+'px';
      photo.style.transform='translate3d('+(port.clientWidth/2+win.x)+'px,'+(port.clientHeight/2+win.y)+'px,0) translate(-50%,-50%)';
      const text='Photo · '+ready.label+(ready.pair?' · '+ready.pair:'');
      if(badge.textContent!==text)badge.textContent=text;
      port.classList.add('macroPhoto');port.classList.add('photographic');
      return;
    }
    const rect=orientedCrop(ready,photo.width,photo.height),rotation=rect.rotation;
    const scale=(crop.scale??1)*Math.min(w/rect.w,h/rect.h);
    photo.style.width=photo.width*scale+'px';
    photo.style.height=photo.height*scale+'px';
    photo.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) rotate('+rotation+'rad) scaleX('+(mirror?-1:1)+')';
    const text='Photo · '+ready.label+(mirror?' · Mirrored':ready.pair?' · '+ready.pair:'');
    if(badge.textContent!==text)badge.textContent=text;
    port.classList.add('photographic');
    if(!crop.polar){
      // Keep the shadow in contact with the photographed heel or ball.
      const width=photo.width*scale,height=photo.height*scale;
      const rise=crop.roll??(crop===rearQuarter?.025:crop===quarter?-.02:0);
      return {x,y:y+height*.478,w:width*1.04,roll:rise*(mirror?-1:1)};
    }
  }
  return {hide,load,show,dispose};
}
