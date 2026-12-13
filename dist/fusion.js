// Perspective-correct shape comes from the reconstructed surface. Mix its
// two visible orthographic projections using both the local normal and yaw.
// Never interpolate pixels between unrelated screen positions.
let zbuf=new Float32Array(0),screen=new Float32Array(0);
export function project(item,w,h,angle,tilt,size,out) {
  const {mesh:{v,i},photo:{crop,W},kind}=item;
  const rest=item.rest||v;
  const rubber=item.photo.sole;
  const blend=rubber?(item.underside??=new Float32Array(v.length/9)):null;
  const audio=kind==='audio',pack=kind==='pack',fixed=!!item.fixedSurface;
  const ca=Math.cos(angle),sa=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt);
  const back=!fixed&&ca<0,other=!fixed&&sa<0,slot=W/2;
  const bias=(Math.abs(sa)-Math.abs(ca))*.82;
  if(zbuf.length<w*h)zbuf=new Float32Array(w*h);
  if(screen.length<v.length)screen=new Float32Array(v.length);
  const a=screen;
  zbuf.fill(-90,0,w*h);out.fill(0);
  for(let j=0;j<v.length;j+=9){
    const z0=ca*v[j+2]-sa*v[j],z=z0*ct-st*v[j+1],k=size/(1-z*.034);
    a[j]=w/2+k*(ca*v[j]+sa*v[j+2]);a[j+1]=h/2+k*(ct*v[j+1]+st*z0);a[j+2]=z;
    const u=v[j+3],q=v[j+4],nx=v[j+5],ny=v[j+6],nz=v[j+7];
    const x=ca*nx+sa*nz,d=(ca*nz-sa*nx)*ct-ny*st;
    if(fixed){
      a[j+3]=1+(slot-3)*u;
      a[j+4]=slot+1+(slot-3)*q;
      a[j+5]=1+(slot-3)*Math.max(0,Math.min(1,rest[j+1]+.5));
      a[j+6]=v[j+8];
      // Broad softbox on the outside of the boot. Shade the insole and
      // tread at high pitch instead of showing a stretched welt there.
      // Tall pull tabs can tower over the opening. A side photograph
      // has only background between them, so shade the upward-facing
      // interior using the boot's edge tone instead of stretching it.
      const top=ny<-.28&&v[j+1]<-.20&&u>.55;
      const under=ny>.47&&v[j+1]>.36;
      if(blend)blend[j/9]=top?
        -Math.min(1,(-ny-.28)*2.5,(u-.55)*16,(-v[j+1]-.20)*22,Math.max(0,2.8-6*Math.abs(v[j+2]/item.mesh.rz))):
        Math.min(1,Math.max(0,(ny-.28)*2.1))*Math.min(1,Math.max(0,(v[j+1]-.28)*14));
      const light=.83+.15*Math.max(0,-.45*x-.42*ny+.81*d)+.058*Math.max(0,d);
      a[j+7]=light*(top?1-.69*Math.pow(-ny,3):under?1-.52*ny*ny:1);
      a[j+8]=top||under?0:4.8*Math.max(0,1-Math.abs(x+.36)*4);
      continue;
    }
    let side=Math.min(1,Math.max(0,(v[j+8]-.5+bias)*2.65+.5));
    const gap=pack && rest[j+1]>-.4 && rest[j+1]<.35 && q<.19;
    if(gap && !back)side=1;
    if(pack&&q>.84&&!back)side=Math.max(side,Math.min(1,(Math.abs(u-.5)-.315)*18));
    if(pack&&q>.83&&!back&&Math.abs(u-.5)<.327)side*=Math.max(0,1-Math.abs(ca)*1.6);
    const tx=1+(slot-3)*(back?1-u:u);
    const tz=slot+1+(slot-3)*(other?1-q:q);
    const inner=audio && (u-.5)*nx<-.034 && rest[j+1]>-.035;
    const pad=inner?Math.hypot((rest[j+1]-.255)/.168,(q-.5)/.31):2;
    const inset=inner?Math.max(0,Math.min(1,(1-pad)*6))*.65:0;
    a[j+3]=tx;a[j+4]=tz;a[j+5]=1+(slot-3)*Math.max(0,Math.min(1,rest[j+1]+.5));
    a[j+6]=inner?0:side*side*(3-2*side);
    a[j+7]=.855+.12*Math.max(0,-.45*x-.4*ny+.83*d)+.048*Math.max(0,d)-(inner?.13:0)-inset;
    a[j+8]=audio?6*Math.max(0,1-Math.abs(x+.48)*5):0;
  }
  for(let index=0;index<i.length;index+=3) {
    const p=i[index]*9,b=i[index+1]*9,c=i[index+2]*9;
    const ax=a[p],ay=a[p+1],bx=a[b],by=a[b+1],cx=a[c],cy=a[c+1];
    const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);
    if(det<.000001)continue;
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.5));
    const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.5));
    const dx=(cy-ay)/det,dy=(ax-cx)/det,ex=(ay-by)/det,ey=(bx-ax)/det;
    for(let y=y0;y<=y1;y++) {
      let r=(x0+.5-ax)*dx+(y+.5-ay)*dy,s=(x0+.5-ax)*ex+(y+.5-ay)*ey;
      for(let x=x0;x<=x1;x++,r+=dx,s+=ex) {
        const t=1-r-s;if(r<-.00001||s<-.00001||t<-.00001)continue;
        const at=y*w+x,z=t*a[p+2]+r*a[b+2]+s*a[c+2];
        if(zbuf[at]>z)continue;
        const u=t*a[p+3]+r*a[b+3]+s*a[c+3],q=t*a[p+4]+r*a[b+4]+s*a[c+4];
        const v0=t*a[p+5]+r*a[b+5]+s*a[c+5],mix=t*a[p+6]+r*a[b+6]+s*a[c+6],fade=Math.abs(mix);
        const light=t*a[p+7]+r*a[b+7]+s*a[c+7],spec=t*a[p+8]+r*a[b+8]+s*a[c+8];
        const top=(v0|0),fx=u-(u|0),fz=q-(q|0),fy=v0-top;
        const l=4*((top+(back?slot:0))*W+(u|0)),d=4*((top+(other||mix<0?slot:0))*W+(q|0)),row=4*W;
        const base=blend?t*blend[p/9]+r*blend[b/9]+s*blend[c/9]:0;
        for(let ch=0;ch<3;ch++){
          const A=l+ch,B=d+ch;
          const f=fade>.999?0:((crop[A]*(1-fx)+crop[A+4]*fx)*(1-fy)+(crop[A+row]*(1-fx)+crop[A+row+4]*fx)*fy);
          const side=fade<.001?0:((crop[B]*(1-fz)+crop[B+4]*fz)*(1-fy)+(crop[B+row]*(1-fz)+crop[B+row+4]*fz)*fy);
          const ink=(1-fade)*f+fade*side;
          const tone=base<0?ink+(ink-item.photo.edge[ch]*.67)*base:base?ink+(rubber[ch]-ink)*base:ink;
          out[4*at+ch]=tone*light+spec;
        }
        zbuf[at]=z;out[4*at+3]=255;
      }
    }
  }
  return zbuf;
}
