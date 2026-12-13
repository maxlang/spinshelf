// Original mechanical miniatures. Camera space follows solids.js, with
// +x right, +y down and +z toward the observer. Dimensions are in units
// of 1/100 of a closed item. Each joint has its own local origin.
import {geometry,move,product,rx,ry,rz,camera} from './solids.js';
import {Parts,paint} from './pocket-paint.js';

const {PI,sin,cos,min,max,hypot}=Math;
const half=PI/2,tau=PI*2,identity=move();
const gold=[222,169,96,'gold',4],pale=[250,211,144,'gold',2];
const chrome=[185,185,181,'steel',2],silver=[211,210,206,'steel',1];
const gunmetal=[85,83,82,'steel',2],brass=[131,83,46,'gold',4];
const recess=[19,16,17],rubber=[32,31,34,'black',5],coal=[48,47,50,'satin',3];
const hide=[154,70,32,'leather',13],edge=[96,41,21,'leather',8];
const tan=[164,87,41,'leather',11],thread=[247,194,122,'matte',4];
const black=[42,40,40,'black',18],dial=[21,20,22,'black',3];
const glint=[161,174,165,'glass'],glass=[15,16,23,'glass'];

function band(faces,a,b,c,d){
  faces.push(a,b,c,a,c,d);
}
function turn(x,y,z,rot){
  return rot?product(move(x,y,z),rot):move(x,y,z);
}
// Revolve a radial profile around the local Z axis. A lip, recessed lens,
// annular groove or case back all share this construction.
function lathe(p,x,y,z,profile,color,n=40,rot=null){
  const v=[],i=[];
  for(let j=0;j<profile.length;j++){
    const [r,d,ao=1,crease=0]=profile[j],a=profile[j===0||crease===1?j:j-1],b=profile[j===profile.length-1||crease===-1?j:j+1];
    const dz=a[1]-b[1],dr=b[0]-a[0],inv=1/(hypot(dz,dr)||1);
    for(let k=0;k<n;k++){
      const t=tau*k/n,u=cos(t),w=sin(t);
      v.push(r*u,r*w,d,dz*u*inv,dz*w*inv,dr*inv,ao);
      if(j){const q=j*n+k,s=j*n+(k+1)%n;band(i,q-n,s-n,s,q);}
    }
  }
  p.add(geometry(v,i,color),turn(x,y,z,rot));
}
function disk(p,x,y,z,r,d,col,b=.2,n=36,rot=null){
  b=min(b,d*.45,r*.6);
  lathe(p,x,y,z,[[0,d/2],[r-b,d/2],[r,d/2-b],[r,-d/2+b,.92],[r-b,-d/2,.95],[0,-d/2]],col,n,rot);
}
function rim(p,x,y,z,r,b,col,n=42,rot=null){
  lathe(p,x,y,z,[[r-b,0,.76],[r-.78*b,.32*b],[r-.38*b,.38*b],[r,0],[r,-.55*b,.82]],col,n,rot);
}

