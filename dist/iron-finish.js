import {fold,quarterMap} from './quarter.js?v=17';
import {shortNap} from './nap.js';
import {CORD,NICKEL,THROAT,FACING,WELT,INSET} from './iron-trim.js?v=17';
const {abs,min,max,sqrt,sin,cos,PI}=Math;
const tau=2*PI;
const sat=x=>max(0,min(x,1));
const bell=x=>Math.exp(-x*x);
const smooth=x=>{const t=sat(x);return t*t*(3-2*t);};
const wave=x=>x-Math.floor(x);
const byte=x=>x<0?0:x>255?255:x|0;

// Small periodic material maps. All coordinates on the boot are fixed
// before projection. Only the reflection moves with the camera.
let atlas,blackAtlas;
function materials(){
  if(atlas)return atlas;
  const nickel=new Uint8ClampedArray(256*256*3);
  const braid=new Uint8ClampedArray(128*128*4);
  const grain=new Int8Array(256*256);
  const thread=new Uint8ClampedArray(128*128*2);
  let seed=8111;
  function random(){
    seed=Math.imul(1664525,seed)+1013904223|0;
    return (seed>>>0)/4294967296-.5;
  }
  for(let j=0;j<256;j++)for(let i=0;i<256;i++){
    const idx=j*256+i;
    // A polished, slightly warm surface reflecting two large light boxes
    // with a dark studio floor and a warm strip light underneath.
    const a=(i-127.5)/127,b=(j-127.5)/127,z=sqrt(max(0,1-a*a-b*b));
    const x=2*a*z,y=2*b*z,w=2*z*z-1;
    const horizon=y+.245*x+.081*cos(8*x-1.3*w)-.134*sin(4*x+1.6*w)+.038*random();
    const ceiling=smooth((.053-horizon)/.19);
    const left=smooth((-x-.39+.22*y)/.27)*smooth((.84-y)/.27);
    const right=smooth((x-.5-.20*y)/.108)*smooth((.65-y)/.12);
    const floor=bell((y-.87+.10*x)/.102);
    const glare=bell((x-.134)/.16)*bell((y-.035)/.46);
    const rim=smooth((.4-z)/.28);
    const level=max(ceiling*(.791+.18*cos(x*3.7-.6)),.976*right,left*.872,
      .47*floor,.43*glare,.72*rim);
    const hot=bell((x+.13)/.7)*bell((y+.34)/.32);
    const value=32+213*level+38*hot+random()*10+(19*sin(5*x+1.8*w)+9*cos(19*x-5*w))*(1-level)
      -31*bell((x-.315-y*.25)/.084)*smooth(.7-1.8*y)+26*bell((y-.43-.64*x)/.05)*smooth(1.2-3*abs(x));
    nickel[3*idx]=value+10;
    nickel[3*idx+1]=value;
    nickel[3*idx+2]=value-6-10*level;
    // Fine pores at two scales, used if a detail photograph cannot load.
    grain[idx]=Math.round(17*random()+7*random()+3*sin(i*.56+3*cos(j*.32)));
  }
  for(let j=0;j<128;j++)for(let i=0;i<128;i++){
    const u=i/128,v=j/128,k=j*128+i;
    // Zigzag joins between alternating dark and copper yarn. Narrow bands
    // run along each yarn instead of being painted across the whole lace.
    const tooth=wave(u*6);
    const band=4*v+.372*(abs(tooth-.5)*2-.5),lane=Math.floor(band),f=wave(band);
    
    const t=u*6-.40*(lane%2===0?v*4-lane:1+lane-v*4);
    const arc=wave(t);
    const plies=sin(tau*(t*7+.04*sin(tau*v*12)))+cos(tau*t*13);
    const threadEdge=max(0,sin(arc*PI))**.37;
    const crest=(.29+.71*threadEdge)*(.75+.25*sat(8*min(f,1-f)));
    const amber=lane%2===0&&f<.89;
    const shine=bell((arc-.35)/.18)*.68+.22*threadEdge+.19*random();
    const fleck=9*plies+27*random();
    const base=amber?[151,97,72]:[34,32,35];
    for(let ch=0;ch<3;ch++)braid[4*k+ch]=base[ch]*crest+fleck*(amber?1:.47);
    braid[4*k+3]=210*shine;
    // A single lockstitch. First channel is opacity of the indented
    // leather channel, second is the raised thread in the channel.
    const dx=u-.5,dy=4*(v-.5)+.25*dx+.055*sin(tau*u);
    const hole=bell((.5-abs(dx))/.14)*bell(dy/.84);
    const ridge=bell(dy/.79);
    const fiber=sat(1.49-dy*dy*2.45)*sat((.47-abs(dx))*13);
    const twist=sin(tau*(u*5+dy*.7))*.12+sin(tau*(u*10-dy))*.08;
    thread[2*k]=255*sat(.6*ridge+.59*hole+.23*fiber);
    thread[2*k+1]=255*sat((.51+twist-.38*dy+random()*.4)*fiber);
  }
  return atlas={nickel,braid,grain,thread,quarter:quarterMap(thread)};
}

