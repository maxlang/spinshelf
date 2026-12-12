const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const median=a=>a.sort((x,y)=>x-y)[a.length>>1];
// Isolate the subject by removing only a uniform, edge-connected field.
// White type enclosed by a colored label is retained. Prefer genuine alpha.
export function analyze(data,w,h,tolerance=32) {
  const n=w*h, mask=new Uint8Array(n), queue=new Int32Array(n);
  const corners = [0,w-1,n-w,n-1];
  const alpha = corners.some(i=>data[i*4+3]<100);
  const bg = [0,1,2].map(c=>median(corners.map(i=>data[4*i+c])));
  let head=0,tail=0;
  const enqueue = i => {
    if(mask[i]) return;
    mask[i]=1;
    const j=i*4;
    if(data[j+3]<96 || (!alpha && tolerance>0 &&
        Math.max(Math.abs(data[j]-bg[0]),Math.abs(data[j+1]-bg[1]),Math.abs(data[j+2]-bg[2])) <= tolerance)) {
      mask[i]=2;
      queue[tail++]=i;
    }
  };
  for(let x=0;x<w;x++) {enqueue(x);enqueue(n-w+x);}
  for(let y=0;y<h;y++) {enqueue(y*w);enqueue(y*w+w-1);}
  while(head<tail) {
    const i=queue[head++], x=i%w;
    if(x) enqueue(i-1);
    if(x<w-1) enqueue(i+1);
    if(i>=w) enqueue(i-w);
    if(i<n-w) enqueue(i+w);
  }
  const L=[], R=[];
  let x0=w,x1=-1,y0=h,y1=-1,pixels=0;
  for(let y=0;y<h;y++) {
    let a=w,b=-1,run=0;
    for(let x=0;x<w;x++) {
      const i=w*y+x;
      if(mask[i]!==2 && data[i*4+3]>95) {
        if(++run>=2) { a=Math.min(a,x-1);b=x; }
        pixels++;
      } else run=0;
    }
    if (b-a>Math.max(2,w*.008)) {
      L[y]=a;R[y]=b;
      x0=Math.min(a,x0);x1=Math.max(b,x1);y0=Math.min(y0,y);y1=y;
    }
  }
  if(pixels<n*.006 || x1-x0<4 || y1-y0<4) {
    if(tolerance) return analyze(data,w,h,0);
    throw new Error('No visible subject found. Try a closer photo with a contrasting background.');
  }
  const W=x1-x0+1,H=y1-y0+1;
  const crop=new Uint8ClampedArray(W*H*4);
  const rows=[];
  let symmetry=0, holes=0, border=0;
  for(let i=0;i<H;i++) {
    const y=i+y0;
    let a=L[y]??x0,b=R[y]??x1;
    rows.push([(a-x0)/W,(b-x0+1)/W]);
    symmetry+=Math.abs((b+a)-(x0+x1))/W;
    if(a===0 || b===w-1) border++;
    for(let x=x0;x<=x1;x++) {
      const k=y*w+x,j=4*k,o=4*(i*W+x-x0);
      crop[o]=data[j];crop[o+1]=data[j+1];crop[o+2]=data[j+2];
      crop[o+3]=mask[k]===2 ? 0 : data[j+3];
      if(x>a && x<b && !crop[o+3]) holes++;
    }
  }
  const profile = [];
  const r=clamp(Math.round(H/360),1,4);
  for(let i=0;i<H;i++) {
    const window=rows.slice(Math.max(0,i-r),i+r+1);
    profile.push([0,1].map(j=>median(window.map(x=>x[j]))));
  }
  const meanWidth=(a,b)=>{
    const part=profile.slice(Math.floor(a*H),Math.ceil(b*H));
    return part.reduce((s,v)=>s+v[1]-v[0],0)/part.length;
  };
  const top=meanWidth(.02,.18), neck=meanWidth(.2,.29), body=meanWidth(.38,.85);
  const even=symmetry/H<.085 && holes/(W*H)<.025;
  const busy=border/H>.4 && tolerance>0 && !alpha;
  let guess='cutout';
  if(even && !busy) {
    if(top<body*.8 && W/H<.86) guess='bottle';
    else if (top>.965 && body>.972 && meanWidth(.95,.99)>.96) guess='box';
    else if(W/H<.62 && body>.87 && neck>.87) guess='can';
    else if(top>.90 && body>.86 && meanWidth(.97,.99)<.97) guess='jar';
    else if(top>.8 && body>.86 && W/H<.95) guess='pouch';
  }
  // Estimate a quiet edge color for unseen box sides and the cap.
  function sample(frac,from,to) {
    const colors=[[],[],[]];
    for(let i=Math.floor(H*from);i<Math.ceil(H*to);i+=2) {
      const [a,b]=profile[i];
      for(const dx of [0,.01,.02]) {
        const u=frac>.5?frac-dx:frac+dx;
        const k=4*(i*W+clamp(Math.floor(W*(a+(b-a)*u)),0,W-1));
        if(crop[k+3]>100) for(let j=0;j<3;j++) colors[j].push(crop[k+j]);
      }
    }
    return colors.map(c=>median(c)??154);
  }
  const left=sample(.018,.12,.9),right=sample(.98,.12,.9);
  const edge=left.map((v,i)=>Math.round((v+right[i])/2)),lid=sample(.46,.008,.034);
  return {crop,W,H,profile,edge,lid,guess,holes:holes/(W*H),busy:busy || !tolerance && !alpha,alpha,ratio:W/H};
}
