import {onPanel,panelTag} from './black-quarter.js';
import {LINING,liningSample,liningColors} from './iron-lining.js';
import {fitUpper,fitCut} from './upper-fit.js?v=24';
import {fold} from './quarter.js?v=17';
// Shared loft for a round-toe service boot. The original 8111 frame is
// in side-photo units. Later profiles register to the same length. x runs from heel to toe, y down.
// The last and shaft interpolate constraints. They are not a metric scan.
import {fabric,CORD,NICKEL,THROAT,FACING,WELT,INSET,NAP} from './iron-trim.js?v=17';
import {fitForefoot,roundOutline} from './forefoot.js';
import {heelAt,taper,backstayArc} from './iron-heel.js?v=17';

export function buildIron({plan,instep,colors,shape}){
  const V=[],I=[];
  const {cos,sin,PI,abs,pow,max,min,hypot}=Math,TAU=PI*2;
  const mix=(a,b,t)=>a+(b-a)*t,clamp=(a,l=0,h=1)=>max(l,min(h,a));
  function curve(rows,x,k=1){
    if(x<=rows[0][0])return rows[0][k];
    for(let i=1;i<rows.length;i++)if(x<=rows[i][0]){
      const a=rows[i-1],b=rows[i];return mix(a[k],b[k],(x-a[0])/(b[0]-a[0]));
    }
    return rows.at(-1)[k];
  }
  const sub=(a,b,t=1)=>a.map((x,i)=>x-t*b[i]);
  const plus=(a,b,t=1)=>a.map((x,i)=>x+b[i]*t);
  const norm=a=>a.map(x=>x/(hypot(...a)||1));
  const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
  const color=(rgb,k=1,w=0,heel=0)=>[...rgb.map(c=>clamp(c*k,0,255)),w,heel];
  // Pool the five full-upper views, with extra weight on the single profile.
  // The close-ups supply the seam and tongue tones.
  const leather=colors[0].map((c,j)=>(c*3+colors[1][j]+colors[2][j]+colors[3][j]+colors[6][j])/7);
  const dark=colors[7],rubber=shape?.rubber??(shape?[37,33,34]:[66,43,37]),welt=shape?[173,104,69]:[175,96,56];
  function grid(n,m,point,paint,closed=false,wrap=false){
    const idx=V.length,N=closed?n:n+1,M=wrap?m:m+1;
    const at=(i,j)=>idx+(wrap?(j+M)%M:clamp(j,0,m))*N+(closed?(i+N)%N:clamp(i,0,n));
    for(let j=0;j<M;j++)for(let i=0;i<N;i++){
      const p=point(i/n,j/m,i,j);
      V.push({p,c:typeof paint==='function'?paint(p,i/n,j/m):paint});
    }
    for(let j=0;j<M;j++)for(let i=0;i<N;i++){
      const v=V[at(i,j)];
      const a=sub(V[at(i+1,j)].p,V[at(i-1,j)].p),b=sub(V[at(i,j+1)].p,V[at(i,j-1)].p);
      v.n=norm(cross(a,b));
      if(j<m&&i<n)I.push(at(i,j),at(i+1,j),at(i,j+1),at(i+1,j),at(i+1,j+1),at(i,j+1));
    }
  }
  function tube(path,r,col,N=10,R=5,loop=false){
    const axes=[];
    for(let j=0;j<=N;j++){
      const t=j/N,dir=norm(sub(path(min(1,t+.001)),path(max(0,t-.001))));
      const a=norm(cross(dir,abs(dir[1])<.94?[0,1,0]:[1,0,0]));
      axes.push([a,cross(a,dir)]);
    }
    grid(R,N,(u,t,i,j)=>{
      const [a,b]=axes[j];
      return plus(plus(path(t),a,cos(TAU*u)*r),b,sin(TAU*u)*r);
    },col,true,loop);
  }
  // Independent medial and lateral boundaries. Smooth outsole edge ridges but
  // keep the heel centered to the inside of the forefoot.
  const sections=new Map();
  const outline=roundOutline(plan.map(([s,a,b])=>[s,(a-588)*.906,(b-588)*.906]));
  function foot(t){
    if(sections.has(t))return sections.get(t);
    const y=1079-962*t;
    const side=k=>[0,-4,4,-8,8].reduce((sum,d)=>sum+curve(plan,y+d*min(1,t*110,(1-t)*110),k),0)/5;
    const a=side(1),b=side(2);
    // The last pixels of a traced outline are noisy. Use a continuous
    // rounded end instead of pinching the radius to zero with a line.
    const round=taper(.008,.025,t);
    const sample=[mix(-21,(a+b-1176)*.453,round),mix(Math.sqrt(t*872*147),(b-a)*.453,round)*clamp((1-t)*140)];
    if(t>.55){
      const front=outline(1-t);
      for(let j=0;j<2;j++)sample[j]=mix(sample[j],front[j],taper(.55,.71,t));
    }
    sections.set(t,sample);
    return sample;
  }
  const seam=shape?.seam??[[206,879],[250,885],[330,892],[440,897],[495,899],[565,908],[638,923],[706,934],[764,937],[830,933],[910,920],[973,904],[1033,883],[1078,864]];
  const ySole=x=>curve(seam,x);
  const lower=x=>ySole(x)+34;
  const base=(t,z,y,inset=0)=>{
    const [center,r]=foot(t),x=206+872*t;
    return [mix(x,642,inset),y(x),center+z*r*(1-inset)];
  };
  function loop(u,h=1){
    if(h<1){ // The heel block ends in a straight breast at the arch.
      if(u<.43)return [h*(1-cos(PI*u/.43))*.5,1];
      if(u<.57)return [h,1-2*(u-.43)/.14];
      return [h*(1+cos(PI*(u-.57)/.43))*.5,-1];
    }
    return [(.5-.5*cos(TAU*u)),u<.5?1:-1];
  }
  const heelEnd=shape?.heelEnd??(1079-816)/962;
  const heelBottom=x=>974-6*pow(clamp((315-x)/110),2);
  const heelTaper=(p,v)=>{
    const [x,y,z]=p;
    return [x-2*v,y,mix(z,-22,.06*v)];
  };
  // A thin leather welt above a continuous heel stack. The forefoot rubber
  // ends at the breast of the heel instead of running across its back.
  function band(y1,y2,c,from=0,to=1){
    for(const z of [-1,1]){
      grid(68,1,(u,v)=>base(mix(from,to,(1-cos(u*PI))/2),z,v?y2:y1),c);
    }
  }
  const edgeFinish=([x])=>taper(240,290,x)*(1-taper(1010,1054,x));
  band(x=>ySole(x)-4,x=>ySole(x)+2,p=>color(welt,.79+.29*taper(436,478,p[0]),.63*edgeFinish(p)));
  band(x=>ySole(x)+2,x=>ySole(x)+8,p=>color(welt,.77,.5*edgeFinish(p)));
  band(x=>ySole(x)+8,x=>lower(x)-3,(p,u,v)=>color(rubber,v?.98:1.28,.69*edgeFinish(p)),heelEnd);
  band(x=>lower(x)-3,lower,color(rubber,.83),heelEnd);
  grid(100,6,(u,v,i,j)=>{
    const [t,z]=loop(u,heelEnd),p=base(t,z,ySole);
    const h=p[1]+8,baseY=heelBottom(p[0]);
    p[1]=[h,h+3,h+11,mix(h,baseY,.56),baseY-10,baseY-3,baseY][j];
    return heelTaper(p,v);
  },(p,u,v)=>color(shape?.rubber??(shape?[34,30,30]:[75,49,43]),.85+.16*sin(v*PI),.82*edgeFinish(p)*taper(.068,.10,abs(.5-u))*(shape?1-taper(402,439,p[0]):1),.83*(1-taper(245,331,p[0]))),true);
  // Curved ground-facing tread and separate heel. The stitched welt stays
  // level across its width and rises independently along the length.
  for(const [a,b,y,c] of [[0,1,x=>ySole(x)-3,color(welt)],[heelEnd,1,lower,color(rubber,1,-1)],[0,heelEnd,heelBottom,color(rubber,1,-1)]]){
    grid(84,2,(u,v)=>{
      const p=base(mix(a,b,.5-.5*cos(u*PI)),v*2-1,y);
      return y===heelBottom?heelTaper(p,1):p;
    },c);
  }
  // Relief traced in outsole coordinates. Keep rubber lugs even if the live
  // texture is unavailable. The 8111 uses a rotated 1000×420 crop
  // whose origin lies at (809,100) in the fifth gallery image.
  const relief=shape?.tread;
  // The photographed side shows only a shallow lip below the forefoot.
  // Keep the traced footprint and the heels' inset fasteners independent.
  const lugHeight=4.5;
  function pad(points,height,heel=false){
    const center=[0,1].map(i=>points.reduce((s,p)=>s+p[i],0)/points.length);
    grid(points.length,3,(_,v,i,j)=>{
      const factor=[1,1,.9,0][j];
      const u=mix(center[0],points[i][0],factor),b=mix(center[1],points[i][1],factor);
      const x=relief?relief.x-u*relief.scale:1078-(u-17)*872/962;
      const z=relief?relief.z-b*relief.scale:(221-b)*.906;
      const y=heel?heelBottom(x):lower(x);
      return [x,y+[-1,height-2,height,height][j],z];
    },(_,u,v)=>color(shape?[52,50,52]:[72,48,41],v<.65?.56:1.18,-.9),true);
  }
  const blocks=[
    [90,149,134,133,181,181,163,195],[139,132,184,115,199,175,184,183],
    [190,114,245,104,249,178,221,181],[253,104,307,99,306,180,279,174],
    [315,99,379,109,352,199,324,187],[389,112,445,148,414,219,382,208],
    [449,152,489,182,470,237,433,224],[92,203,90,170,173,201,171,211],
    [96,247,94,211,169,213,174,224],[133,269,101,252,178,223,191,235],
    [171,293,137,273,189,234,205,244],[227,318,178,296,211,236,242,250],
    [289,339,234,325,266,255,298,268],[358,350,300,342,317,269,354,276],
    [428,349,365,350,378,275,413,273],[497,331,435,345,444,271,478,262]
  ];
  for(const [a,b,c,d,e,f,g,h] of relief?.lugs??blocks){
    const cut=(u,t)=>[mix(mix(a,c,u),mix(g,e,u),t),mix(mix(b,d,u),mix(h,f,u),t)];
    if(relief){
      // Each traced sole lug has its own four corners and inset waist.
      const edge=[[0,0],[1,0],[1,.43],[.83,.57],[1,.68],[1,1],[0,1],[0,.68],[.17,.57],[0,.43]];
      pad(edge.map(([u,t])=>cut(u,t)),lugHeight);
      continue;
    }
    for(const o of [0,.54]){
      pad([[0,0],[.46,0],[.46,.48],[.36,.61],[.46,.72],[.46,1],[0,1],[0,.72],[.1,.61],[0,.48]].map(([u,t])=>cut(u+o,t)),lugHeight);
    }
  }
  for(const [a,b] of relief?.centers??[[203,205],[249,219],[282,201],[303,236],[339,224],[376,247],[422,247]]){
    pad(Array.from({length:16},(_,i)=>{
      const t=TAU*i/16,r=i%4===0?22:i%2?17:11;
      return [a+r*cos(t),b+r*sin(t)];
    }),lugHeight);
  }
  if(!shape)for(const [a,b] of [[754,169],[797,165],[841,166],[884,175],[921,201],[938,241],[923,282],[890,309],[848,320],[803,324],[760,324]]){
    pad(Array.from({length:8},(_,i)=>[a+5*cos(i*PI/4),b+5*sin(i*PI/4)]),3,true);
  }
  // Recessed stitching follows the different lengths of the two edges.
  // The 3345 uses the thread visible in its own outsole image. Leave
  // the rubber bare until it arrives instead of borrowing 8111 stitches.
  if(!shape)for(let j=0;j<136;j++){
    const path=u=>{
      const [t,z]=loop((j+.65*u)/136);
      const p=base(t,z,lower,.044);p[1]=lower(p[0])+1.5;
      return p;
    };
    if(path(.5)[0]>465)tube(path,2,color([192,139,107]),1,4);
  }
  for(let j=0;j<130;j++){
    const path=u=>{const [t,z]=loop((j+.72*u)/130);return base(t,z,x=>ySole(x)-4,.019);};
    if(path(.5)[0]>433){
      const length=hypot(...sub(path(1),path(0)));
      tube(t=>plus(path(t),[0,-1.08*sin(PI*t)+.18,0]),1.48,
        (p,u,t)=>fabric(WELT,t*length,t),3,5);
    }
  }
  // The perimeter of each upper ring follows the side outline from its
  // padded collar through the instep, toe bump and sole line.
  const rows=shape?.stations??[
   [250,522,431,482,95,0],[248,531,473,506,94,0],[250,549,522,549,96,0],
   [252,565,569,586,98,0],[248,589,616,624,100,.01],[245,634,649,666,103,.04],
   [240,684,675,696,103,.10],[233,731,700,720,103,.2],[227,769,720,741,105,.34],
   ...instep.slice(7).map(([x,y],i)=>[max(211,220-i*2),x,742+i*11,y,110+5*i,[.49,.59,.66,.72,.78,.84,.88,.91,.94][i]]),
   [211,1048,844,848,150,.95],[215,1049,858,859,151,.98],[225,1045,870,868,151,1],[242,1039,878,876,150,1]
  ];
  const end=rows.length-1;
  const maxToe=shape?.tip??1049;
  const forefoot=fitForefoot({
    outline:s=>outline(s).map(x=>x*.927),
    profile:instep.slice(5),heel:206,tip:maxToe,base:x=>ySole(x)-17
  });
  function ring(level,theta){
    const j=clamp(Math.floor(level),0,end-1),f=level-j;
    const [back,toe,y0,y1,wide,blend]=rows[j].map((x,k)=>mix(x,rows[j+1][k],f));
    const t=.5+.5*cos(theta),x=mix(back,toe,t);
    const [center,r]=foot(t);
    const sign=sin(theta)>=0?1:-1;
    const c=mix(-22+6*t,center,blend);
    const across=c+sign*mix(wide*pow(abs(sin(theta)),.88),r*(.9+.055*sin(PI*blend)),blend);
    const drop=clamp((level-7)/5)*clamp((end-level)/5)*clamp((x-450)/300);
    const crown=drop*pow(abs(sin(theta)),2.25)*46;
    const y=mix(mix(y0,y1,t*t)+crown,ySole(x)+1,clamp((level-(end-4))/4));
    const a=abs(theta);
    const bed=1-taper(7.9,9.7,level);
    const dip=(1-taper(.1,.54,a))*bed;
    const centerline=mix(toe,back,.09);
    const toeRoll=taper(3.2,7.6,level);
    const eye=centerline+toeRoll*(shape?0:18);
    const bedX=eye+11-11*pow(a/.61,2);
    const shaft=mix(x,bedX,bed*(1-taper(.55,1.04,a)));
    const recess=dip*(3+toeRoll*7);
    // At the heel use actual distances along the boot. A fraction of the
    // ever-longer instep makes a false waist and pinches the backstay.
    const d=x-back,h=heelAt(y);
    const breadth=h.width*(1-.063*taper(832,883,y));
    const q=clamp(d/(breadth*1.05)),arc=Math.sqrt(q*(2-q));
    const zz=h.center+sign*breadth*arc;
    const z=mix(zz,across,taper(91,224,d));
    const rise=backstay(y,z,d,h);
    // Leave the throat and raised facings in the shaft's coordinate system.
    // Blend into sections at the physical x coordinate, independent of how
    // far along the shoe each ring reaches.
    const front=taper(762,853,x)*(1-taper(843,910,y));
    const roll=front*(16*pow(abs(sin(theta)),2)-4);
    const pad=dip*taper(.1,.7,level)*(1-taper(6.6,8.1,level));
    const throat=[shaft-dip*5-rise*(1-q)+pad*9,y+recess+roll-pad*(5+6*toeRoll),z+sign*rise*arc];
    const weight=taper(690,848,x)*taper(8.6,11,level);
    if(!weight)return throat;
    // The last rings turn underneath the widest part into the welt.
    const u=clamp((level-end+4)/2),below=clamp((level-end+2)/2);
    const reach=level<end-4?toe:maxToe-9*(1-u)**2-10*below*below;
    const X=mix(back,reach,t);
    const p=forefoot(X,reach,sign,below);
    if(below)p[1]=ySole(X)-17+18*below;
    return throat.map((v,i)=>mix(v,p[i],weight));
  }
  // The one-piece counter rounds over at the collar, wraps the shaft,
  // flares out over the ankle, and then continues to the welt. Integrate
  // this relief into the skin. No thin lines crossing through the surface.
  const edge=[[49,621],[51,646],[56,662],[65,678],[80,693],[104,704],[134,712],[176,719],[214,729],[250,740],[280,757],[300,779],[310,815],[311,905]];
  const arcAtHeight=edge.map(([u,v])=>[v,u]);
  function edgeDistance(y,z,d,h){
    const half=abs(z-h.center);
    const arc=h.width*Math.atan2(half,max(0,h.width-d))+max(0,d-h.width);
    if(shape)return arc-backstayArc(y);
    if(y<482)return hypot(arc,y-482)-49;
    if(y<621)return arc-49;
    let minDist=1e6;
    for(let j=1;j<edge.length;j++){
      const [a,b]=edge[j-1],dx=edge[j][0]-a,dy=edge[j][1]-b;
      const t=clamp(((arc-a)*dx+(y-b)*dy)/(dx*dx+dy*dy));
      minDist=min(minDist,hypot(arc-a-t*dx,y-b-t*dy));
    }
    return arc>curve(arcAtHeight,y)?minDist:-minDist;
  }
  function backstay(y,z,d,h){
    if(d>300)return 0;
    return 2.9*(1-taper(-4,3,edgeDistance(y,z,d,h)))*(1-taper(834,884,y));
  }
  function backAt(level){
    const j=clamp(Math.floor(level),0,end-1);
    return mix(rows[j][0],rows[j+1][0],level-j);
  }
  // Keep one periodic set of anchors at the cut. Smoothing around
  // the ring, rather than across its diameter, preserves the opening.
  const rim=Array.from({length:140},(_,i)=>ring(0,(2*i/140-1)*PI));
  const smooth=arr=>arr.map((p,i)=>p.map((x,j)=>
    (arr[(i+139)%140][j]+2*x+arr[(i+1)%140][j])*.25));
  // The leather stops at the two facings. Continue the exposed tongue
  // up from the throat in their place. Its outer corners tuck inside
  // the two folded edges. A circular cuff would cross the top lace.
  const nap=shape?.tongueBack==='short-nap';
  // Subdivide only the tongue. Both sides of the cut share each sample
  // and the rest of the circumference retains its original spacing.
  const extra=nap?28:0,segments=140+extra;
  const station=k=>!extra||k<=63?k:k>=77+extra?k-extra:63+(k-63)/3;
  const smoothed=smooth(smooth(smooth(smooth(rim))));
  const lip=Array.from({length:segments},(_,k)=>{
    const i=station(k),p=smoothed[Math.round(i)];
    const index=abs(i-70);
    if(index>9)return p;
    if(shape){
      const [tx,ty]=shape.tongue;
      if(nap&&index===8)return [tx-11,ty+81,-16+72*Math.sign(i-70)];
      if(index>7)return [p[0]+2,p[1]+(index===8?3:0),p[2]];
      if(nap){
        const t=1.47*(i-70)/7,w=sin(t);
        return [tx-36*w*w,ty+65*(1-cos(t))-1.55*w,-16+66*w];
      }
      if(index===7)return [tx-13,ty+78,-16+Math.sign(i-70)*48];
      const u=(i-70)/6;
      return [tx-42*u*u,ty+24*u*u+8*u**6-1.5*u,-16+57*u];
    }
    if(index===9)return [p[0]+2,p[1]+1.5,p[2]];
    if(index===8)return [p[0]+4,p[1]+6.5,p[2]+Math.sign(i-70)];
    if(index===7)return [486,481,-16+Math.sign(i-70)*48];
    const u=(i-70)/6;
    return [482-24*u*u,432.5+11*u*u+5*u**6-1.45*u,-16+52*u];
  });
  function skin(_,v,k){
    const i=station(k),u=i/140,level=v*end;
    const p=ring(level,(2*u-1)*PI);
    if(shape?.facing){
      // The vamp tucks UNDER the folded edge. Only recess the leather
      // underneath, keeping the hardware and silhouette on their last.
      const angle=abs((2*u-1)*PI);
      const seat=taper(7,10,level)*taper(.29,.59,angle)*
        taper(707,776,p[0])*(1-taper(805,860,p[0]))*(1-taper(786,838,p[1]));
      p[2]-=Math.sign(p[2])*seat*9.3;
      p[1]+=seat*2.8;
      // Support the lace crossings at the throat.
      const pad=(1-taper(.06,.37,angle))*taper(2,4,level)*(1-taper(7,8.5,level));
      p[0]+=4.5*pad;p[1]-=7.2*pad;
      // Curve the throat where the vamp passes over the tongue.
      const arch=(1-taper(.015,.34,angle))*taper(7,8.3,level)*(1-taper(8.8,10.3,level));
      p[1]-=6*arch;
      // Support the bottom bar with the tongue. Ease it into the vamp
      // across the full width of the lace without moving the eyelets.
      const support=taper(6.14,7,level)*(1-taper(7.52,9.17,level))*
        (1-taper(.19,.52,angle));
      p[1]-=13*support;
      p[0]+=5*support;
    }else if(!shape){
      // The cap-toe last has a longer slope into the throat.
      const contact=taper(5.6,7.25,level)*(1-taper(7.8,9.25,level))*
        (1-taper(.14,.47,abs((2*u-1)*PI)));
      p[0]+=9*contact;
      p[1]-=16*contact;
    }
    if(abs(i-70)<=7&&level<1){
      const w=(i-70)/7;
      const down=ring(1,(2*u-1)*PI);
      const q=lip[k].map((x,j)=>mix(x,down[j],level));
      q[0]+=sin(PI*level)*(2.5+5*w*w);
      return q;
    }
    return plus(p,sub(lip[k],rim[Math.round(i)]),1-taper(0,1.25,level));
  }
  // Fair the leather before computing its normals and mapping the photos.
  const inner=fitUpper(shape,segments,end*3,skin);
  grid(segments,end*3,inner,([x,y,z],s,v)=>{
    const u=station(Math.round(s*segments))/140;
    const theta=abs((2*u-1)*PI),tongue=theta<.43&&v*end<8.6;
    const d=x-backAt(v*end),h=heelAt(y);
    const distance=d<300?edgeDistance(y,z,d,h):100;
    const contour=shape?1:1-.24*(1-taper(1.8,6,abs(distance)))+.12*(1-taper(2,7,abs(distance+10)));
    const rim=taper(0,shape?.012:.025,v),hem=taper(1,15,ySole(x)-y);
    const spread=shape?backstayArc(y)-35:0;
    const rear=(1-taper(20+.49*spread,83+.52*spread,d))*taper(-.006,.007,v);
    const lining=(1-taper(.22,.42,theta))*(1-taper(7.8,8.65,v*end))*(.73+.15*(1-taper(0,1,v*end)));
    const zone=1-taper(8.5,9.6,v*end);
    const front=taper(765,808,x);
    const side=taper(.46+zone*.52,.84+zone*.28,theta);
    const weight=.98*mix(side,1,front)*hem*rim*taper(20,47,d);
    const shadow=(1-taper(.55,1.07,theta))*taper(.14,.32,theta)*(1-taper(8.12,9.24,v*end));
    const shade=1.15-.25*clamp((v-.77)/.24);
    const panel=shape?.sku==='3345'&&onPanel(x,y,z);
    return color(tongue?dark:leather,shade*contour*(1-.44*shadow),weight*(1-shadow),panel?panelTag/255:lining||rear);
  },true);
  // One continuous rolled edge. The opening, outer leather and lining
  // used to be sampled at different intervals (64 and 140). A shallow
  // view could see the gaps and the chord edges of the separate tube.
  const collar=V.length;
  const blackRim=[[34,30,32],[43,38,40],[52,46,44],[43,37,36],[29,23,24],[30,24,24],[26,21,21],[20,16,15],[9,7,7]];
  const stops=shape?[[0,0,0],[-.011,-4,-.012],[.011,-7,.019],[.05,-5,.065],[.067,2,.077],
    [.08,44,.101],[.105,75,.124],[.14,98,.16],[.28,178,.34]]:[[0,0,0],[.004,-1.85,.006],[.019,-2.6,.027],
    [.038,-1.88,.047],[.052,.8,.061],[.068,51,.089],[.092,81,.12],[.098,96,.134],[.275,192,.335]];
  grid(segments,stops.length-1,(u,t,k,j)=>{
    const i=station(k),[x,y,z]=lip[k],[sx,dy,sz]=stops[j];
    if(nap&&abs(i-70)===8)return [x-4*sx,y+dy,mix(z,-16,sz*.28)];
    if(abs(i-70)<=7){
      if(shape){
        const bend=[0,-.28,-1.3,-2.8,-4,0,11,18,-23][j];
        const roll=nap?[0,0,.002,.007,.014,.027,.059,.137,.34][j]:sz;
        return [x+bend,y+(j<5?(nap?.36:.23):1)*dy,mix(z,-16,roll)];
      }
      const bend=[0,-.37,-1.6,-3.4,-4,15,35,38,0][j];
      return [x+bend,y+(j<5?.64:1)*dy,mix(z,-16,sz)];
    }
    return [mix(x,388,sx),y+dy,mix(z,-22,sz)];
  },([x,y,z],u,t)=>{
    const row=Math.round(t*(stops.length-1));
    if(shape){
      const offset=abs(station(Math.round(u*segments))-70);
      if(nap&&offset<=7&&row>=1){
        // Open cut catches light. The flesh side falls into shadow.
        const tint=color([121,64,35],[0,.97,1.46,1.19,.79,.75,.54,.27,.14][row]);
        tint.id=NAP;return tint;
      }
      if(!shape.tongueBack&&offset<6.72&&row>=2)return color([148,77,45],row<6?.91:row===6?.53:.23);
      return shape.rubber?color(leather,[.92,1.1,1.3,1.02,.76,.68,.58,.41,.21][row]):color(blackRim[row]);
    }
    return liningSample(x,z,row)||color(liningColors[row],row&&abs(u-.5)<.061?.61:1);
  },true);
  const center=V.length,baseRing=collar+(stops.length-1)*segments;
  V.push({p:[386,680,-22],n:[0,-1,0],c:color([16,9,8])});
  for(let k=0;k<segments;k++)I.push(baseRing+k,baseRing+(k+1)%segments,center);
  // The two leather facings curl up off the vamp. The edge is furthest
  // forward beside the tongue and returns to the double seam on the side.
  // These rows give angle around the boot and the last ring under the edge.
  const lowerEdge=shape?[[.30,7.56],[.39,7.64],[.5,7.88],[.61,8.19],[.75,8.59],[.88,9.15],[.98,9.7],[1.08,10.34]]:[[.30,8.12],[.39,8.36],[.5,8.73],[.61,9.04],[.75,9.55],[.88,10.22],[.98,10.97],[1.08,11.96]];
  function facing(level,a,s,under=0){
    const [x,y,z]=ring(level,s*a);
    const toe=taper(3.2,7.7,level);
    const along=curve(lowerEdge,a)-level;
    const tip=1-taper(0,1.64,along);
    const outside=1-taper(.65,1.08,a);
    const lift=(5+2*(1-taper(.32,.61,a))+tip*13)*outside;
    const h=lift-under-.7*taper(1.01,1.08,a);
    const brim=tip*(1-taper(.36,.64,a))*8;
    return [x+h*(.78-.45*toe)-brim,y-h*(.2+.81*toe)-brim*.6,z+s*h*(.72-.41*toe)];
  }
  const panels={};
  for(const s of [-1,1]){
    // The last few rings roll under. The inner and forward cuts have
    // thickness even when looking into the opening from the toe.
    const arc=shape?.facing?.map(p=>p[0])??[.30,.31,.34,.40,.48,.55,.61,.68,.75,.81,.88,.95,1.01,1.08];
    const strip=(i,j)=>{
      const a=arc[i],end=curve(lowerEdge,a);
      const level=j<13?j*.56:mix(6.72,end,[.24,.47,.67,.82,.94,1,1,.99][j-13]);
      const fold=[0,1.65,7][Math.max(0,j-18)];
      const pos=facing(level,a,s,fold);
      if(shape){
        const f=taper(7.04,end,level),w=taper(.3,1.08,a);
        // Curl the free leather forward above the tongue. Rejoin the
        // photographed seam before the side of the quarter.
        const lip=1-taper(.38,.96,w);
        const control=shape.facing?.[i];
        const corner=14*(1-taper(.278,.50,a))**2;
        const target=shape.cut[0]+(control?control[1]:6+11*sin(PI*w)-31*w-corner);
        pos[0]+=f*(target-facing(end,a,s,0)[0]);
        const y=shape.cut[1]+(control?control[2]:-62+63*w-lip*15);
        pos[1]+=f*(y-facing(end,a,s,0)[1]);
        const edge=taper(.26,.69,w)*(1-taper(.79,1,w));
        pos[2]+=s*(f*(5+9*sin(PI*w)+(control?.[3]??0))+taper(6.96,7.86,level)*edge*11);
        return fitCut(shape,pos,f,a,s,fold);
      }
      // Round the free corner around the last eyelet, then carry the
      // point of the facing over the start of the three quarter seams.
      const reach=taper(7.95,end,level)*taper(.60,.96,a);
      const cut=[746,748,751,757,763,766,767,766,764,762,759,756,752,747];
      const target=cut[i];
      pos[0]+=taper(7.95,end,level)*(target-facing(end,a,s,0)[0]);
      pos[1]+=4*reach*(1-taper(.95,1.08,a));
      pos[2]+=s*reach*1.3;
      return pos;
    };
    // Measure along each column from the physical fold. A projected
    // x/y stripe would cut through the curved front as the facing lifts.
    const along=arc.map((a,i)=>{
      const d=[];
      d[18]=fold;
      for(let j=17;j>=0;j--)d[j]=d[j+1]-hypot(...sub(strip(i,j),strip(i,j+1)));
      for(let j=19;j<=20;j++)d[j]=d[j-1]+hypot(...sub(strip(i,j),strip(i,j-1)));
      return d;
    });
    panels[s]={first:V.length,offset:I.length,columns:arc.length};
    grid(arc.length-1,20,(u,t,i,j)=>strip(i,j),(_,u,t)=>{
      const i=Math.round(u*(arc.length-1));
      return fabric(FACING,along[i][Math.round(t*20)],(arc[i]-.3)/.78);
    });
    if(shape?.facing){
      // Continue the raw cut underneath the facing, curling it inward
      // into the upper instead of terminating the free edge in space.
      grid(arc.length-1,3,(_,t,i)=>{
        const a=arc[i],p=strip(i,20),q=ring(curve(lowerEdge,a)-.25,s*a);
        q[2]-=s*12;q[1]+=6;
        return plus(plus(p,sub(q,p),t),[-4,2,-s*3],sin(PI*t));
      },(p,u,t)=>color(leather,.69-.43*t));
    }
    grid(20,2,(_,v,j)=>{
      const [x,y,z]=strip(0,j);
      const curl=shape?.facing?1-.92*taper(14,18,j):1;
      return [x-6*v,y+4*v*curl,z-s*5*v*curl];
    },
      (_,u,t)=>shape?color([136,72,43],.95-.64*t):color(dark,.98-.65*t));
  }
  // Mount against the triangles of the finished facing, including the
  // curl near the last eyelet. Rows after the fold turn under the panel.
  function seatFitting({first,offset,columns},P,A,D,N,hook){
    const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    const foldRow=18,local=V.slice(first,first+(foldRow+1)*columns).map(({p})=>{
      const r=sub(p,P);
      return [dot(r,A),dot(r,D),dot(r,N)];
    });
    const faces=[];
    for(let j=offset;j<offset+6*foldRow*(columns-1);j+=3){
      const a=local[I[j]-first],b=local[I[j+1]-first],c=local[I[j+2]-first];
      // The widest piece is the leather impression, radius 15.
      if(min(a[0],b[0],c[0])>16||max(a[0],b[0],c[0])<-16||
         min(a[1],b[1],c[1])>16||max(a[1],b[1],c[1])<-16)continue;
      faces.push([a,sub(b,a),sub(c,a)]);
    }
    function surface(x,y){
      for(const [[u,v,h],a,b] of faces){
        const d=a[0]*b[1]-a[1]*b[0];
        if(abs(d)<1e-6)continue;
        const f=((x-u)*b[1]-(y-v)*b[0])/d,g=((y-v)*a[0]-(x-u)*a[1])/d;
        if(f>=-1e-5&&g>=-1e-5&&f+g<=1.00001)return h+f*a[2]+g*b[2];
      }
      throw Error('Review fitting outside leather facing');
    }
    // Fit a plane to evenly spaced samples around the rim. Keep the
    // underside in contact and ease the visible metal toward this plane.
    const radius=13.45,count=20;
    let h0=0,du=0,dv=0;
    for(let j=0;j<count;j++){
      const x=cos(TAU*j/count),y=sin(TAU*j/count),z=surface(radius*x,radius*y);
      h0+=z/count;du+=2*x*z/(radius*count);dv+=2*y*z/(radius*count);
    }
    return (x,y,h)=>{
      const fit=h0+du*x+dv*y,actual=surface(x,y);
      const correction=actual+clamp(fit-actual,-.65,.95)*taper(-.4,1.8,h);
      // Leave measured hole centers and cord clearance under hooks alone.
      return h+correction*taper(.5,6,hypot(x,y))*(hook?1-taper(3,11,h):1);
    };
  }
  // Construct each fitting in the coordinate system of its own piece
  // of leather. A is outward across the facing, D down toward the toe.
  const laceLevels=shape?[1,2,3,4,5,6,7]:[.87,2.23,3.48,4.63,5.64,6.73,7.88];
  const mount=(level,side)=>facing(level,.61,side);
  const hardware=laceLevels.map((level,index)=>[1,-1].map(side=>{
    const P=mount(level,side);
    const A=norm(sub(facing(level,.63,side),facing(level,.59,side)));
    const slope=norm(sub(mount(level+.04,side),mount(level-.04,side)));
    let N=norm(cross(A,slope));if(N[0]<0)N=N.map(x=>-x);
    const D=norm(sub(slope,A,A.reduce((s,x,i)=>s+x*slope[i],0)));
    const world=(x,y,h)=>plus(plus(plus(P,A,x),D,y),N,h);
    const hook=index<3,seat=seatFitting(panels[side],P,A,D,N,hook);
    function spin(rows,n,kind=NICKEL,lip=false){
      grid(n,rows.length-1,(u,v,i,j)=>{
        const [rad,h]=rows[j],x=cos(TAU*u),y=sin(TAU*u);
        if(!lip)return world(rad*x,rad*y,seat(rad*x,rad*y,h));
        // The folded tongue extends inwards over the cord. Flatten the
        // end of the lip and saddle it gently between its two corners.
        const bend=taper(.36,.78,-x)*taper(3,11,rad);
        if(shape)return world(rad*x-bend*(3+7*y*y),rad*y*(1-.28*bend),h-bend*3);
        return world(rad*x-bend*(.5+12.4*y*y),rad*y,h-bend*(1.26+2.6*y*y));
      },(p,u,v)=>fabric(kind,u,rows[Math.round(v*(rows.length-1))][2]*(shape&&!hook&&kind===NICKEL?.69:1)),true);
    }
    // A dark leather impression extends just beyond the rolled metal rim.
    spin([[15,-2,.85],[13.4,.38,.55],[11,.55,.28]],16,INSET);
    if(hook){
      spin([[13,-.7,.25],[13.2,1,.65],[12.6,2.45,.95],[10.5,2.6,.63],
        [6,2,.25],[5.2,3,.34],[5,11,.32],[6,12,.45]],18);
      spin([[.1,11,.24],[9.8,11.1,.34],[11.6,11.5,.65],[12,12.9,.98],
        [11.6,14,1],[9.1,16.5,1],[5.6,18,1],[2.4,18.55,1],[.05,18.65,1]],30,NICKEL,true);
    }else{
      spin([[13.45,-1,.25],[13.45,.82,shape?.43:.54],[12.7,1.85,shape?.82:.98],[11.5,2.52,1],
        [9.7,2.64,1],[8.2,2.26,shape?.77:.95],[7.65,1.35,shape?.36:.52],[7.5,-1,.15]],shape?32:21);
      spin([[7.8,1.27,.1],[6.55,1.3,.38],[.05,1.46,.16]],14,THROAT);
    }
    return {world,A,D,N,hook};
  }));

  // Unwrap each strand by *distance*, so herringbone pitch is unchanged
  // at the tight bends. Duplicate the seam only, sharing its normal.
  let sequence=0;
  function cord(path,steps,turns=0,phase=0){
    const slices=shape?12:9,first=V.length;
    const samples=[],id=sequence++;
    let length=0;
    for(let j=0;j<=steps;j++){
      const f=j/steps,t=f-.106*sin(TAU*f);
      const p=path(t),dir=norm(sub(path(min(1,t+.0003)),path(max(0,t-.0003))));
      if(j)length+=hypot(...sub(p,samples[j-1].p));
      // Orient flat laces on the local slope of the tongue. Transport
      // along the short turns under hooks to avoid a twist at the bend.
      const rise=taper(570,743,p[1]);
      const normal=[1-.56*rise,-.24-.73*rise,0];
      const prev=shape&&steps>7?normal:j?samples[j-1].a:shape?normal:[.82,-.56,0];
      const b=norm(cross(dir,prev)),a=cross(b,dir);
      samples.push({p,a,b,length});
    }
    const axis=(u,j,normal=false)=>{
      const {a,b}=samples[j],theta=TAU*u;
      if(shape){
        const f=j/steps;
        const pinch=steps<=7?0:Math.min(1,6*Math.min(f,1-f));
        const angle=.11*sin(TAU*f+phase*9)*pinch;
        const A=plus(a.map(x=>x*cos(angle)),b,sin(angle)),B=plus(b.map(x=>x*cos(angle)),a,-sin(angle));
        const w=4.8+2.9*pinch,h=3.38-.31*pinch;
        const d=plus(A.map(x=>x*cos(theta)*(normal?1/h:h)),B,sin(theta)*(normal?1/w:w));
        return normal?norm(d):d;
      }
      return plus(a.map(x=>x*cos(theta)),b,sin(theta));
    };
    grid(slices,steps,(u,t,i,j)=>plus(samples[j].p,axis(u,j),shape?1:4.06),
      (p,u,t)=>fabric(CORD,samples[Math.round(t*steps)].length+id*7.4,u));
    for(let j=0;j<=steps;j++)for(let i=0;i<=slices;i++){
      const vertex=V[first+j*(slices+1)+i],t=j/steps;
      vertex.n=axis(i/slices,j,true);
      // The weave makes a slight twist as it crosses the tongue.
      vertex.c.v=(i/slices+1+phase+turns*t)/3;
    }
  }
  for(let j=0;j<3;j++)for(const {world} of hardware[j]){
    // Half turn behind each hook, connecting the two diagonals.
    cord(t=>world(8.9*sin(t*PI),-8.9*cos(t*PI),7.35),7);
  }
  function link(a,b,index,sign,bar=false){
    const start=a.world(0,a.hook?(bar?-8.9:8.9):0,a.hook?7.35:1);
    const end=b.world(0,b.hook?-8.9:0,b.hook?7.35:1);
    const lift=taper(2,6,index);
    const offset=shape?(bar&&index===6?7:bar?9:sign>0?7:14):bar?8:sign>0?6.5:16;
    const mid=plus(start,sub(end,start),.5);
    // The final crossing of the flat lace rests lower with its newly
    // seated rims. Move both strands equally, keeping the bar and holes.
    const h=offset+2.9+1.1*cos(index*2.1+sign)-(shape&&index===5?1:0);
    const crest=plus(mid,[1-.39*lift,-.30-.71*lift,0],h);
    // Keep the last flat bar above the tongue through its full width.
    // Both eyelet centers and the initial direction are unchanged.
    if(bar&&index===6&&shape?.facing){
      crest[0]+=2;
      crest[1]-=shape.sku==='3345'?8.2:shape.sku==='3343'?7:6;
    }
    // Two cubic curves meet with the same tangent. For an eyelet the
    // cord initially exits the hole almost perpendicular to the leather.
    const steer=(o,p)=>plus(plus(p,o.N,o.hook?.45:13.5),o.A,o.hook?-18:-.8);
    const crossStep=sub(end,start).map((x,i)=>x*(i===1?.235:.176));
    const cubic=(a,b,c,d,t)=>{
      const q=1-t;
      return a.map((x,k)=>q*q*q*x+3*q*q*t*b[k]+3*q*t*t*c[k]+t*t*t*d[k]);
    };
    const left=steer(a,start),right=steer(b,end);
    cord(t=>t<.5?cubic(start,left,sub(crest,crossStep),crest,t*2):
      cubic(crest,plus(crest,crossStep),right,end,t*2-1),20,
      .124*sin(2*index+sign)+.08,bar?.28:sign>0?.06:.24);
  }
  link(...hardware[0],0,1,true);
  for(let i=0;i<6;i++)for(let j=0;j<2;j++)link(hardware[i][j],hardware[i+1][1-j],i,j?-1:1);
  link(...hardware[6],6,1,true);
  // 14 bytes per vertex. Coordinates use quarter pixels, normals use signed
  // normalized bytes and a signed material weight selects profile or outsole.
  // A reserved weight of -128 marks trim. Its color bytes store two
  // texture coordinates instead. The final byte then identifies the finish.
  const count=V.length;
  if(count>=65535)throw Error('Too many vertices');
  const bin=new DataView(new ArrayBuffer(8+count*14+I.length*2));
  bin.setUint32(0,count,true);bin.setUint32(4,I.length,true);
  for(let j=0;j<count;j++){
    const {p,n,c}=V[j],at=8+j*14;
    for(let k=0;k<3;k++){
      bin.setInt16(at+k*2,Math.round(p[k]*4),true);
      bin.setInt8(at+6+k,Math.round(n[k]*127));
      if(!c.id||c.id===NAP)bin.setUint8(at+9+k,Math.round(c[k]));
    }
    if(c.id===NAP){
      bin.setInt8(at+12,-128);bin.setUint8(at+13,NAP);continue;
    }
    if(c.id===LINING){
      bin.setUint8(at+9,c.u);bin.setUint8(at+10,c.v);bin.setUint8(at+11,Math.round(255*c.alpha));
      bin.setInt8(at+12,-128);bin.setUint8(at+13,LINING+c.row-3);
      continue;
    }
    if(c.id){
      if(!(c.u>=0&&c.u<2048&&c.v>=0&&c.v<=1))throw Error('Trim coordinates out of range');
      bin.setUint16(at+9,Math.round(c.u*32),true);
      bin.setUint8(at+11,Math.round(c.v*255));
      bin.setInt8(at+12,-128);bin.setUint8(at+13,c.id);
      continue;
    }
    bin.setInt8(at+12,Math.round(127*c[3]));
    bin.setUint8(at+13,Math.round(255*c[4]));
  }
  I.forEach((idx,j)=>bin.setUint16(8+count*14+j*2,idx,true));
  return bin.buffer;
}
