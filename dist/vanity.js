// A compact CPU renderer for the orbit viewer and reusable, transparent
// board views. It uses the same procedural surface at every orientation.
import {buildVanity,canSpin,naturalPose} from './vanity-geometry.js';
export {canSpin,naturalPose};
const rad=Math.PI/180,limit=(x,a,b)=>x<a?a:x>b?b:x,wrap=x=>(Math.round(x)%360+540)%360-180;
const element=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const S=9,C=384,H=C*.5;
let response=null,grain=null;

// Tabulate a neutral studio in view space. Each per-pixel normal samples
// soft diffuse light, varnish, metal reflectance and the light strip color.
// The strips slide over rounded surfaces as the model rotates.
function studio(){
  if(response)return;
  response=new Float32Array(C*C*4);grain=new Float32Array(65536);
  let state=734845;
  for(let i=0;i<grain.length;i++){
    state=(Math.imul(state,1664525)+1013904223)>>>0;grain[i]=state/4294967296-.5;
  }
  const gauss=x=>Math.exp(-x*x);
  const band=(x,at,width,soft)=>1/(1+Math.exp((Math.abs(x-at)-width)/soft));
  for(let j=0;j<C;j++)for(let i=0;i<C;i++){
    const a=i*2/(C-1)-1,b=j*2/(C-1)-1,renorm=1/Math.max(1,Math.hypot(a,b));
    const x=a*renorm,y=b*renorm,z=Math.sqrt(Math.max(0,1-x*x-y*y));
    const key=limit(-.49*x+.572*y+.644*z,0,1),fill=limit(.91*x+.3*y+.28*z,0,1);
    const lambert=.677+.323*key+.119*fill+.032*y;
    const cap=gauss((x+.298)/.22)*gauss((y-.357)/.24);
    const right=gauss((x-.698)/.225)*gauss((y-.222)/.283);
    const side=band(x,-.42,.159,.045)*gauss(y/.7)+band(x,.616,.052,.043)*gauss((y-.04)/.73);
    const edge=(1-z)**3;
    const gloss=122*cap+53*right+35*side+23*gauss((x+.151)/.149)*gauss(y/.916)+31*edge;
    const rx=2*x*z,ry=2*y*z,rz=2*z*z-1,azimuth=Math.atan2(rx,rz)/2;
    const arc=Math.sin(azimuth);
    const tall=band(ry,0,.728,.105)*band(y,0,.796,.051),metalBands=(band(arc,-.4,.226,.032)*.734+
      band(arc,.492,.06,.023)*.653+band(arc,.765,.039,.016)*.705-
      band(arc,-.802,.104,.039)*.315-band(arc,.186,.067,.017)*.356)*tall;
    const metal=limit(.559+.171*y+.112*z+metalBands+.21*cap+.71*band(ry,.913,.088,.072)-.32*band(ry,-.54,.239,.088)-
      .136*gauss((y+.715)/.101),.153,1.386);
    const idx=4*(j*C+i);
    response[idx]=lambert;response[idx+1]=gloss;
    response[idx+2]=metal;response[idx+3]=Math.max(0,metal-1.02)*237+36*edge+20*cap;
  }
}

