import {renderIron} from './iron.js?v=25';
import {framing,marks,span} from './fit-camera.js';

// The input is one *visible* surface, so limit travel before unseen
// leather or the reverse of a lace would have to be invented.
export const yawLimit=Math.PI/20,pitchLimit=Math.PI/30;
export const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));

// Pull a regular grid of source rays back into 3D. Correct the depth lookup
// at the seven metal landmarks. The photograph itself is never stretched
// onto the template, and no color from a neighboring exposure is mixed in.
export function surface(model,reg,photo){
  const frame=framing(model,reg.camera);
  const {mag,cx,cy,yaw,pitch,scale,lens}=frame;
  const w=512,h=w;
  model.lens=lens;
  renderIron(model,w,h,yaw,pitch,scale/2,new Uint8ClampedArray(4*w*h),'motion',frame.x/2,frame.y/2);
  const sites=marks(model,reg,frame);
  const cols=Math.ceil(reg.width/5)+1,rows=Math.ceil(reg.height/5)+1,n=cols*rows;
  let depths=new Float32Array(n),next=new Float32Array(n);
  const xAt=i=>reg.x+reg.width*(i%cols)/(cols-1);
  const yAt=i=>reg.y+reg.height*Math.floor(i/cols)/(rows-1);
  const queue=new Int32Array(n);
  let head=0,end=0;
  for(let i=0;i<n;i++){
    const x=xAt(i),y=yAt(i);
    let dx=0,dy=0,z=0,total=0;
    for(const p of sites){
      const d=(x-p.x)**2+(y-p.y)**2;
      const a=Math.exp(-d/1500);
      dx+=(p.u-p.x)*a;dy+=(p.w-p.y)*a;z+=p.depth*a;total+=a;
    }
    const u=clamp(Math.floor((x+dx/(total+.12))*w/span),0,w-1);
    const v=clamp(Math.floor((y+dy/(total+.12))*h/span),0,h-1);
    const d=model.depth[v*w+u];
    depths[i]=d;
    if(d> -2){
      // Hook centers provide reliable local depth even beside a thin lace.
      depths[i]+=(z/Math.max(.001,total)-d)*Math.min(.85,total*.8);
      queue[end++]=i;
    }
  }
  if(!end)throw Error('No visible proxy surface');
  // Propagate the nearest measured depth outside the template outline.
  // The source alpha still determines the visible contour at the anchor.
  function extend(i,from){
    if(depths[i]< -2){depths[i]=depths[from];queue[end++]=i;}
  }
  while(head<end){
    const i=queue[head++];
    if(i%cols)extend(i-1,i);
    if(i%cols<cols-1)extend(i+1,i);
    if(i>=cols)extend(i-cols,i);
    if(i<n-cols)extend(i+cols,i);
  }
  // Low pass depth alone to suppress folds from tiny occlusion boundaries.
  for(let pass=0;pass<12;pass++){
    for(let i=0;i<n;i++){
      const l=i%cols?i-1:i,r=i%cols===cols-1?i:i+1;
      next[i]=(depths[i]*2+depths[l]+depths[r]+depths[i>=cols?i-cols:i]+depths[i<n-cols?i+cols:i])/6;
    }
    [next,depths]=[depths,next];
  }
  const xyz=new Float32Array(n*3),uv=new Float32Array(n*2),faces=[];
  const {width,height,data}=photo;
  for(let i=0;i<n;i++){
    const z=depths[i],k=(1-lens.focal*z)/mag;
    xyz[3*i]=(xAt(i)-cx)*k;xyz[3*i+1]=(yAt(i)-cy)*k;xyz[3*i+2]=z;
    uv[2*i]=(i%cols)*width/(cols-1)-.5;
    uv[2*i+1]=Math.floor(i/cols)*height/(rows-1)-.5;
    if(i<cols||!(i%cols))continue;
    const a=i-cols-1,b=i-cols,c=i-1;
    // Split each quad along the shorter diagonal across the relief.
    if(Math.abs(depths[a]-z)<Math.abs(depths[c]-depths[b]))faces.push(a,b,i,a,i,c);
    else faces.push(a,b,c,b,i,c);
  }
  return {xyz,uv,faces:new Uint32Array(faces),width,height,data,frame,screen:new Float32Array(n*3)};
}