// A rounded rectangular blank with a physically beveled edge. The bevel
// and corner radii are independent, as on a leather leaf or stamped lid.
function slab(p,x,y,z,w,h,d,rad,col,bevel=.22,rot=null,n=4,soft=0){
  const hx=w/2,hy=h/2,hz=d/2,cr=min(hx,hy,rad);
  const b=min(bevel,cr*.93,hz*.98);
  const rings=[[b,hz,0,1],[.29*b,hz-.29*b,.71,.71],[0,hz-b,1,0],
    [0,b-hz,1,0],[.29*b,.29*b-hz,.71,-.71],[b,-hz,0,-1]];
  // For small raised details, four loops are sufficient.
  if(n===1){rings.splice(4,1);rings.splice(1,1);}
  const v=[],i=[],cols=4*(n+1);
  for(let j=0;j<rings.length;j++){
    const [shrink,Z,f,g]=rings[j];
    for(let q=0;q<4;q++)for(let k=0;k<=n;k++){
      const a=(q-1+k/n)*half,s=cos(a),t=sin(a);
      const X=(q<2?1:-1)*(hx-cr)+s*(cr-shrink),Y=(q===1||q===2?1:-1)*(hy-cr)+t*(cr-shrink);
      const nx=s*f+soft*X/hx,ny=t*f+soft*Y/hy,inv=1/hypot(nx,ny,g);
      v.push(X,Y,Z,nx*inv,ny*inv,g*inv,j===3?.9:j===0||j===5?1:.98);
      const u=j*cols+q*(n+1)+k,o=j*cols+(q*(n+1)+k+1)%cols;
      if(j)band(i,u-cols,o-cols,o,u);
      if(!j||j===rings.length-1)i.push(cols*rings.length+(j?1:0),u,o);
    }
  }
  v.push(0,0,hz,0,0,1,1,0,0,-hz,0,0,-1,1);
  p.add(geometry(v,i,col),turn(x,y,z,rot));
}
function bar(p,x,y,z,w,h,d,col,rot=null){
  slab(p,x,y,z,w,h,d,.17,col,.085,rot,1);
}
// Thin colored thread on top of an embossed track. A single loop of
// alternating short extrusions replaces thousands of individual parts.
function stitches(p,x1,y1,x2,y2,z,spacing,width,col,front=1){
  const v=[],i=[],L=hypot(x2-x1,y2-y1),n=max(1,Math.round(L/spacing)),c=(x2-x1)/L,s=(y2-y1)/L;
  for(let q=0;q<n;q++){
    const X=x1+(x2-x1)*(q+.5)/n,Y=y1+(y2-y1)*(q+.5)/n;
    for(const [a,b,d,k] of [[-.43,0,0,.8],[-.28,-.52,0,.91],[.27,-.44,0,1],[.43,0,0,.85],[.27,.52,0,.94],[-.27,.46,0,.97],[0,0,.38,1.1]])
      v.push(X+a*L/n*c-b*s*width,Y+a*L/n*s+b*c*width,z+d*width*front,0,0,front,k);
    for(let k=0;k<6;k++)i.push(7*q+k,7*q+(k+1)%6,7*q+6);
  }
  p.add(geometry(v,i,col),identity);
}

function screw(p,x,y,z,r,angle,back=false){
  const dir=back?-1:1;
  disk(p,x,y,z,r,.32,chrome,.09,14);
  bar(p,x,y,z+.18*dir,r*1.47,.22,.08,recess,rz(angle));
}
function grip(p,x,y,z,r,d,col,N=40,rot=identity){
  const v=[],i=[];
  for(let k=0;k<2;k++)for(let j=0;j<N*2;j++){
    const a=PI*j/N,b=a+((j&1)?.55:-.55),q=r+((j&1)?0:.24);
    v.push(q*cos(a),q*sin(a),(k-.5)*d,cos(b),sin(b),0,(j&1)?.59:1.07);
    const u=2*N+j,w=2*N+(j+1)%(2*N);
    if(k)band(i,u-2*N,w-2*N,w,u);
  }
  p.add(geometry(v,i,col),turn(x,y,z,rot));
}