// Projection and shading are separate so an oblique view can be framed from
// actual 3D bounds. No image roll or precomputed angle sequence is involved.
function project(model,pose){
  const {v}=model,screen=model.screen??=new Float32Array(v.length);
  const [yaw,pitch]=pose;
  const ct=Math.cos(yaw*rad),st=Math.sin(yaw*rad),cp=Math.cos(pitch*rad),sp=Math.sin(pitch*rad);
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
  for(let j=0;j<v.length;j+=S){
    const z=v[j+2]*ct-v[j]*st,x=ct*v[j]+st*v[j+2],y=sp*z-cp*v[j+1];
    const nz=v[j+5]*ct-v[j+3]*st;
    screen[j]=x;screen[j+1]=y;screen[j+2]=cp*z+sp*v[j+1];
    screen[j+3]=ct*v[j+3]+st*v[j+5];screen[j+4]=cp*v[j+4]-sp*nz;
    screen[j+5]=cp*nz+sp*v[j+4];
    screen[j+6]=v[j+6];screen[j+7]=v[j+7];screen[j+8]=v[j+8];
    if(x<left)left=x;if(x>right)right=x;if(y<top)top=y;if(y>bottom)bottom=y;
  }
  return {left,top,right,bottom};
}
function draw(model,ctx,size,cx,cy){
  studio();
  const {screen:s,i,materials}=model;
  const {width:w,height:h}=ctx.canvas,area=w*h;
  let {depth,frame}=model;
  if(!depth||depth.length<area)depth=model.depth=new Float32Array(area);
  if(!frame||frame.width!==w||frame.height!==h)frame=model.frame=ctx.createImageData(w,h);
  const dst=frame.data;
  dst.fill(0);depth.fill(-1e6,0,area);
  for(let a=0;a<s.length;a+=S){s[a]=s[a]*size+cx;s[a+1]=s[a+1]*size+cy}
  for(let f=0;f<i.length;f+=4){
    const a=i[f]*S,b=i[f+1]*S,c=i[f+2]*S;
    const ax=s[a],ay=s[a+1],bx=s[b],by=s[b+1],xx=s[c],yy=s[c+1];
    const det=(bx-ax)*(yy-ay)-(by-ay)*(xx-ax);
    if(det>-.00001)continue;
    const left=Math.max(0,Math.ceil(Math.min(ax,bx,xx)-.5)),right=Math.min(w-1,Math.floor(Math.max(ax,bx,xx)-.5));
    const top=Math.max(0,Math.ceil(Math.min(ay,by,yy)-.5)),bottom=Math.min(h-1,Math.floor(Math.max(ay,by,yy)-.5));
    if(left>right||top>bottom)continue;
    const dx=(yy-ay)/det,dy=(ax-xx)/det,ex=(ay-by)/det,ey=(bx-ax)/det;
    const m=materials[i[f+3]],rgb=m.rgb,l=m.print;
    for(let y=top;y<=bottom;y++){
      let u=(left+.5-ax)*dx+(y+.5-ay)*dy,v=(left+.5-ax)*ex+(y+.5-ay)*ey;
      for(let x=left;x<=right;x++,u+=dx,v+=ex){
        const t=1-u-v;
        if(t<-.00001||u<-.00001||v<-.00001)continue;
        const k=y*w+x,z=t*s[a+2]+u*s[b+2]+v*s[c+2];
        if(z<depth[k])continue;
        depth[k]=z;
        const nx=t*s[a+3]+u*s[b+3]+v*s[c+3];
        const ny=t*s[a+4]+u*s[b+4]+v*s[c+4];
        const nz=t*s[a+5]+u*s[b+5]+v*s[c+5];
        const inv=(H-.5)/Math.sqrt(nx*nx+ny*ny+nz*nz+.00001);
        const idx=4*(((H+ny*inv)|0)*C+((H+nx*inv)|0));
        const lambert=response[idx],sheen=response[idx+1];
        const occlusion=t*s[a+8]+u*s[b+8]+v*s[c+8];
        let color=(lambert+(response[idx+2]-lambert)*m.metal)*occlusion;
        let highlight=(sheen*(1-m.metal)*m.gloss+response[idx+3]*m.metal)*occlusion;
        let lr=0,lg=0,lb=0;
        if(m.mirror){
          const stripe=(x-cx+.57*(y-cy))/size+.85*nx+.71*ny;
          const d=Math.max(0,1-Math.abs(stripe+.412)*2.5);
          color=.815+.13*nx+.078*ny+.025*stripe;
          highlight=61*d*d+31*Math.max(0,1-Math.abs(stripe-.15)*9);
        }
        if(l||m.grain>0){
          const tu=t*s[a+6]+u*s[b+6]+v*s[c+6],tv=t*s[a+7]+u*s[b+7]+v*s[c+7];
          if(m.grain>0){
            const iu=((tu+.5)*1604)|0,iv=((tv+10)*347)|0;
            const noise=grain[(iu&255)+((iv&255)<<8)];
            highlight+=m.grain*(noise*72+(noise>.446?47:0));
          }
          if(l&&Math.abs(tu)<l.span*.5&&tv>l.bottom&&tv<l.top){
            const tx=(((tu/l.span+.5)*l.w)|0),ty=((l.top-tv)*l.h/(l.top-l.bottom))|0;
            const index=4*(tx+ty*l.w),p=l.pixels,opacity=p[index+3]/255;
            if(opacity>0){
              color*=1-opacity;highlight=highlight*(1-opacity)+sheen*.057*opacity;
              const alpha=opacity*lambert*occlusion;
              lr=p[index]*alpha;lg=p[index+1]*alpha;lb=p[index+2]*alpha;
            }
          }
        }
        const off=k*4;
        dst[off]=rgb[0]*color+highlight+lr;
        dst[off+1]=rgb[1]*color+highlight+lg;
        dst[off+2]=rgb[2]*color+highlight+lb;
        dst[off+3]=255;
      }
    }
  }
  ctx.putImageData(frame,0,0);
}
function angles(p,pose){
  return Array.isArray(pose)&&pose.length===2&&pose.every(Number.isFinite)?
    [wrap(pose[0]),limit(Math.round(pose[1]),-90,90)]:naturalPose(p);
}