export function turnSurface(mesh,yaw,pitch){
  const {xyz,screen,frame:{cx,cy,mag,lens}}=mesh;
  const a=clamp(yaw,-yawLimit,yawLimit),b=clamp(pitch,-pitchLimit,pitchLimit);
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
  // Orbit about a point just inside the visible leather. Avoid a horizontal
  // slide of the whole boot when turning an oblique exposure.
  const pivot=.17;
  for(let i=0;i<xyz.length;i+=3){
    const t=ca*(xyz[i+2]-pivot)-sa*xyz[i],z=t*cb-xyz[i+1]*sb+pivot;
    const k=mag/(1-lens.focal*z);
    screen[i]=cx+k*(ca*xyz[i]+sa*(xyz[i+2]-pivot));
    screen[i+1]=cy+k*(cb*xyz[i+1]+sb*t);
    screen[i+2]=z;
  }
  return screen;
}

// CPU depth test and bilinear texture lookup. Keep the depth and screen
// buffers between frames. This path also works with WebGL unavailable.
export function drawSurface(mesh,w,h,yaw,pitch,zoom,x,y,out){
  const a=turnSurface(mesh,yaw,pitch);
  const {uv,faces,width,height,data}=mesh;
  if(!mesh.zbuf||mesh.zbuf.length<w*h)mesh.zbuf=new Float32Array(w*h);
  const zbuf=mesh.zbuf;
  zbuf.fill(-2);out.fill(0);
  for(let i=0;i<a.length;i+=3){
    a[i]=a[i]*zoom+x;a[i+1]=a[i+1]*zoom+y;
  }
  const row=width*4;
  for(let i=0;i<faces.length;i+=3){
    const A=faces[i]*3,B=faces[i+1]*3,C=faces[i+2]*3;
    const ax=a[A],ay=a[A+1],bx=a[B],by=a[B+1],cx=a[C],cy=a[C+1];
    const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
    if(det<.000001)continue;
    const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),right=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5));
    const top=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),bottom=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
    if(left>right||top>bottom)continue;
    const ar=faces[i]*2,br=faces[i+1]*2,cr=faces[i+2]*2;
    const dx=(cy-ay)/det,dy=(ax-cx)/det,ex=(ay-by)/det,ey=(bx-ax)/det;
    for(let Y=top;Y<=bottom;Y++)for(let X=left;X<=right;X++){
      const s=(X+.5-ax)*dx+(Y+.5-ay)*dy,t=(X+.5-ax)*ex+(Y+.5-ay)*ey,q=1-s-t;
      if(Math.min(q,s,t)<-1e-6)continue;
      const k=Y*w+X,z=q*a[A+2]+s*a[B+2]+t*a[C+2];
      if(z<zbuf[k])continue;
      const u=clamp(q*uv[ar]+s*uv[br]+t*uv[cr],0,width-1.001);
      const v=clamp(q*uv[ar+1]+s*uv[br+1]+t*uv[cr+1],0,height-1.001);
      const du=u-(u|0),dv=v-(v|0),j=4*((v|0)*width+(u|0));
      const l=(1-du)*(1-dv),r=du*(1-dv),b=(1-du)*dv,d=du*dv;
      const p=l*data[j+3],o=r*data[j+7],e=b*data[j+row+3],f=d*data[j+row+7],alpha=p+o+e+f;
      if(alpha<.5)continue;
      for(let ch=0;ch<3;ch++){
        const s=j+ch;
        out[4*k+ch]=(p*data[s]+o*data[s+4]+e*data[s+row]+f*data[s+row+4])/alpha;
      }
      zbuf[k]=z;out[4*k+3]=alpha;
    }
  }
}
