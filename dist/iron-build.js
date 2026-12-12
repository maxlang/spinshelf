// Calibrated loft for a single Iron Ranger 8111. All distances are in pixels
// of the manufacturer's 1200px side view. x runs from heel to toe, y down.
// The last and shaft interpolate constraints. They are not a metric scan.
import {fitForefoot,roundOutline} from './forefoot.js';
import {heelAt,taper} from './iron-heel.js';

export function buildIron({plan,instep,colors}){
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
  const sub=(a,b)=>a.map((x,i)=>x-b[i]);
  const plus=(a,b,t=1)=>a.map((x,i)=>x+b[i]*t);
  const norm=a=>a.map(x=>x/(hypot(...a)||1));
  const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
  const color=(rgb,k=1,w=0,heel=0)=>[...rgb.map(c=>clamp(c*k,0,255)),w,heel];
  // Pool the five full-upper views, with extra weight on the single profile.
  // The close-ups supply the seam and tongue tones.
  const leather=colors[0].map((c,j)=>(c*3+colors[1][j]+colors[2][j]+colors[3][j]+colors[6][j])/7);
  const dark=colors[7],brass=[198,186,156],rubber=[66,43,37],welt=[175,96,56];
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
  const seam=[[206,879],[250,885],[330,892],[440,897],[495,899],[565,908],[638,923],[706,934],[764,937],[830,933],[910,920],[973,904],[1033,883],[1078,864]];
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
  const heelEnd=(1079-816)/962;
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
  },(p,u,v)=>color([75,49,43],.85+.16*sin(v*PI),.82*edgeFinish(p)*taper(.068,.10,abs(.5-u)),.83*(1-taper(245,331,p[0]))),true);
  // Curved ground-facing tread and separate heel. The stitched welt stays
  // level across its width and rises independently along the length.
  for(const [a,b,y,c] of [[0,1,x=>ySole(x)-3,color(welt)],[heelEnd,1,lower,color(rubber,1,-1)],[0,heelEnd,heelBottom,color(rubber,1,-1)]]){
    grid(84,2,(u,v)=>{
      const p=base(mix(a,b,.5-.5*cos(u*PI)),v*2-1,y);
      return y===heelBottom?heelTaper(p,1):p;
    },c);
  }
  // Relief traced in outsole coordinates. Keep rubber lugs even if the live
  // texture is unavailable. Coordinates are in the rotated 1000x420 crop
  // whose origin lies at (809,100) in the fifth gallery image.
  function pad(points,height,heel=false){
    const center=[0,1].map(i=>points.reduce((s,p)=>s+p[i],0)/points.length);
    grid(points.length,3,(_,v,i,j)=>{
      const factor=[1,1,.9,0][j];
      const u=mix(center[0],points[i][0],factor),b=mix(center[1],points[i][1],factor);
      const x=1078-(u-17)*872/962,z=(221-b)*.906;
      const y=heel?heelBottom(x):lower(x);
      return [x,y+[-1,height-2,height,height][j],z];
    },(_,u,v)=>color([72,48,41],v<.65?.56:1.18,-.9),true);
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
  for(const [a,b,c,d,e,f,g,h] of blocks){
    const cut=(u,t)=>[mix(mix(a,c,u),mix(g,e,u),t),mix(mix(b,d,u),mix(h,f,u),t)];
    for(const o of [0,.54]){
      pad([[0,0],[.46,0],[.46,.48],[.36,.61],[.46,.72],[.46,1],[0,1],[0,.72],[.1,.61],[0,.48]].map(([u,t])=>cut(u+o,t)),8);
    }
  }
  for(const [a,b] of [[203,205],[249,219],[282,201],[303,236],[339,224],[376,247],[422,247]]){
    pad(Array.from({length:16},(_,i)=>{
      const t=TAU*i/16,r=i%4===0?22:i%2?17:11;
      return [a+r*cos(t),b+r*sin(t)];
    }),8);
  }
  for(const [a,b] of [[754,169],[797,165],[841,166],[884,175],[921,201],[938,241],[923,282],[890,309],[848,320],[803,324],[760,324]]){
    pad(Array.from({length:8},(_,i)=>[a+5*cos(i*PI/4),b+5*sin(i*PI/4)]),3,true);
  }
  // Recessed stitching follows the different lengths of the two edges.
  for(let j=0;j<136;j++){
    const path=u=>{
      const [t,z]=loop((j+.65*u)/136);
      const p=base(t,z,lower,.044);p[1]=lower(p[0])+1.5;
      return p;
    };
    if(path(.5)[0]>465)tube(path,2,color([192,139,107]),1,4);
  }
  for(let j=0;j<130;j++){
    const path=u=>{const [t,z]=loop((j+.72*u)/130);return base(t,z,x=>ySole(x)-4,.019);};
    if(path(.5)[0]>433)tube(path,1.65,color([210,173,130]),1,4);
  }
  // The perimeter of each upper ring follows the side outline from its
  // padded collar through the instep, toe bump and sole line.
  const rows=[
   [250,522,431,482,95,0],[248,531,473,506,94,0],[250,549,522,549,96,0],
   [252,565,569,586,98,0],[248,589,616,624,100,.01],[245,634,649,666,103,.04],
   [240,684,675,696,103,.10],[233,731,700,720,103,.2],[227,769,720,741,105,.34],
   ...instep.slice(7).map(([x,y],i)=>[max(211,220-i*2),x,742+i*11,y,110+5*i,[.49,.59,.66,.72,.78,.84,.88,.91,.94][i]]),
   [211,1048,844,848,150,.95],[215,1049,858,859,151,.98],[225,1045,870,868,151,1],[242,1039,878,876,150,1]
  ];
  const end=rows.length-1;
  const maxToe=1049;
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
    const eye=centerline+toeRoll*18;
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
    const throat=[shaft-dip*5-rise*(1-q),y+recess+roll,z+sign*rise*arc];
    const weight=taper(690,848,x)*taper(8.6,11,level);
    if(!weight)return throat;
    // The last rings turn underneath the widest part into the welt.
    const u=clamp((level-17)/2),below=clamp((level-19)/2);
    const reach=level<17?toe:maxToe-9*(1-u)**2-10*below*below;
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
  const skin=(u,v)=>ring(v*end,(2*u-1)*PI);
  grid(140,end*3,skin,([x,y,z],u,v)=>{
    const theta=abs((2*u-1)*PI),tongue=theta<.43&&v*end<8.6;
    const d=x-backAt(v*end),h=heelAt(y);
    const distance=d<300?edgeDistance(y,z,d,h):100;
    const contour=1-.24*(1-taper(1.8,6,abs(distance)))+.12*(1-taper(2,7,abs(distance+10)));
    const rim=taper(0,.025,v),hem=taper(1,15,ySole(x)-y);
    const rear=(1-taper(20,83,d))*taper(-.006,.007,v);
    const lining=(1-taper(.22,.42,theta))*(1-taper(7.8,8.65,v*end))*.73;
    const zone=1-taper(8.5,9.6,v*end);
    const front=taper(765,808,x);
    const side=taper(.46+zone*.52,.84+zone*.28,theta);
    const weight=.98*mix(side,1,front)*hem*rim*taper(20,47,d);
    const shadow=(1-taper(.55,1.07,theta))*taper(.14,.32,theta)*(1-taper(8.12,9.24,v*end));
    const shade=1.15-.25*clamp((v-.77)/.24);
    return color(tongue?dark:leather,shade*contour*(1-.44*shadow),weight*(1-shadow),lining||rear);
  },true);
  // Rolled collar, open well and progressively darker lining.
  function inside(a,t){
    const [x,y,z]=ring(0,a);
    return [mix(x,388,.045+t*.23),y+192*t,mix(z,-22,.055+t*.28)];
  }
  grid(140,1,(u,v)=>v?inside((2*u-1)*PI,0):skin(u,0),color([169,97,57]),true);
  grid(64,4,(u,t)=>inside((2*u-1)*PI,t),(_,u,t)=>color([104,58,37],1-.89*t),true);
  grid(64,1,(u,t)=>t?[386,680,-22]:inside((2*u-1)*PI,1),color([16,9,8]),true);
  tube(t=>skin(t,0),2.6,color([121,70,50]),64,5,true);
  // The two leather facings curl up off the vamp. The edge is furthest
  // forward beside the tongue and returns to the double seam on the side.
  // These rows give angle around the boot and the last ring under the edge.
  const lowerEdge=[[.30,8.12],[.39,8.36],[.5,8.73],[.61,9.04],[.75,9.55],[.88,10.22],[.98,10.97],[1.08,11.96]];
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
  for(const s of [-1,1]){
    // The last few rings roll under. The inner and forward cuts have
    // thickness even when looking into the opening from the toe.
    const arc=[.30,.31,.34,.40,.48,.55,.61,.68,.75,.81,.88,.95,1.01,1.08];
    const strip=(i,j)=>{
      const a=arc[i],end=curve(lowerEdge,a);
      const level=j<13?j*.56:mix(6.72,end,[.24,.47,.67,.82,.94,1,1,.99][j-13]);
      const fold=[0,1.65,7][Math.max(0,j-18)];
      return facing(level,a,s,fold);
    };
    grid(arc.length-1,20,(u,t,i,j)=>strip(i,j),([x,y,z],u,t)=>{
      const hem=taper(.92,.983,t),welt=taper(.64,.9,u),lip=1-taper(0,.1,u);
      const finish=.98*welt*(1-hem)*taper(0,.11,t);
      const piping=1-.36*(1-taper(.005,.07,abs(u-.769)))-.26*(1-taper(.002,.05,abs(u-.154)));
      return color(leather,(1.19+lip*.28-.19*welt)*(1-.69*hem)*piping,finish);
    });
    grid(20,2,(_,v,j)=>{const [x,y,z]=strip(0,j);return [x-6*v,y+4*v,z-s*5*v];},
      (_,u,t)=>color(dark,.98-.65*t));
  }
  // Bent leather tongue with a rounded, returned top. Its lower end is
  // buried in the instep so it cannot detach from the boot in profile.
  grid(22,9,(u,v,i,j)=>{
    const w=2*u-1,a=w*(.51+.13*sin(PI*v)),[x,y,z]=ring(0,a);
    const drop=18*w*w-3*w;
    const dx=[1,-1,-9,-19,-22,-24,-26,-19,-10,-6][j];
    const dy=[35,-5,-26,-49,-53,-54,-52,-22,-1,35][j];
    return [x+dx-9*w*w,y+dy+drop*sin(PI*v),z];
  },(_,u,t)=>color(leather,t<.48?1.04+.28*sin(PI*u):t<.65?1.46:.53,0,t<.48?.91:0));
  const laceLevels=[.87,2.23,3.48,4.63,5.64,6.73,7.88];
  const mount=(level,side)=>facing(level,.61,side);
  for(const [index,level] of laceLevels.entries()){
    for(const side of [1,-1]){
      const pt=mount(level,side);
      const tangent=norm(sub(facing(level,.63,side),facing(level,.59,side)));
      const down=norm(sub(mount(level+.04,side),mount(level-.04,side)));
      let normal=norm(cross(tangent,down));if(normal[0]<0)normal=normal.map(x=>-x);
      const up=cross(normal,tangent);
      const center=plus(pt,normal,2.3);
      const circle=(u,r,d)=>plus(plus(plus(center,normal,d),tangent,cos(TAU*u)*r),up,sin(TAU*u)*r);
      grid(14,6,(u,v)=>circle(u,10+2.35*cos(TAU*v),2.6*sin(TAU*v)),color(brass,1.15),true,true);
      if(index<3){
        // A post under a shallow cap, leaving room for the cord behind it.
        grid(14,5,(u,v,i,j)=>circle(u,[6,6,12,12,10.8,0][j],[0,8,8,11,12.4,12.65][j]),
          (_,u,v)=>color(brass,v<.35?.62:1.14),true);
      }else grid(14,1,(u,v)=>circle(u,10*v,1),color([26,15,12]),true);
      if(index===laceLevels.length-1&&side===-1)continue;
      const other=laceLevels[index+1]??level;
      // Anchor both ends in their hardware. Cross over/under with a
      // shallow bow across the tongue, then run the bottom lace straight.
      const start=mount(level,side),finish=mount(other,-side);
      const cord=t=>{
        const p=plus(start,sub(finish,start),t),toe=taper(3.2,7,level);
        const bend=Math.sin(t*PI);
        const crossing=side>0?5:15;
        const height=4+Math.min(1,bend*3)*4+bend*crossing;
        // The pivot is behind the speed hook. Ease the cord over its
        // shoulder and bow it slightly across the padded tongue.
        const hook=(index<3?1-t:0)+(index<2?t:0);
        const tension=hook*(1-bend)*8;
        const curve=bend*(4+2.7*side*Math.cos(PI*t))*(1-toe*.7);
        return [p[0]+height*(1-.30*toe)+tension,p[1]-height*(.19+.73*toe)-curve,p[2]+side*tension];
      };
      tube(cord,4.45,(_,u,t)=>color([47,36,33],1+.26*cos(u*TAU*2+t*TAU*7)),14,7);
    }
  }
  // 14 bytes per vertex. Coordinates use quarter pixels, normals use signed
  // normalized bytes and a signed material weight selects profile or outsole.
  // The last byte blends the backstay or the tongue based on position.
  const count=V.length;
  if(count>=65535)throw Error('Too many vertices');
  const bin=new DataView(new ArrayBuffer(8+count*14+I.length*2));
  bin.setUint32(0,count,true);bin.setUint32(4,I.length,true);
  for(let j=0;j<count;j++){
    const {p,n,c}=V[j],at=8+j*14;
    for(let k=0;k<3;k++){
      bin.setInt16(at+k*2,Math.round(p[k]*4),true);
      bin.setInt8(at+6+k,Math.round(n[k]*127));
      bin.setUint8(at+9+k,Math.round(c[k]));
    }
    bin.setInt8(at+12,Math.round(127*c[3]));
    bin.setUint8(at+13,Math.round(255*c[4]));
  }
  I.forEach((idx,j)=>bin.setUint16(8+count*14+j*2,idx,true));
  return bin.buffer;
}