// Preserve physical scale when a foreshortened end replaces a tall side view.
// A board stores the long edge of the current crop, not a mesh transform.
export function poseRatio(p,from,to){
  const model=buildVanity(p);
  function length(pose){
    const {left,right,top,bottom}=project(model,angles(p,pose));
    return Math.max(right-left,bottom-top);
  }
  return length(to)/length(from);
}

// Return a tightly framed, transparent object. Passing createCanvas as the
// fourth argument allows the CLI to generate identical poses under Node.
export function vanityShot(p,pose=null,size=600,canvas=element){
  const model=buildVanity(p,canvas);
  const {left,top,right,bottom}=project(model,angles(p,pose));
  const edge=limit(Math.round(size)||600,48,1800),aa=edge<=820?2:1;
  const span=Math.max(right-left,bottom-top),scale=(edge-2)/span;
  const w=Math.min(edge,Math.ceil((right-left)*scale)+2),h=Math.min(edge,Math.ceil((bottom-top)*scale)+2);
  const raw=canvas(w*aa,h*aa);
  draw(model,raw.getContext('2d'),scale*aa,(w-scale*(right+left))*.5*aa,(h-scale*(top+bottom))*.5*aa);
  if(aa===1)return raw;
  const out=canvas(w,h),ctx=out.getContext('2d');
  ctx.imageSmoothingQuality='high';ctx.drawImage(raw,0,0,w,h);
  // Mobile browsers can hold onto a canvas backing store past the frame.
  // Release the oversampled copy before posing the next object on the board.
  raw.width=1;raw.height=1;
  return out;
}

// Keep the orbit center and apparent object size steady. The initial pose
// sets the scale. Only reduce it when an extremity would leave the viewport.
function scaleFor(box,w,h){
  return .445*Math.min(w/Math.max(-box.left,box.right),h/Math.max(-box.top,box.bottom));
}
export function renderVanity(ctx,model,orbit,home,zoom=1,panX=0,panY=0){
  const {width:w,height:h}=ctx.canvas;
  const box=project(model,orbit);
  const scale=Math.min(scaleFor(home||box,w,h),scaleFor(box,w,h));
  draw(model,ctx,scale*zoom,(.5+panX)*w,(.5+panY)*h);
}