function filmCamera(){
  const body=new Parts(),lens=new Parts();
  const x=5,y=4;
  // Film chamber, textured leatherette jacket and brushed brass caps.
  slab(body,0,0,-6,91,28,49.5,6.5,black,.84,rx(half),7,.03);
  slab(body,0,5,-6,91.4,28.5,39.05,6.5,black,.43,rx(half),7,.025);
  slab(body,0,26.8,-6,91.7,28.8,4.3,6.55,gold,.65,rx(half),7,.08);
  slab(body,0,-19.9,-6,91.7,28.8,10.25,6.56,gold,.46,rx(half),7,.085);
  slab(body,22.15,-27.9,-6,47.39,28.8,8.1,4.3,gold,.7,rx(half),7,.08);
  // Sill, rangefinder and windows.
  slab(body,29,-23.2,8.66,17.8,13.6,1.25,1.1,pale,.45);
  slab(body,29,-23.2,9.14,16.8,12.6,1.26,.85,recess);
  slab(body,29,-23.2,9.6,14.9,10.6,.8,.75,gunmetal);
  slab(body,29,-23.2,10,13.2,8.7,.35,.58,glass);
  slab(body,29.7,-23.25,10.3,5.4,4.5,.39,1.5,[45,30,44,'glass']);
  slab(body,28.3,-24.2,10.55,2.5,2.3,.36,.58,glint);
  disk(body,13,-23.7,8.54,3.18,.84,pale);
  disk(body,13,-23.7,9.05,2.76,.81,recess);
  disk(body,13,-23.7,9.39,1.48,.35,glass);
  disk(body,-14.4,-20.6,8.81,4.63,2.18,brass);
  disk(body,-14.4,-20.6,10.02,4.1,1.3,chrome);
  disk(body,-14.4,-20.6,10.84,3,1.1,silver);

  const up=rx(-half);
  for(const [a,b,r] of [[-35,-27.54,8.1],[-10.6,-27.93,7.8],[31,-33.02,6.75]]){
    disk(body,a,b,-6,r,5.25,chrome,.52,48,up);
    grip(body,a,b,-6,r,3.63,chrome,43,up);
    disk(body,a,b-2.76,-6,r-.71,.42,silver,.21,42,up);
    rim(body,a,b-3,-6,r*.68,.47,gunmetal,36,up);
    for(let k=0;k<12;k++){
      const j=k*tau/12;
      bar(body,a+cos(j)*r*.76,b-3.05,-6+sin(j)*r*.76,.75,.16,.49,recess,ry(-j));
    }
  }
  disk(body,-24,-28.1,-3,4,6.05,gunmetal,.5,32,up);
  disk(body,-24,-31.5,-3,4.48,1.85,silver,.39,36,up);
  disk(body,-24,-32.52,-3,3.17,.6,[188,61,26,'satin'],.12,26,up);
  // Spring rails and a recessed flash contact on the top plate.
  slab(body,8,-32.03,-6,16,1.2,16,.56,gunmetal);
  slab(body,8,-32.74,-6,13,.4,13,.21,recess);
  for(const s of [-1,1])slab(body,8+s*6.31,-33.3,-6,3.5,1.8,15,.6,chrome);
  disk(body,8,-33.12,-6,1.85,.35,gold,.1,20,up);
  for(const s of [-1,1]){
    slab(body,45.7*s,-11,-6,2.15,4.65,4.4,.92,gunmetal);
    lathe(body,46.58*s,-11,-6,[[2.6,-.64],[2.5,.07],[2.9,.8],[3.3,.8],[3.91,.1],[3.75,-.5],[3.1,-.95],[2.6,-.64]],chrome,22);
  }
  // Tripod socket, base plate locks.
  for(const a of [-32,3,32]){
    disk(body,a,29,-6,4.42,.68,chrome,.22,26,up);
    disk(body,a,29.47,-6,3.3,.37,a===3?recess:gunmetal,.16,24,up);
    if(a!==3)bar(body,a,29.65,-6,5.2,.39,.68,recess,ry(a));
  }

  // Rewind door, pebbled leather, film stock reminder, eyepiece and spool release.
  slab(body,-1,5,-20.57,74,35.1,1.61,2.51,recess,.61);
  slab(body,-1,5,-21.24,73,34.1,1.08,2.46,black,.44);
  slab(body,4,4,-21.72,27.44,23.22,1.52,1.72,coal,.4);
  slab(body,4,4,-22.64,24.35,20.38,.54,1.2,brass);
  slab(body,4,4,-23.03,22.8,18.96,.3,.85,[211,137,29,'matte',5]);
  bar(body,4,7,-23.34,22.85,3,.22,[171,41,21]);
  for(let k=0;k<7;k++)bar(body,-3+2.4*k,.6,-23.37,1.36,5.84,.26,k%2?recess:pale,rz(.45));
  for(const s of [-1,1]){
    slab(body,37.7*s,-3,-21.6,2.8,12,3,1,coal);
    slab(body,37.7*s,11,-21.6,2.8,12,3,1,coal);
  }
  disk(body,29,-23.2,-20.84,7,2.52,rubber);
  disk(body,29,-23.2,-22.3,5.83,1.1,chrome);
  disk(body,29,-23.2,-22.83,4.63,.7,glass);
  for(const s of [-1,1]){
    screw(body,33*s,-18,-20.62,.9,s*.6,true);
    screw(body,33*s,26.55,-20.65,1,.2*s,true);
    screw(body,30*s,21.6,8.32,1.09,.42*s);
  }
  screw(body,-30,-11.53,8.38,1.02,-.52);
  // Self timer.
  disk(body,-24,14.6,8.83,5.28,1.31,gunmetal);
  disk(body,-24,14.6,9.81,4.92,1.55,chrome);
  slab(body,-23.22,9.35,10.82,3.4,15.7,1.42,1.4,silver,.55,rz(.156));
  disk(body,-24,14.6,11.46,3.67,1.54,silver,.48);
  for(let q=0;q<3;q++)bar(body,-22.3+q*.21,2.67+q*.85,11.69,2.7,.27,.24,gunmetal,rz(.16));

  // A stationary mount, a sliding barrel and a multi-coated optic.
  disk(body,x,y,9.5,22.66,3.6,recess,.84,62);
  disk(body,x,y,11.37,22.08,3.77,chrome,.64,62);
  grip(body,x,y,11.5,22.05,1.92,chrome,96);
  disk(body,x,y,13.14,20,2.6,gunmetal,.37,58);
  disk(body,x,y,14.32,18.37,3,black,.51,50);
  disk(lens,x,y,7.75,17.83,20.08,coal,.33,54);
  grip(lens,x,y,12.5,17.84,6.62,rubber,70);
  disk(lens,x,y,17.5,19.8,3.77,chrome,.51,72);
  grip(lens,x,y,17.5,19.78,2.21,silver,92);
  rim(lens,x,y,19.38,19.3,1.28,silver,62);
  disk(lens,x,y,20,17.88,2.42,gunmetal,.44,64);
  rim(lens,x,y,21.2,17.37,1.38,silver,58);
  disk(lens,x,y,21.06,15.66,.76,recess,.29,64);
  for(const r of [15.26,14.13,13.2,12.33])rim(lens,x,y,21.56,r,.49,coal,52);
  // Concave rings retain their contrast when spun past the softbox.
  lathe(lens,x,y,21.6,[[0,1.9],[2,1.85],[5,1.6],[8,1.05],[10,.62],[11.1,0],[11.22,-.58]],glass,50);
  rim(lens,x,y,21.86,11.82,.71,gunmetal,50);
  for(let j=0;j<24;j++){
    const a=tau*j/24;
    bar(lens,x+16.4*cos(a),y+16.4*sin(a),21.9,j%3?.49:.82,.28,.13,j?[224,217,191]:[219,85,27],rz(a));
  }
  body.finish();lens.finish();
  return (t,yaw,pitch)=>({
    pieces:[[body,identity],[lens,move(0,0,t*11.8)]],
    pose:product(camera(yaw,pitch),move(0,3.3,-2.6-t*5)),length:104
  });
}


