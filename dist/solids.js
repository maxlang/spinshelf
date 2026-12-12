// Mesh primitives for mechanical parts. Units and winding-independent depth
// match the photo renderer: +x right, +y down, +z toward the observer.
const {sin,cos,abs,PI,max,min,hypot}=Math;
const pow=(x,n)=>Math.sign(x)*abs(x)**n;
const clamp=x=>max(0,min(1,x));
export const move=(x=0,y=0,z=0)=>[1,0,0,x,0,1,0,y,0,0,1,z];
export const rx=a=>[1,0,0,0,0,cos(a),sin(a),0,0,-sin(a),cos(a),0];
export const ry=a=>[cos(a),0,sin(a),0,0,1,0,0,-sin(a),0,cos(a),0];
export const rz=a=>[cos(a),-sin(a),0,0,sin(a),cos(a),0,0,0,0,1,0];
export function product(a,...ts){
  for(const b of ts){
    const c=[];
    for(let i=0;i<12;i+=4)for(let j=0;j<4;j++)
      c.push(a[i]*b[j]+a[i+1]*b[j+4]+a[i+2]*b[j+8]+(j===3?a[i+3]:0));
    a=c;
  }
  return a;
}
export function xyz(m,x,y,z){
  return [m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11]];
}
export const camera=(yaw,pitch)=>product(rx(pitch),ry(yaw));
export function projectPoint(m,x,y,z,focal=.034){
  const [X,Y,Z]=xyz(m,x,y,z),s=1/(1-focal*Z);
  return [X*s,Y*s,Z];
}
export function geometry(v,i,paint){
  return {v:Float32Array.from(v),i:v.length/7>65535?Uint32Array.from(i):Uint16Array.from(i),paint};
}
// A list of [height, width radius, depth radius, local occlusion, crease].
// Traversal from top to bottom faces out, from bottom to top faces in.
export function shell(rings,power,paint,N=48){
  const v=[],i=[];
  for(let j=0;j<rings.length;j++){
    const [y,r,d,ao=1,crease=0]=rings[j];
    const p=rings[crease===1?j:max(0,j-1)],q=rings[crease===-1?j:min(rings.length-1,j+1)];
    const dy=q[0]-p[0],dr=q[1]-p[1],dd=q[2]-p[2];
    for(let k=0;k<N;k++){
      const a=2*PI*k/N,s=sin(a),c=cos(a),ex=pow(s,power),ez=pow(c,power);
      const u=pow(s,2-power)/max(.000001,r),w=pow(c,2-power)/max(.000001,d);
      const X=dy*u,Y=-(dr*ex*u+dd*ez*w),Z=dy*w,inv=1/(hypot(X,Y,Z)||1);
      v.push(r*ex,y,d*ez,X*inv,Y*inv,Z*inv,ao);
      if(j){
        const a=j*N+k,b=j*N+(k+1)%N;
        i.push(a-N,b-N,b,a-N,b,a);
      }
    }
  }
  return geometry(v,i,paint);
}
export function oval(x,y,z,paint,power=1,n=32,ny=18){
  const rings=[];
  for(let j=0;j<=ny;j++){
    const t=PI*(j/ny-.5),r=max(1e-5,abs(cos(t))**power);
    rings.push([y*pow(sin(t),power),x*r,z*r]);
  }
  return shell(rings,power,paint,n);
}
export function assemble(){return [];}
export function add(list,shape,...ts){
  list.push([shape,ts.length?product(...ts):move()]);
}
export function attach(list,components,t){
  for(const [shape,sub] of components)list.push([shape,product(t,sub)]);
}
// Small opaque, depth-tested renderer. Computes the softbox response once
// per vertex. Reuse its screen and depth buffers between product canvases.
let depth=new Float32Array(),screen=new Float32Array();
export function drawSolids(parts,out,w,h,size,cam,zbuffer=null,focal=.034){
  if(!zbuffer){
    if(depth.length<w*h)depth=new Float32Array(w*h);
    depth.fill(-90,0,w*h);out.fill(0);zbuffer=depth;
  }
  for(const [{v,i,paint},local] of parts){
    const m=product(cam,local),[R,G,B,shine=.35,reflect=0]=paint;
    if(screen.length<v.length)screen=new Float32Array(v.length);
    const a=screen;
    for(let j=0;j<v.length;j+=7){
      const x=v[j],y=v[j+1],z=v[j+2],nx=v[j+3],ny=v[j+4],nz=v[j+5];
      const p=m[8]*x+m[9]*y+m[10]*z+m[11],k=size/(1-p*focal);
      a[j]=w/2+k*(m[0]*x+m[1]*y+m[2]*z+m[3]);
      a[j+1]=h/2+k*(m[4]*x+m[5]*y+m[6]*z+m[7]);a[j+2]=p;
      const X=m[0]*nx+m[1]*ny+m[2]*nz,Y=m[4]*nx+m[5]*ny+m[6]*nz,Z=m[8]*nx+m[9]*ny+m[10]*nz;
      const diffuse=clamp(-.46*X-.72*Y+.51*Z);
      const fill=clamp(.62*X-.41*Y+.43*Z);
      const d=.67+.31*diffuse+.105*fill-.125*Y+.058*Z;
      const edge=(1-max(Z,0))**3;
      const spec=clamp(-.43*X-.552*Y+.715*Z)**26;
      const strip=clamp(1-abs(X+.49)*7)**2*clamp(.75-Y*2)*max(Z,0);
      const bounce=clamp(1-abs(X-.86)*8)*max(Z,0);
      const gloss=(130*spec+66*strip+116*bounce+53*edge)*shine;
      const ao=v[j+6],metal=reflect*(70*sin(Y*10)+45*sin(X*17-1));
      const base=(d+.05*edge)*ao,hilite=(gloss+metal)*ao;
      a[j+3]=R*base+hilite;
      a[j+4]=G*base+hilite+4*ao*edge;
      a[j+5]=B*base+hilite+10*ao*edge+max(Y,0)*5;
    }
    for(let j=0;j<i.length;j+=3){
      const p=i[j]*7,b=i[j+1]*7,c=i[j+2]*7;
      const ax=a[p],ay=a[p+1],bx=a[b],by=a[b+1],cx=a[c],cy=a[c+1];
      const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
      if(abs(det)<1e-6)continue;
      const x0=max(0,Math.ceil(min(ax,bx,cx)-.5)),x1=min(w-1,Math.floor(max(ax,bx,cx)-.5));
      const y0=max(0,Math.ceil(min(ay,by,cy)-.5)),y1=min(h-1,Math.floor(max(ay,by,cy)-.5));
      const dx=(cy-ay)/det,dy=(ax-cx)/det,ex=(ay-by)/det,ey=(bx-ax)/det;
      for(let y=y0;y<=y1;y++){
        let r=(x0+.5-ax)*dx+(y+.5-ay)*dy,s=(x0+.5-ax)*ex+(y+.5-ay)*ey;
        for(let x=x0;x<=x1;x++,r+=dx,s+=ex){
          const t=1-r-s;if(r<-.00001||s<-.00001||t<-.00001)continue;
          const at=y*w+x,z=t*a[p+2]+r*a[b+2]+s*a[c+2];
          if(zbuffer[at]>z)continue;
          zbuffer[at]=z;
          for(let ch=0;ch<3;ch++)out[4*at+ch]=t*a[p+3+ch]+r*a[b+3+ch]+s*a[c+3+ch];
          out[4*at+3]=255;
        }
      }
    }
  }
}