// The canvas should have an explicit CSS width and height. All coordinates
// and pose values are independent of CSS size and device pixel ratio.
// Call destroy() before detaching the canvas.
export function mountVanity(canvas,p,pose=null,onChange=null){
  const ctx=canvas.getContext('2d'),events=new AbortController(),pointers=new Map();
  const scratch=element(1,1),buffer=scratch.getContext('2d');
  const was={cursor:canvas.style.cursor,action:canvas.style.touchAction,focus:canvas.getAttribute('tabindex'),label:canvas.getAttribute('aria-label')};
  const bind=(el,name,fn)=>el.addEventListener(name,fn,{signal:events.signal,passive:false});
  let product=p,model=buildVanity(product,element),home=project(model,naturalPose(p));
  let camera=angles(p,pose),zoom=1,panX=0,panY=0,pend=0,timer,done=false,lastTap=null,start=null;
  canvas.style.touchAction='none';canvas.style.cursor='grab';
  if(was.focus===null)canvas.tabIndex=0;
  if(!was.label)canvas.setAttribute('aria-label','3D product. Drag or use arrow keys to turn. Pinch or use plus and minus to zoom. Home resets.');
  function orbit(){return camera.map(wrap)}
  function paint(fast=false){
    if(done)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const density=Math.max(1,window.devicePixelRatio||1);
    const res=Math.min(density,Math.sqrt(1e6/(w*h)),1450/Math.max(w,h));
    const width=Math.max(1,Math.round(w*res)),height=Math.max(1,Math.round(h*res));
    if(canvas.width!==width||canvas.height!==height){
      canvas.width=width;canvas.height=height;
    }
    // Render quickly during motion. Restore the full antialiased surface
    // after a short pause without changing the view or fitting the camera.
    const samples=fast?Math.min(res,Math.sqrt(155000/(w*h)),585/Math.max(w,h)):
      Math.min(Math.max(2,res),Math.sqrt(1550000/(w*h)),1600/Math.max(w,h));
    const rw=Math.max(1,Math.round(w*samples)),rh=Math.max(1,Math.round(h*samples));
    if(scratch.width!==rw||scratch.height!==rh){scratch.width=rw;scratch.height=rh}
    renderVanity(buffer,model,camera,home,zoom,panX,panY);
    ctx.clearRect(0,0,width,height);
    ctx.imageSmoothingQuality=fast?'low':'high';ctx.drawImage(scratch,0,0,width,height);
  }
  function update(slow=false){
    if(done)return;
    clearTimeout(timer);
    if(!pend)pend=requestAnimationFrame(()=>{pend=0;paint(true)});
    timer=setTimeout(()=>{if(pend)cancelAnimationFrame(pend);pend=0;paint()},slow?44:135);
    if(typeof onChange==='function')onChange(orbit(),zoom);
  }
  function reset(){
    camera=naturalPose(product);zoom=1;panX=panY=0;update(true);
  }
  function turn(x,y=0){
    if(!Number.isFinite(x)||!Number.isFinite(y))return;
    camera=[(camera[0]+x)%360,limit(camera[1]+y,-90,90)];update();
  }
  function zoomAt(factor,x=0,y=0){
    if(!Number.isFinite(factor)||factor<=0)return;
    const to=limit(zoom*factor,.8,4.5);
    panX=x-(x-panX)*to/zoom;panY=y-(y-panY)*to/zoom;
    zoom=to;boundPan();update();
  }
  function boundPan(){
    const m=Math.max(0,zoom-1)*.41;
    panX=limit(panX,-m,m);panY=limit(panY,-m,m);
  }
  function setProduct(next,pose=null){
    if(done||!canSpin(next))return;
    if(product.id!==next.id||pose){camera=angles(next,pose);zoom=1;panX=panY=0}
    product=next;model=buildVanity(product,element);
    home=project(model,naturalPose(product));update(true);
  }
  function pair(){
    const [a,b=a]=pointers.values();
    return {x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,dist:Math.max(2,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  function current(input){return {x:input.clientX,y:input.clientY}}
  bind(canvas,'pointerdown',ev=>{
    if(ev.button>0||pointers.size>=2)return;
    canvas.setPointerCapture(ev.pointerId);canvas.style.cursor='grabbing';
    pointers.set(ev.pointerId,current(ev));
    start=pointers.size===1?current(ev):null;
  });
  bind(canvas,'pointermove',ev=>{
    if(!pointers.has(ev.pointerId))return;
    const prev=pair(),rect=canvas.getBoundingClientRect();
    pointers.set(ev.pointerId,current(ev));
    const cur=pair(),dx=cur.x-prev.x,dy=cur.y-prev.y;
    if(start&&Math.hypot(ev.clientX-start.x,ev.clientY-start.y)>6)start=null;
    if(pointers.size===2||ev.shiftKey){
      panX+=dx/rect.width;panY+=dy/rect.height;
      zoomAt(cur.dist/prev.dist,(cur.x-rect.left)/rect.width-.5,(cur.y-rect.top)/rect.height-.5);
    }else{
      const speed=220/Math.max(205,Math.min(rect.width,rect.height));
      turn(dx*speed,dy*speed*.83);
    }
  });
  const stop=ev=>{
    if(!pointers.delete(ev.pointerId))return;
    if(!pointers.size){
      canvas.style.cursor='grab';
      if(start&&ev.type==='pointerup'){
        if(lastTap&&ev.timeStamp-lastTap.t<370&&Math.hypot(ev.clientX-lastTap.x,ev.clientY-lastTap.y)<22){
          reset();lastTap=null;
        }else lastTap={...current(ev),t:ev.timeStamp};
      }else lastTap=null;
      start=null;
    }
  };
  for(const type of ['pointerup','pointercancel','lostpointercapture'])bind(canvas,type,stop);
  bind(canvas,'wheel',ev=>{
    ev.preventDefault();
    const r=canvas.getBoundingClientRect(),delta=ev.deltaY*(ev.deltaMode?18:1);
    zoomAt(Math.exp(limit(-delta*(ev.ctrlKey?.008:.002),-.54,.54)),(ev.clientX-r.left)/r.width-.5,(ev.clientY-r.top)/r.height-.5);
  });
  bind(canvas,'keydown',ev=>{
    if(ev.ctrlKey||ev.metaKey||ev.altKey)return;
    const k=ev.key,moves={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,10],ArrowDown:[0,-10]};
    if(Object.hasOwn(moves,k))turn(...moves[k]);
    else if(k==='Home'||k==='0')reset();
    else if(k==='+'||k==='=')zoomAt(1.2);
    else if(k==='-'||k==='_')zoomAt(1/1.2);
    else return;
    ev.preventDefault();ev.stopPropagation();
  });
  const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(()=>update(true));
  if(observer)observer.observe(canvas);else bind(window,'resize',()=>update(true));
  paint(true);update();
  const destroy=()=>{
    if(done)return;
    done=true;events.abort();observer?.disconnect();clearTimeout(timer);cancelAnimationFrame(pend);
    pointers.clear();model=null;scratch.width=1;scratch.height=1;
    canvas.style.touchAction=was.action;canvas.style.cursor=was.cursor;
    if(!was.label)canvas.removeAttribute('aria-label');
    if(was.focus===null)canvas.removeAttribute('tabindex');
  };
  return {destroy,turn,zoom:zoomAt,pose:orbit,setProduct,reset};
}