// A continuous band returns behind the face. Stitch coordinates follow
// the same curve as the leather, including the two quarter circles.
function strapPoint(t,side,x,h=0){
  const a=max(0,min(PI,(t-12)/14));
  const y=22+min(t,12)+14*sin(a)-max(0,t-12-14*PI);
  return [x,side*(y+h*sin(a)),(14+h)*cos(a),side*sin(a),cos(a)];
}
function watchStrap(body,side){
  const cross=[[-10,-1,-1,0,.79],[-10,.76,-1,0,.66],[-9.55,1.5,-.72,.64,.86],[-8.7,1.8,-.32,.94,.89],
    [-7.65,1.86,-.08,.95,.62],[-6.8,1.96,-.18,.94,1],[0,2.31,0,1,1],
    [6.8,1.96,.18,.94,.98],[7.65,1.86,.08,.95,.62],[8.7,1.8,.32,.94,.84],[9.55,1.5,.72,.64,.98],
    [10,.76,1,0,.8],[10,-1,1,0,.72],[9.1,-1.56,.53,-.86,1],[-9.1,-1.56,-.53,-.86,1]];
  const times=[0,1,3,12];
  for(let i=1;i<=28;i++)times.push(12+i*PI*.5);
  times.push(65,78,90);
  const v=[],i=[],stride=cross.length;
  for(let j=0;j<times.length;j++){
    const t=times[j];
    for(let k=0;k<stride;k++){
      const [x,h,nx,g,ao]=cross[k];
      const [X,Y,Z,ny,nz]=strapPoint(t,side,x,h);
      v.push(X,Y,Z,nx,ny*g,nz*g,ao*(j===0?.55:j===1?.79:1));
      if(j){
        const a=j*stride+k,b=j*stride+(k+1)%stride;
        band(i,a-stride,b-stride,b,a);
      }
    }
  }
  body.add(geometry(v,i,tan),identity);
  const threadV=[],threadI=[];
  for(const sign of [-1,1]){
    for(let k=0;k<34;k++){
      const base=threadV.length/7;
      for(const [x,q] of [[7.17,0],[7.98,.17],[8,1.95],[7.17,1.85]]){
        const [X,Y,Z,ny,nz]=strapPoint(k*2.48+q+1,side,x*sign,2.08);
        threadV.push(X,Y,Z,0,ny,nz,1);
      }
      band(threadI,base,base+1,base+2,base+3);
    }
  }
  body.add(geometry(threadV,threadI,thread),identity);
}

