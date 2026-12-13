// Photo destinations are independent of fitting inputs. An alternate
// pair or a mirrored view is identified before AND after a snap.
import {photoPoses,cropPhoto,detailWindow,referenceWindow,orientedCrop} from './iron-snap.js?v=21';
import {aim} from './iron-views.js?v=17';
import {projectedBounds} from './inspection.js?v=10';
const half=Math.PI/2;
const keys=label=>label.toLowerCase().replaceAll(' ','-');
export function photoTour(spec){
  const g=spec.gallery,iron=spec.id==='iron',black=spec.id==='black';
  // Only these studio views have a fitted single-boot camera and crop.
  // A shared label, retailer or finish does not register another shoot.
  const registered=new Set([g[0],g[2],g[3],g[4]]);
  const targets=(spec.poses??photoPoses).map(p=>({...p,key:keys(p.label)+(p.mirror?'-mirror':''),
    presentation:registered.has(p.crop.source)&&!p.crop.scene&&!p.pair?'aligned':'reference'}));
  const push=(key,label,yaw,pitch,crop,extra={})=>targets.push({key,label,yaw,pitch,crop,presentation:'reference',...extra});
  if(black){
    const [front,back]=spec.references;
    const tied={pair:'Tied',credit:front.credit};
    push('front','Front',half,.32,{source:front.source,box:[433,72,519,985],format:[2000,1125]},tied);
    push('heel','Heel',-half,.145,{source:back.source,box:[476,90,524,957],format:[2000,1125]},tied);
    push('top','Top',undefined,half,{source:'https://www.caineclothiers.com/cdn/shop/products/redwing_3345_5_740x.jpg?v=1767494279',
      box:[176,76,181,571],format:[740,740],polar:1,polarYaw:half,axis:[558,1.5,-.5]},{credit:'Caine Clothiers',pair:'Tied'});
    // Keep the two staggered toes together in this shot.
    push('pair','Pair',.035,.06,{source:front.source.replace('_Front.jpg','_Left.jpg'),
      box:[280,0,1440,1125],format:[2000,1125],scene:true},tied);
  }
  if(spec.id==='copper'){
    const shot=n=>'https://reservesupplycompany.com/cdn/shop/products/red-wing-blacksmith-3343-'+n+'.jpg?v=1663354375';
    const tied={pair:'Tied',credit:'Reserve Supply Company'};
    push('front','Front',half,.145,{source:shot(2),box:[112,102,976,976],format:[1200,1200],scene:true},tied);
    push('heel','Heel',-half,.136,{source:shot(3),box:[176,192,417,765],format:[1200,1200]},tied);
    push('pair','Pair',.075,.067,{source:shot(4),box:[121,345,966,644],format:[1200,1200],scene:true},tied);
  }
  if(spec.id==='briar'){
    const pair=n=>({source:'https://stuf-f.com/cdn/shop/products/red-wing-blacksmith-3340-briar-oil-slick-'+n+'.jpg?v=1706332145',
      box:[0,0,1512,1512],format:[1512,1512],scene:true});
    const studio={credit:'stuf|f',pair:'Pair'};
    push('front','Front',half,.65,pair(5),studio);
    push('heel','Heel',-2.04,.19,pair(4),studio);
  }
  // Independent studio shoots. Estimate a camera from hook and eyelet
  // centers and the outline of the foreground boot. [scale, origin X, Y]
  // are in source pixels. Loose shafts and two-boot scenes stay references.
  const opening={
    black:[2.38,.39,538,474,607],
    copper:[.63,.84,517,719,660],
    briar:[1.88,.30,590,588,636],
    iron:[2,.42,499,441,599]
  }[spec.id];
  const detailShots=new Map([[g[black?7:6],opening]]);
  if(spec.id==='briar')detailShots.set(g[7],[2.47,1.17]);
  // A detail of a registered view uses its actual parent camera. A
  // reference shares direction with its shoot but has no fitted parent.
  function macro(key,label,yaw,pitch,index,x,y,size,point,z=2.3,extra={}){
    const source=typeof index==='string'?index:g[index];
    const crop={source,box:[x,y,size,size],detail:true};
    if(typeof index==='string')crop.format=extra.format??[2000,1125];
    const shot=targets.find(t=>!t.crop.detail&&!t.mirror&&t.crop.source===source);
    const parent=shot?.presentation==='aligned'?shot:undefined;
    let placement;
    if(shot){
      yaw=shot.yaw??shot.crop.polarYaw;
      pitch=shot.pitch;
    }else if(detailShots.has(source)){
      const [a,p,...camera]=detailShots.get(source);
      yaw=a;pitch=p;
      if(camera.length)placement=camera;
      // The Copper opening belongs to the second boot on the left.
      if(key==='collar'&&spec.id==='copper')placement=[496,505,497];
    }
    if(key==='instep')placement=black?[844,1135,519]:[552,627,597];
    if(key==='toe'&&spec.id==='briar')placement=[896,60,368];
    push(key,label,yaw,pitch,crop,{focus:[key,yaw,pitch,...point,z],parent,placement,
      presentation:parent?'aligned':'reference',...extra});
  }
  // In the 8111 crop the turns of the thread span about 6% more of the
  // frame than the whole-boot calibration predicts. Scale around the
  // middle stitch without changing the photo or the physical mesh.
  macro('heel-seam','Heel seam',-.96,.22,3,iron?486:465,iron?541:566,iron?308:335,[282,732,70],2.3,
    iron?{registration:[1.06,.56,.62]}:{});
  macro('heel-stack','Heel stack',-1.13,-.27,3,iron?502:526,737,332,[312,910,48],2.05);
  // Use the other photographed boot's heel counter when turning around
  // the far side. It is a labeled detail, never a synthetic full side.
  if(!iron){
    const rear=targets.find(t=>t.key==='heel');
    if(rear?.credit){
      const box=black?[1041,453,465]:spec.id==='copper'?[600,457,440]:[673,522,764];
      macro('counter','Heel panel',-2.23,.095,rear.crop.source,...box,[258,752,-40],2.08,
        {credit:rear.credit,pair:rear.pair,format:rear.crop.format});
    }
    const side=targets.find(t=>t.key==='pair');
    if(side){
      const box=black?[661,245,654]:[386,398,432];
      macro('instep','Instep',.73,.27,side.crop.source,...box,[651,679,52],2.14,
        {credit:side.credit,pair:side.pair,format:side.crop.format});
    }
  }
  macro('welt','Welt',-.19,-.25,3,iron?87:98,705,338,[929,903,82],2.15);
  // The same slot spans a side seam, heel strip or curved counter.
  const stitching={
    iron:[3.1,.05,[565,713,-105],3.18],
    black:[-1.96,.02,[252,665,-62],5.4],
    copper:[-.94,.02,[267,724,65],4.6],
    briar:[2.96,.09,[445,787,-108],4.15]
  }[spec.id];
  macro('quarter-seam','Stitching',stitching[0],stitching[1],5,0,0,1200,stitching[2],stitching[3]);
  macro('eyelet','Eyelets',2.59,.37,2,iron?369:403,iron?585:581,190,[720,756,-83],2.48);
  const hook=iron?7:black?6:spec.macro;
  if(hook!=null)macro('hardware','Hooks',black?.99:.55,black?.20:.08,hook,0,0,1200,iron?[552,582,45]:[562,582,38],black?2.96:2.76);
  else macro('hardware','Hooks',2.19,.37,0,406,420,268,[564,567,-62],2.27);
  if(hook!=null)macro('braid','Laces',black?.99:.55,black?.20:.08,hook,iron?75:black?133:293,iron?551:black?213:489,590,black?[541,549,8]:[596,632,35],5.1);
  else macro('braid','Laces',1.78,.63,2,322,475,215,[654,667,-27],2.28);
  if(black){
    const [front,back]=spec.references,extra={pair:'Tied',credit:front.credit};
    macro('facing','Lower laces',half,.31,front.source,465,358,514,[767,743,-11],1.75,extra);
    macro('tongue','Tongue',-1.584,.38,back.source,544,0,395,[482,476,-16],2.32,extra);
  }else{
    macro('facing','Lower laces',half,.32,2,iron?357:396,615,264,[755,748,-10],1.98);
    macro('tongue','Tongue',1.24,.69,6,iron?256:spec.macro===null?372:620,iron?274:spec.macro===null?281:272,iron?330:370,[493,506,-10],2.02);
  }
  if(iron)macro('toe','Toe cap',1.92,.2,2,494,646,414,[930,810,-17],1.95);
  else if(spec.macro===null)macro('toe','Toe leather',1.92,.24,7,0,0,1200,[947,825,-15],1.75);
  else macro('toe','Toe leather',1.92,.24,black?7:6,black?453:308,black?591:589,black?426:475,[947,825,-15],1.75);
  if(!iron){
    const loose=spec.macro===null;
    macro('collar',loose?'Loose laces':'Opening',.86,.92,loose?6:black?7:6,loose?166:black?134:437,loose?236:black?176:92,loose?810:black?562:434,[425,534,-12],1.52);
  }
  macro('tread','Tread',undefined,-half,4,390,349,420,[773,954,2],2.1);
  macro('mark','Sole mark',undefined,-1.22,4,iron?448:460,553,258,[529,949,-16],2.6);
  // Keep neighboring rear details together on the rail even where the
  // gallery originally placed the sole between two photos of the heel.
  const order=['side','quarter','front','quarter-mirror','instep','pair','side-mirror','back-quarter',
    'heel-seam','heel-stack','heel','counter','back-quarter-mirror','welt','quarter-seam','eyelet','hardware',
    'braid','facing','tongue','collar','top','toe','sole','tread','mark'];
  return targets.sort((a,b)=>order.indexOf(a.key)-order.indexOf(b.key));
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function detailProjection(target,vertices,view,w,h){
  const {parent,focus,crop,yaw,pitch}=target;
  const win=detailWindow(target.start??view,view,w,h);
  if(!parent){
    const size=win.size*focus[6];
    const point=aim(focus,size);
    return {yaw,pitch,size,x:win.x+point.x,y:win.y+point.y};
  }
  const a=parent.yaw??parent.crop.polarYaw,p=parent.pitch;
  const bounds=projectedBounds(vertices,a,p);
  const [left,top,width,height]=parent.crop.box;
  const [x,y,span]=crop.box;
  const [factor,u,v]=target.registration??[1,.5,.5];
  const scale=win.size*factor/span;
  const size=scale/((parent.crop.scale??1)*Math.min(bounds.w/width,bounds.h/height));
  return {yaw:a,pitch:p,size,
    x:win.x+scale*(left+width/2-x-span/2)-bounds.cx*size+win.size*(1-factor)*(u-.5),
    y:win.y+scale*(top+height/2-y-span/2)-bounds.cy*size+win.size*(1-factor)*(v-.5)};
}
// At a pole, the whole projection rotates rigidly except for the
// renderer's yaw-dependent focal length. An axis-aligned bounding box
// gets longer at 45 degrees even when the actual sole does not.
function focal(yaw){return 1+.059*Math.sin(yaw)**2;}
function turnOffset(x,y,r){
  return {x:x*Math.cos(r)-y*Math.sin(r),y:x*Math.sin(r)+y*Math.cos(r)};
}
// Fit the original sole once, then roll its center and extent with the
// model. Leave zoom, user pan and the unrotated photo fit unchanged.
export function soleWindow(target,native,projection){
  const {crop,yaw}=target,[,,width,height]=crop.box;
  const rect=orientedCrop(target);
  const size=projection.size*focal(crop.polarYaw)/focal(yaw);
  const center=turnOffset(native.cx*size,native.cy*size,rect.rotation);
  const scale=Math.min(native.w/width,native.h/height)*size;
  return {x:projection.x+center.x,y:projection.y+center.y,w:rect.w*scale,h:rect.h*scale};
}
// Hold and drag should reveal the photographed part at the same scale,
// even though a second pair can only be compared approximately.
export function referenceProjection(target,vertices,view,w,h){
  const {yaw,pitch,focus,placement,crop}=target;
  const win=referenceWindow(target,view,w,h);
  let x=win.x-w/2,y=win.y-h/2,size;
  if(crop.axis){
    // The tied pair is narrower than the model. Match the measured
    // toe-to-heel length and center in crop pixels, with no stretching.
    const [length,u,v]=crop.axis;
    const native=projectedBounds(vertices,crop.polarYaw,pitch);
    const s=length*win.scale/native.h;
    size=s*focal(yaw)/focal(crop.polarYaw);
    const center=turnOffset(u*win.scale-native.cx*s,v*win.scale-native.cy*s,win.rotation);
    x+=center.x;y+=center.y;
  }else if(placement){
    const [s,u,v]=placement,[left,top,width,height]=crop.box;
    size=s*win.scale;
    x+=(u-left-width/2)*win.scale;
    y+=(v-top-height/2)*win.scale;
  }else if(focus){
    size=win.width*focus[6];
    const at=aim(focus,size);
    x+=at.x;y+=at.y;
  }else{
    const b=projectedBounds(vertices,yaw,pitch);
    size=Math.min(win.width/b.w,win.height/b.h);
    if(crop.scene&&target.key!=='pair'){
      // Match the offset of the chosen boot in a two-boot scene.
      size*=target.key==='heel'?.84:target.pair==='Pair'?.70:.78;
      x+=win.width*(target.key==='heel'?.17:target.pair==='Pair'?-.13:-.22);
    }
    x-=b.cx*size;y-=b.cy*size;
  }
  return {yaw,pitch,size,x,y};
}

export function targetAtAngle(target,yaw){
  if(!target)return null;
  const a=yaw+wrap((target.yaw??yaw)-yaw);
  const focus=target.focus?.slice();
  if(focus)focus[1]=a;
  return {...target,yaw:a,focus};
}
// This single selection function drives the rail while moving and the
// exact destination on release. Distances are spherical near the poles.
// At high zoom the projected center distinguishes eyelets from a toe
// or heel in almost the same direction.
export function destination(targets,yaw,pitch,view={zoom:1},frame=null,selected=''){
  const zoomed=view.zoom>=1.38,front=Math.cos(pitch),top=Math.sin(pitch);
  let best,score=Infinity;
  for(const t of targets){
    const delta=(t.yaw??yaw)-yaw;
    const dot=front*Math.cos(t.pitch)*Math.cos(delta)+top*Math.sin(t.pitch);
    const angle=Math.acos(Math.min(1,Math.max(-1,dot)));
    const detail=t.crop.detail;
    if(angle>(detail?.59:.61))continue;
    let d=angle;
    if(detail){
      if(!zoomed){
        // Preserve whole-product stops when the boot fits in view.
        // Tilt or turn into the intervening angles to reach the macros.
        if(t.key==='tread'||t.key==='mark')continue;
        d+=.195;
      }else{
        d-=.18;
        if(frame){
          const point=aim(['',yaw,pitch,...t.focus.slice(3)],frame.scale);
          const dx=(point.x-frame.x)-(view.x??0)/view.zoom;
          const dy=(point.y-frame.y)-(view.y??0)/view.zoom;
          d+=Math.min(.69,Math.hypot(dx,dy)/frame.scale)*.69;
        }
      }
    }else if(zoomed)d+=.14;
    if(t.key===selected&&angle<.24)d-=.72;
    if(d<score){best=t;score=d;}
  }
  return targetAtAngle(best,yaw);
}
export function photoRail(el,targets,choose){
  const buttons=new Map(),queue=[],downloads=new Map(),controller=new AbortController();
  const {signal}=controller;
  let active,started=false;
  for(const t of targets){
    const b=document.createElement('button'),label=document.createElement('span');
    b.type='button';b.dataset.view=t.key;
    b.dataset.presentation=t.presentation;
    b.setAttribute('aria-pressed','false');
    const hint=t.mirror?' · Mirrored':t.pair?' · '+t.pair:'';
    label.textContent=t.label;
    b.title=t.label+hint+(t.credit?' · '+t.credit:'')+(t.presentation==='reference'?' · Reference photo':' · Matched view');
    b.setAttribute('aria-label','Show '+t.label+' photo'+hint+(t.presentation==='reference'?' · Reference':''));
    if(t.crop.detail)b.className='closeShot';
    if(t.mirror||t.pair)b.dataset.note=t.mirror?'Flip':t.pair;
    b.append(label);el.append(b);buttons.set(t.key,b);
    b.onclick=()=>choose(t);
    queue.push(t);
  }
  async function thumbnails(){
    while(queue.length&&!signal.aborted){
      const current=queue.findIndex(t=>t.key===active);
      const t=queue.splice(Math.max(0,current),1)[0];
      try{
        const c=await cropPhoto(t.crop,signal,true,downloads);
        if(signal.aborted){c.width=0;return;}
        if(t.mirror)c.style.transform='scaleX(-1)';
        if(t.crop.polar===1&&t.crop.polarYaw===half)c.style.transform='rotate(180deg)';
        c.setAttribute('aria-hidden','true');
        buttons.get(t.key).prepend(c);
      }catch{
        if(!signal.aborted)buttons.get(t.key).classList.add('noThumb');
      }finally{
        if(!queue.some(p=>p.crop.source===t.crop.source))downloads.delete(t.crop.source);
      }
    }
  }
  function select(t){
    if(active===t?.key)return;
    buttons.get(active)?.setAttribute('aria-pressed','false');
    active=t?.key;
    const b=buttons.get(active);
    if(!b)return;
    b.setAttribute('aria-pressed','true');
    const x=b.offsetLeft+b.offsetWidth/2;
    el.scrollLeft=x-el.clientWidth/2;
  }
  function enable(on){
    el.hidden=!on;
    if(!on)select(null);
    if(on&&!started){
      started=true;
      // Start after the initial selection so the current frame arrives
      // first. Share one compressed response among crops of a source.
      queueMicrotask(()=>{thumbnails();thumbnails();});
    }
  }
  el.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    const next=e.key==='ArrowLeft'?e.target.previousElementSibling:e.target.nextElementSibling;
    next?.focus({preventScroll:true});next?.click();
  };
  return {select,enable,dispose(){controller.abort();queue.length=0;downloads.clear();el.replaceChildren();}};
}