// The Blacksmith uses broad dark laces and warm, less reflective metal.
// Keep a dedicated atlas to prevent cross-product contamination on a hop.
function prairie(){
  if(blackAtlas)return blackAtlas;
  const base=materials(),nickel=base.nickel.slice(),braid=base.braid.slice();
  for(let i=0;i<nickel.length;i+=3){
    // A broad reflection on the crown, with a narrow catch light on
    // the curved lip. Retain a trace of the common studio reflection.
    const k=i/3,x=((k&255)-127.5)/127,y=((k>>8)-127.5)/127;
    const z=sqrt(max(0,1-x*x-y*y));
    const key=bell((x+.26)/.52)*bell((y+.35)/.56);
    const edge=bell((z-.33)/.16),broad=sat(.65*z-.47*y+.22*x);
    const a=.10+.27*nickel[i+1]/255+.46*broad+.45*key+.24*edge;
    nickel[i]=216*a+9;
    nickel[i+1]=145*a+48*a**4;
    nickel[i+2]=81*a+78*a**4;
  }
  let seed=3345;
  const noise=()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296-.5;};
  for(let j=0;j<128;j++)for(let i=0;i<128;i++){
    const u=i/128,v=j/128,k=4*(128*j+i);
    const yarn=wave(12*v),lane=Math.floor(12*v);
    const twist=wave(u*9+(lane%2?1:-1)*yarn*.59);
    const fiber=sin(tau*(u*18+v*36))*.5+noise();
    const light=(sin(PI*yarn)*sin(PI*twist))**.37;
    const strand=sin(tau*(u*9+v*24+.19*sin(tau*(3*v+2*u))));
    const value=48+37*light+fiber*34+49*noise()+strand*10+5*sin(tau*(v*5-u*3));
    braid[k]=value+11;braid[k+1]=value;braid[k+2]=value-7;braid[k+3]=29+43*light+strand*11;
  }
  // On the Blacksmith the dark rows narrow to a point immediately
  // above the first pale stitch. Follow the fold through the turn.
  const quarter=quarterMap(base.thread,[
    [[9.7,128],[9.7,95],[9.7,70],[9.7,41],
     [9.7,18],[18,10],[37,10],[54,10],[68,10.2],[82,10.6]],
    [[65.5,128],[65.5,101],[65.5,81],[65.5,63],
     [65.5,46],[69,34],[73,26],[77,18],[80,13],[82,10.6]]
  ]);
  return blackAtlas={...base,nickel,braid,quarter,plain:true};
}

// A shallow projection onto the two facings and tongue. Paint the contact
// shadows once per mesh, beneath the cords and the rolled eyelet backs.
const width=320,height=544;
export function makeFinish(v,plain=false,nap=null){
  const occlusion=new Uint8Array(width*height);
  const uv=new Float32Array(v.length/3);
  function dab(x,y,r,value){
    const start=max(0,Math.floor(x-r)),end=min(width-1,Math.ceil(x+r));
    const low=max(0,Math.floor(y-r)),high=min(height-1,Math.ceil(y+r));
    for(let j=low;j<=high;j++)for(let i=start;i<=end;i++){
      const t=1-((i-x)**2+(j-y)**2)/(r*r);
      const offset=j*width+i;
      if(t>0)occlusion[offset]=max(occlusion[offset],value*t*t);
    }
  }
  let prevL=-1,prevH=-1;
  for(let p=0;p<v.length;p+=12){
    const x=642-v[p]*550,y=703+v[p+1]*550,z=v[p+2]*550;
    const l=176+z,h=(y-390)*.81+(x-390)*.58,k=v[p+9];
    if(k===CORD){
      if(abs(l-prevL)<18&&abs(h-prevH)<18)dab((l+prevL)*.5+1,(h+prevH)*.5+4,17,83);
      dab(l+.86,h+4.2,16,83);
      dab(l,h+3,9,93);
      prevL=l;prevH=h;
    }else if(k===INSET){
      dab(l,h+2.4,10,138);
    }
    // Store independent charts through the blend. A triangle can span
    // both zones and must never interpolate between unrelated maps.
    uv[p/3]=l;uv[p/3+1]=h;
    // The plain toe leaves two cap-seam coordinates available.
    if(plain){
      uv[p/3+2]=nap?.[p/12]??0;
      // Feather the shadow on the far side of the bottom eyelet.
      // A per-face cutoff leaves a triangle when only one corner passes.
      uv[p/3+3]=smooth((x-420)/40)*smooth((818-x)/35)*smooth((804-y)/33);
    }
    else{
      uv[p/3+2]=x-846-20*max(0,1-((z-14)/148)**2)+.18*max(0,y-800);
      uv[p/3+3]=Math.atan2(z-14,max(1,920-y))*143+320;
    }
  }
  const variant=plain?prairie():materials();
  return {...variant,fallback:variant.grain,uv,occlusion,nap:nap?shortNap():null};
}