function fieldWatch(){
  const body=new Parts();
  const c=14;
  watchStrap(body,-1);watchStrap(body,1);
  // Rolled strap ends, pin bars and four tapered lugs.
  for(const s of [-1,1]){
    disk(body,0,s*22,c,2.13,19.9,tan,.24,24,ry(half));
    disk(body,0,s*22,c,1.15,24,silver,.15,20,ry(half));
    for(const d of [-1,1]){
      slab(body,12.45*d,s*18.75,c,3.31,10.8,4.19,.82,silver,.53,rz(s*d*.191));
      disk(body,d*12.93,s*22,c,1.05,.99,gunmetal,.18,16,ry(half));
    }
  }
  // Rear keeper and buckle.
  for(const s of [-1,1])slab(body,s*10.62,1,-14,2.23,13,5.4,.9,chrome,.42);
  for(const y of [-5.2,7.2])slab(body,0,y,-14.82,22.87,2.31,5.4,.81,chrome,.57);
  slab(body,0,3,-17,1.86,10.21,1.25,.59,chrome,.32);
  slab(body,0,14,-14,21.13,4.53,5.55,1,hide,.44);
  for(let k=0;k<3;k++)disk(body,0,-12-k*7,-16.21,1,.46,edge,.18,14);

  // Radiused case and screw-in back, concentric engraved rings.
  disk(body,0,0,c,19.83,7.68,chrome,1.22,66);
  disk(body,0,0,c-3.96,17.73,1.68,gunmetal,.38,60);
  disk(body,0,0,c-4.7,16.51,1.74,chrome,.6,64);
  for(const r of [14.36,10.81,8.9])rim(body,0,0,c-5.8,r,.49,gunmetal,56,ry(PI));
  for(let k=0;k<6;k++){
    const t=k*PI/3;
    screw(body,15.24*cos(t),15.24*sin(t),c-5.59,.79,t,true);
  }
  disk(body,0,0,c-5.68,7.46,.53,gunmetal,.18,48);
  for(const s of [-1,1]){
    bar(body,0,-1.84*s,c-6,1.34,6.4,.43,pale,rz(.54*s));
  }
  // Crown sits on its own stem.
  disk(body,19.9,0,c,2.46,3.2,gunmetal,.35,24,ry(half));
  disk(body,21,0,c,3.5,2.3,silver,.71,27,ry(half));
  grip(body,21,0,c,3.36,1.58,chrome,19,ry(half));
  disk(body,22.12,0,c,2.34,.64,gold,.22,22,ry(half));
  // Raised bezel, charcoal dial and hand-applied indices.
  disk(body,0,0,c+3.56,19.89,1.47,gunmetal,.34,70);
  disk(body,0,0,c+4.2,19.63,1.43,silver,.39,72);
  rim(body,0,0,c+5.26,19.61,2.2,silver,74);
  disk(body,0,0,c+5.20,17.53,.67,dial,.17,72);
  rim(body,0,0,c+5.55,17.62,.74,brass,72);
  for(let k=0;k<60;k++){
    const a=k*tau/60,rot=rz(a);
    if(k===0)continue;
    const len=k%5===0?(k%15===0?4:3.57):.99;
    const r=16.38-len/2;
    bar(body,r*sin(a),-r*cos(a),c+5.68,k%5===0?(k%15===0?1.64:1.06):.35,len,.19,k%5===0?thread:chrome,rot);
  }
  for(const s of [-1,1])bar(body,s*.79,-14.37,c+5.89,1.34,4.13,.16,thread,rz(.39*s));
  const hand=(length,width,col,counter)=>{
    const part=new Parts();
    const v=[0,-length,0,0,0,1,1,-width,.57-length*.38,0,-.45,0,.89,.97,
      0,counter,0,0,0,1,.96,width,.57-length*.38,0,.45,0,.89,1,0,-length*.36,.42,.13,-.28,.95,1.03];
    part.add(geometry(v,[0,1,4,1,2,4,2,3,4,3,0,4],col),identity);
    if(width>.5)bar(part,0,-length*.45,.38,.48,length*.59,.15,thread);
    return part.finish();
  };
  const hour=hand(10.48,1.23,gold,2.76),minute=hand(14.25,.94,gold,2.74),second=hand(15.53,.25,pale,4.8);
  disk(body,0,0,c+7.48,1.28,1.46,pale,.31,24);
  disk(body,0,0,c+8.08,.68,.32,brass,.12,18);
  body.finish();
  return (t,yaw,pitch)=>({
    pieces:[[body,identity],
      [hour,turn(0,0,c+5.89,rz(-.958+t*tau*2.23/12))],
      [minute,turn(0,0,c+6.42,rz(.983+t*tau*2.23))],
      [second,turn(0,0,c+6.95,rz(3.46+t*tau*4.48))]],
    pose:camera(yaw,pitch),length:102
  });
}