// Frame guides show coverage on the current 3D view. Close-ups follow
// the same physical landmarks as the comparison camera during rotation.
export function photoFrames(tour,yaw,pitch,view,box,w,h,preferred){
  const guides=[],scale=box.scale*view.zoom;
  if(!(scale>0)||w<100||h<100)return guides;
  const whole=destination(tour.filter(t=>!t.crop.detail),yaw,pitch);
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const margin=12,labelHeight=44,labelGap=8;
  // Clip the product's actual visible bounds; centering a fixed frame in
  // the viewport would leave it behind when the shopper pans the boot.
  const width=Math.max(box.w*view.zoom+20,120),height=Math.max(box.h*view.zoom+20,92);
  const cx=w/2+view.x,cy=h/2+view.y;
  const left=clamp(cx-width/2,margin,w-margin),right=clamp(cx+width/2,margin,w-margin);
  const top=clamp(cy-height/2,margin,h-margin),bottom=clamp(cy+height/2,margin,h-margin);
  if(whole&&right-left>=96&&bottom-top>=76)
    guides.push({target:whole,left,top,width:right-left,height:bottom-top});
  const wholeLabel=guides.length?{left,top:bottom-labelHeight-10,width:right-left,height:labelHeight+10}:null;
  const overlaps=(a,b,gap=0)=>a.left<b.left+b.width+gap&&a.left+a.width+gap>b.left&&
    a.top<b.top+b.height+gap&&a.top+a.height+gap>b.top;
  const options=[];
  for(const t of tour){
    if(!t.crop.detail)continue;
    const dot=Math.sin(pitch)*Math.sin(t.pitch)+Math.cos(pitch)*Math.cos(t.pitch)*Math.cos((t.yaw??yaw)-yaw);
    if(dot<Math.cos(.59))continue;
    const at=aim(['',yaw,pitch,...t.focus.slice(3)],scale);
    const x=w/2+view.x+box.x*view.zoom-at.x,y=h/2+view.y+box.y*view.zoom-at.y;
    // Do not clamp the center to a different patch of leather. Shrink a
    // frame near the edge, then leave the shot in the rail when its real
    // landmark cannot fit a useful frame and its touch label.
    const available=Math.min(166,w*.38,h*.39,2*(x-margin),2*(w-margin-x),
      2*(y-margin),2*(h-margin-labelGap-y));
    if(available<76)continue;
    const size=clamp(scale/t.focus[6],76,available);
    const f={target:t,left:x-size/2,top:y-size/2,width:size,height:size,score:dot+(t.key===preferred?.key?1:0)};
    if(wholeLabel&&overlaps({...f,height:size+labelGap},wholeLabel,8))continue;
    options.push(f);
  }
  const details=[];
  for(const f of options.sort((a,b)=>b.score-a.score)){
    if(details.some(b=>overlaps({...f,height:f.height+labelGap},{...b,height:b.height+labelGap},12)))continue;
    details.push(f);
    if(details.length===2)break;
  }
  return guides.concat(details);
}

// Interpolate the projected camera as well as yaw. A registered macro
// may use a different camera from its nearest orientation on the tour.
export function glide(from,to,t=0){
  const q=Math.max(0,Math.min(1,t)),k=q*q*(3-2*q),mix=(a,b)=>a+(b-a)*k;
  return {yaw:from.yaw+wrap(to.yaw-from.yaw)*k,pitch:mix(from.pitch,to.pitch),
    size:mix(from.size,to.size),x:mix(from.x,to.x),y:mix(from.y,to.y)};
}

// Continue a drag from the camera actually on screen, including a macro
// camera or an interrupted glide. Do not clamp here: a registered crop
// can sit outside the ordinary orbit's pan limits.
export function projectionToView(projection,frame){
  const zoom=projection.size/frame.scale;
  return {zoom,x:projection.x-frame.x*zoom,y:projection.y-frame.y*zoom};
}