// Read high frequency leather grain from an unstitched corner of the
// manufacturer close-up. Remove the lighting gradient, feather both joins
// and discard the source. The small residual replaces the fallback tile.
export function grainFromPhoto(pixels){
  const n=256,c=new Int8Array(n*n),L=new Float32Array(n*n);
  for(let i=0;i<L.length;i++)L[i]=pixels[i*4]*.52+pixels[i*4+1]*.37+pixels[i*4+2]*.11;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x;
    let low=0;
    for(let b=-6;b<=6;b+=3)for(let a=-6;a<=6;a+=3)
      low+=L[min(255,max(0,y+b))*n+min(255,max(0,x+a))];
    c[i]=max(-36,min(36,Math.round((L[i]-low/25)*1.28)));
  }
  // Blend the borders with an offset copy instead of leaving smooth
  // strips around each repeat.
  const raw=c.slice();
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x;
    const p=smooth(min(x,y,255-x,255-y)/23);
    const a=raw[((y+128)&255)*256+((x+128)&255)];
    c[i]=Math.round((raw[i]*p+a*(1-p))/sqrt(p*p+(1-p)*(1-p)));
  }
  return c;
}
export function shadow(m,x,y){
  return x>0&&x<width&&y>0&&y<height?1-m.occlusion[(y|0)*width+(x|0)]/255:1;
}

// Draw into an existing sample. The inner loop never allocates objects.
export function trimPixel(m,out,index,kind,u,v,nx,ny,nz,ao,fine){
  const length=1/sqrt(nx*nx+ny*ny+nz*nz+.000001);
  const f=nz<0?-length:length;
  nx*=f;ny*=f;nz*=f;
  const lum=max(0,-.39*nx-.56*ny+.73*nz);
  const key=max(0,-.24*nx-.38*ny+.892*nz);
  let red,green,blue;
  if(kind===CORD){
    const off=4*((((v*384+1)|0)&127)*128+((u*5.84|0)&127));
    const t=m.braid;
    const shade=.42+.72*lum;
    const gloss=(.016+.196*key*key*key*key)*t[off+3];
    red=t[off]*shade+gloss;green=t[off+1]*shade+gloss;blue=t[off+2]*shade+gloss*1.06;
  }else if(kind===NICKEL){
    const wear=fine?m.grain[((nx*221|0)&255)+256*((ny*221|0)&255)]*(m.plain?.76:.54):0;
    const a=3*(byte(127.5+127*ny+.275*wear)*256+byte(127.5+127*nx-.215*wear));
    red=m.nickel[a]*v+wear;green=m.nickel[a+1]*v+wear;blue=m.nickel[a+2]*v+wear;
  }else if(kind===FACING){
    const w=v*104;
    const grain=m.grain[((u*4|0)&255)*256+((w*4|0)&255)]*(fine?.68:.36);
    const sq=key*key;
    const shine=21*sq*sq*sq*sq*key;
    const roll=sat(1-w*.3);
    const dark=1-.4*roll;
    const tone=(.72+.36*lum)*dark;
    const drift=fine?4*sin(.081*w+.03*u)+2*sin(.181*u):0;
    red=(128+drift+grain)*tone+shine;
    green=(70+drift+grain)*tone+shine*.91;
    blue=(54+drift+grain)*tone+shine*.85;
    if(m.plain){
      const level=(40+.54*drift+grain*.37)*tone+shine*.73;
      // Continue the exposed brown edge around the folded end of
      // the facing. Depth is measured along the actual cut surface.
      const depth=u-fold;
      const raw=max(sat(1-w*.36),sat((depth+.45)*1.26)*sat((7.2-depth)*.26));
      red=level+raw*(88+grain);green=level-2+raw*(34+grain*.62);blue=level+1+raw*9;
      if(m.tint){red+=m.tint[0]*tone;green+=m.tint[1]*tone;blue+=m.tint[2]*tone;}
    }
    const dist=min(abs(w-9.7),abs(w-65.5));
    const d=fold-u;
    if((d>=128&&dist<4)||(d>=0&&d<128&&w<104)){
      const map=d<128?m.quarter:m.thread;
      const k=d<128?2*((d*4|0)*416+(w*4|0)):2*((64+(w<36?w-9.7:w-65.5)*16|0)*128+(u*17.75&127));
      const indent=1-map[k]/320;
      const thread=map[k+1]*(m.plain?.205:.38);
      red=red*indent+thread;green=green*indent+thread;blue=blue*indent+thread;
    }
    red*=ao;green*=ao;blue*=ao;
  }else if(kind===WELT){
    const texture=m.grain[((u*14|0)&255)*256+((v*82|0)&255)]*.95;
    const end=.72+.28*min(1,min(v,1-v)*5);
    const glow=(.72+.43*lum)*end;
    red=230*glow+texture;green=196*glow+texture;blue=148*glow+texture;
  }else{
    if(m.plain){red=24*v;green=19*v;blue=18*v;}
    else{red=(kind===THROAT?39:105)*v;green=(kind===THROAT?30:51)*v;blue=(kind===THROAT?27:39)*v;}
  }
  out[index]=red;out[index+1]=green;out[index+2]=blue;
}