// The outside leaf is straight where it joins the spine. Only the
// opposite corners are rounded. Raised cut edge and a sunken stitch line
// model the burnished leather around the perimeter.
const leafProfile=[
    [0,-2.42,0,-1,.84],[0,-2.1,1,-.1,.6],[0,-.88,1,0,.68],
    [.32,-.23,.78,.55,.91],[.8,.02,.23,.98,1.05],[1.83,.13,.15,.98,.91],
    [2.28,-.05,-.16,.98,.49],[2.91,-.05,.06,.99,.48],[3.51,.23,.43,.84,.88],[4.3,.45,.27,.96,1.02],
    [6,.76,.14,.99,1],[9,1.02,.08,.99,1],[14,1.17,.03,.99,1],[26,1.24,.01,.99,.98]
  ];
function leaf(p,side){
  const across=93,rad=6.4,H=40,n=10;
  const v=[],i=[],cols=(n+1)*2+2;
  const profile=leafProfile;
  for(let j=0;j<profile.length;j++){
    const [offset,z,g,h,occlusion]=profile[j];
    const sideHeight=H-offset,Ra=max(.85,rad-offset*.59);
    for(let k=0;k<cols;k++){
      const corner=k<=n+1?-1:1;
      const a=k===0?-half:k===cols-1?half:corner===-1?((k-1)/n-1)*half:((k-n-2)/n)*half;
      const X=!k||k===cols-1?0:across-offset-Ra+Ra*cos(a);
      const Y=corner*(sideHeight-Ra)+Ra*sin(a);
      const Z=side*z;
      const len=hypot(g,h);
      v.push(X,Y,Z,cos(a)*g/len,sin(a)*g/len,side*h/len,occlusion);
      const at=j*cols+k;
      if(j&&k)band(i,at-cols-1,at-cols,at,at-1);
      if(k){
        if(!j)i.push(0,k,k-1);
        if(j===profile.length-1)i.push(j*cols,at-1,at);
      }
    }
  }
  p.add(geometry(v,i,hide),identity);
  for(const s of [-1,1]){
    stitches(p,0,37.4*s,86.5,37.4*s,.11*side,2.88,.47,thread,side);
    for(let k=0;k<3;k++){
      const x=t=>86.5+3.9*sin(t*PI/6),y=t=>(33.5+3.9*cos(t*PI/6))*s;
      stitches(p,x(k),y(k),x(k+1),y(k+1),.13*side,2.3,.47,thread,side);
    }
  }
  stitches(p,90.4,-33.5,90.4,33.5,.11*side,2.84,.47,thread,side);
}

function pockets(p,s){
  const inner=-s;
  const burnt=[119,54,28,'leather',9];
  const amber=[178,89,43,'leather',10];
  const clay=[154,75,38,'leather',14];
  const ivory=[221,212,185,'matte',5];
  const petrol=[30,88,85,'satin',4];
  slab(p,46,0,2.44*inner,91.5,77,.81,4.8,burnt,.29);
  slab(p,46,2.3,2.89*inner,89.5,71,.72,3.57,amber,.27);
  for(let level=0;level<3;level++){
    const top=-20+13*level,Z=3.41+level*1.03;
    if(level!==1||s===1){
      const shade=level===0?(s===1?petrol:ivory):level===1?ivory:[44,44,49,'black'];
      slab(p,46,top+8,Z*inner,78,35,.3,2.23,shade,.12);
      if(level===0&&s===1){
        for(let j=0;j<3;j++)bar(p,67,top-7+1.03*j,(Z+.18)*inner,16,.47,.07,gold);
        disk(p,15,top-4.52,(Z+.19)*inner,2.9,.2,pale,.1,17);
        disk(p,18,top-4.52,(Z+.23)*inner,2.9,.2,gold,.1,17);
      }else if(level===2){
        slab(p,inner===1?74:19,top-4.53,(Z+.18)*inner,8,6,.16,.93,gold,.067);
        for(let q=0;q<2;q++)bar(p,inner===1?74:19,top-5.68+2*q,(Z+.3)*inner,8,.34,.09,brass);
        for(let q=0;q<4;q++)bar(p,33+q*9,top-4.51,(Z+.3)*inner,6,.91,.09,ivory);
      }else{
        for(let k=0;k<2;k++)bar(p,inner===1?31:57,top-6+2.33*k,(Z+.25)*inner,27-6*k,.79,.09,coal);
      }
    }
    // The pocket lips overlap the cards and remain visible edge-on.
    slab(p,46,(top+36)/2,(Z+.36)*inner,88,36-top,.51,2.9,edge,.14);
    slab(p,46,(top+36.8)/2,(Z+.58)*inner,87,35.66-top,.62,2.73,level===2?clay:amber,.24);
    stitches(p,7,top+1.7,85,top+1.7,(Z+.9)*inner,3,.43,thread,inner);
  }
  for(const x of [4.45,87.7]){
    slab(p,x,0,4.67*inner,3.34,71.1,3.45,.94,clay,.56);
    stitches(p,x,-34,x,32,6.39*inner,3,.46,thread,inner);
  }
  stitches(p,6,34,85,34,6.37*inner,3,.45,thread,inner);
  // Blind-stamped lozenge on the right pocket.
  if(s===-1){
    for(const k of [-1,1])for(const q of [-1,1]){
      bar(p,46+4*k,21+2.23*q,6.38,9.4,.65,.12,burnt,rz(-k*q*.51));
    }
    disk(p,46,21,6.41,1.95,.26,brass,.17,22);
  }
}