// The four black rows on the cap run around the crown, independently
// of how far the side photograph stretches at the top of the boot.
export function capThread(m,out,p,d,across){
  let dist=d-9;
  if(d>13)dist=d-16.3;
  if(d>22)dist=d-28.5;
  if(d>32.3)dist=d-36;
  let dim=1,glint=0;
  if(abs(d)<5){
    dim=.51+.49*sat(abs(d)/3.4);
    glint=d>0?14*sat(1-abs(d-2)/2):0;
  }else if(abs(dist)<3.96){
    const x=((across+(d-dist)*.15)*16.8|0)&127,y=(64+dist*16)|0;
    const a=2*(128*y+x);
    dim=1-m.thread[a]/255;
    glint=m.thread[a+1]*.334;
  }
  out[p]=out[p]*dim+glint;out[p+1]=out[p+1]*dim+glint;out[p+2]=out[p+2]*dim+glint;
}

// Low-pass the fine weave, thread and reflections for software motion.
// Keep the identical UV grid and phase as the inspection pass so moving
// from one to the other cannot shift an individual stitch.
function filterMap(data,w,h,n,r){
  const tmp=new Uint8ClampedArray(data.length),out=new Uint8ClampedArray(data.length);
  for(let j=0;j<h;j++)for(let c=0;c<n;c++){
    const first=j*w*n+c;
    let sum=0;
    for(let i=-r;i<=r;i++)sum+=data[first+((i+w)%w)*n];
    for(let i=0;i<w;i++){
      tmp[first+i*n]=sum/(2*r+1);
      sum+=data[first+((i+r+1)%w)*n]-data[first+((i+w-r)%w)*n];
    }
  }
  const row=w*n;
  for(let i=0;i<row;i++){
    let sum=0;
    for(let j=-r;j<=r;j++)sum+=tmp[i+max(0,j)*row];
    for(let j=0;j<h;j++){
      out[i+j*row]=sum/(2*r+1);
      sum+=tmp[i+min(h-1,j+r+1)*row]-tmp[i+max(0,j-r)*row];
    }
  }
  return out;
}
const movingMaps=new WeakMap(),movingNap=new WeakMap();
export function movingFinish(m){
  let filtered=movingMaps.get(m.braid);
  if(!filtered)movingMaps.set(m.braid,filtered={
    plain:m.plain,
    braid:filterMap(m.braid,128,128,4,4),
    nickel:filterMap(m.nickel,256,256,3,6),
    thread:filterMap(m.thread,128,128,2,11),
    quarter:filterMap(m.quarter,416,512,2,2)
  });
  if(m.nap&&!movingNap.has(m.nap))movingNap.set(m.nap,filterMap(m.nap,256,256,1,2));
  return {...filtered,tint:m.tint,grain:m.grain,nap:m.nap?movingNap.get(m.nap):null};
}