const ends=leafProfile.map(([offset,z,g,h,ao])=>[offset-40,z,g,h,ao]);
const bindingRows=[...ends,...ends.map(([y,z,g,h,ao])=>[-y,z,-g,h,ao]).reverse()];
function spine(angle,radius){
  const p=new Parts(),v=[],i=[],n=24;
  for(let k=0;k<=n;k++){
    const a=angle*k/n,x=-radius*sin(a),z=radius*(1-cos(a))-7.1;
    for(let j=0;j<bindingRows.length;j++){
      const [y,b,g,d,ao]=bindingRows[j],inv=1/hypot(g,d);
      v.push(x-b*sin(a),y,z-b*cos(a),-d*sin(a)*inv,-g*inv,-d*cos(a)*inv,ao);
      if(k){
        const len=bindingRows.length,e=k*len+j,o=k*len+(j+1)%len;
        band(i,e-len,o-len,o,e);
      }
    }
  }
  p.add(geometry(v,i,hide),identity);
  return p.finish();
}
function bifold(){
  const left=new Parts(),right=new Parts();
  leaf(left,1);leaf(right,-1);pockets(left,1);pockets(right,-1);
  left.finish();right.finish();
  return (t,yaw,pitch)=>{
    // A fixed-length curved strip becomes progressively straighter as
    // the two leaves unfold. Its free end is tangent to the moving leaf.
    const angle=PI*min(t,.99999),bend=PI-angle,R=7.1*PI/bend;
    const x=-R*sin(bend),z=-7.1+R*(1-cos(bend));
    const endX=x+93*cos(angle),endZ=z+93*sin(angle);
    const leftEdge=min(endX,x,bend>half?-R:x)-1;
    const extent=93-leftEdge;
    const centerZ=(endZ-7.1)/2;
    const center=move((extent/2-93),0,-centerZ);
    // While the leaf is edge-on turn slightly into the binding.
    const spin=camera(yaw-.43*sin(angle),pitch);
    const panels=[[left,turn(x,0,z,ry(-angle))],[right,move(0,0,-7.1)]];
    if(spin[10]<0)panels.reverse();
    return {
      pieces:[...panels,[spine(bend,R),identity]],
      pose:product(spin,center),length:max(extent+1.5,102+31*sin(angle))
    };
  };
}

const cache=new Map();
// Scale is the requested longest dimension in pixels, including zoom.
// Zoom lets deliberate magnification crop the image. Successive watch
// winds can continue past 1 without snapping back to the starting time.
export function renderPocket(id,out,w,h,scale,yaw,pitch,action=0,zoom=1){
  if(!cache.has(id)){
    if(id==='camera')cache.set(id,filmCamera());
    else if(id==='wallet')cache.set(id,bifold());
    else if(id==='watch')cache.set(id,fieldWatch());
    else throw new Error('Unknown pocket model');
  }
  const {pieces,pose,length}=cache.get(id)(id==='watch'?action:min(1,max(0,action)),yaw,pitch);
  paint(pieces,out,w,h,scale/length,pose,zoom);
}
