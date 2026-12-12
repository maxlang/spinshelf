// A visual hull from upright, approximately orthogonal product photos.
// Fit independent horizontal spans first, then contour a regularized volume.
// Front space is x, profile space is z. Both are normalized by object height.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;

const flip=a=>a.map(([l,r])=>[1-r,1-l]).reverse();
// A refit needs foreground / light foreground / background only.
// Release the full-resolution RGBA masks once the atlas has been made.
export function silhouette(p){
  const {W,H,profile,ratio}=p,mask=new Uint8Array(W*H);
  for(let j=0;j<mask.length;j++){
    if(p.crop[j*4+3]<=96)continue;
    mask[j]=!p.alpha&&Math.min(p.crop[j*4],p.crop[j*4+1],p.crop[j*4+2])>=240?2:1;
  }
  return {W,H,profile,ratio,mask};
}
function visible(p,idx,removeWhite) {
  if(p.mask)return p.mask[idx/4]===1 || !removeWhite&&p.mask[idx/4]===2;
  return p.crop[idx+3]>96 && (!removeWhite||p.alpha||Math.min(p.crop[idx],p.crop[idx+1],p.crop[idx+2])<240);
}
function spans(p,t,holes,gap=.036){
  let y=clamp(Math.floor(t*p.H),0,p.H-1),minGap=Math.max(2,Math.ceil(p.W*gap));
  const parts=[];
  let a=-1,b=-1;
  for(let x=0;x<p.W;x++) {
    if(!visible(p,4*(y*p.W+x),holes))continue;
    if(a!==-1 && x-b>minGap){if(b-a>=1)parts.push([a/p.W,(b+1)/p.W]);a=-1;}
    if(a===-1)a=x;
    b=x;
  }
  if(a!==-1&&b-a>=1)parts.push([a/p.W,(b+1)/p.W]);
  if(!parts.length)return [p.profile[y]];
  const stable=parts.filter(([a,b])=>b-a>.012 || parts.length===1).slice(0,5);
  return stable.length?stable:[p.profile[y]];
}
function paired(a,b){
  if(!b||a.length!==b.length)return a;
  return a.map((p,i)=>p.map((v,j)=>Math.abs(b[i][j]-v)<.064?mix(v,b[i][j],.38):v));
}
function sections(src,kind,n) {
  const [front,left,back,right]=src;
  const result=[];
  for(let i=0;i<=n;i++){
    const t=i/n,open=kind==='audio'||kind==='pack'&&t<.088;
    let xs=spans(front,t,open,kind==='audio'?.069:.038);
    if(back)xs=paired(xs,flip(spans(back,t,open,kind==='audio'?.069:.038)));
    let zs=left?spans(left,t,kind==='pack',.022):null;
    if(right){
      const aux=flip(spans(right,t,kind==='pack',.022));
      zs=zs?paired(zs,aux):aux;
    }
    if(kind==='pack' && t>.11)xs=[[xs[0][0],xs.at(-1)[1]]];
    if(kind==='audio' && t>.18) {
      // Separate the two earcups, retaining the headband opening. Near
      // the yokes, bright glints and metal rails can split a side further.
      const l=xs.filter(v=>v[0]<.48),r=xs.filter(v=>v[1]>.52);
      if(l.length&&r.length&&l.at(-1)[1]<r[0][0])xs=[[l[0][0],l.at(-1)[1]],[r[0][0],r.at(-1)[1]]];
    }
    if(!zs){
      // With no profile shot, estimate a depth envelope from each row.
      const width=xs.at(-1)[1]-xs[0][0];
      const cup=Math.sqrt(Math.max(.01,1-((t-.75)/.253)**2));
      const span=kind==='audio'?(t<.45?.31:t<.5?.16:cup):
        clamp(Math.pow(width,.68),.1,1);
      zs=[[.5-span/2,.5+span/2]];
    }
    const lo=zs[0][0],hi=zs.at(-1)[1];
    let body=[lo,hi],straps=null;
    if(kind==='pack' && t>.105 && t<.86 && hi-lo>.41) {
      // Limit the width of a strap to the lateral band it occupies on the
      // back. A naive full-width sweep would fill the air behind the bag.
      const gap=zs.length>=2&&zs[0][1]-lo<.32&&zs[1][0]<.55;
      const attach=Math.min(1,(t-.105)/.132,(.86-t)/.18);
      const join=gap?zs[1][0]:lo+Math.min(.16,(hi-lo)*.24);
      body[0]=mix(lo,join,attach);
      const end=gap?zs[0][1]:join+.026;
      if(end>lo){
        const c=.31-.112*Math.sin((t-.12)*Math.PI*.84);
        const half=.08+.025*Math.sin(t*Math.PI);
        straps={bounds:[lo,end],x:[[c-half,c+half],[1-c-half,1-c+half]]};
      }
    }
    const row=[];
    if(kind==='boot'){
      // Shoes have a broad forefoot and a narrower heel. Preserve the
      // negative space beneath the arch and between separate pull tabs.
      const sole=t>.86, shaft=t<.56;
      for(const x of xs)for(const z of zs){
        row.push({x,z,exp:sole?3.45:shaft?2.10:2.58+.64*t});
      }
      result.push(row);continue;
    }
    if(kind==='pack' && t>.32 && t<.96 && (left||right)){
      const ref=left||right;
      const baseline=ref.profile[Math.floor(.35*ref.H)];
      const outer=left?baseline[1]:1-baseline[0];
      if(hi>outer+.025 && outer>.6 && outer<.94) {
        // A pocket pushes the silhouette forward without increasing the
        // depth of the entire bag. Keep that extension on the front panel.
        const round=clamp((hi-outer)/.12,.1,1);
        body[1]=outer+.01;
        row.push({x:[.12+.025*(1-round),.88-.025*(1-round)],z:[outer-.16,hi],exp:4.8});
      }
    }
    for(const x of xs) {
      const exp=kind==='audio'?(t<.47?2.05:2.55):kind==='pack'?3.5:2.8;
      row.push({x,z:body,exp});
    }
    if(straps)for(const x of straps.x)row.push({x,z:straps.bounds,exp:2.2});
    result.push(row);
  }
  return result;
}

// Each cell straddling the object boundary contributes one vertex at the
// mean edge crossing. Sign changes on lattice edges join four neighbor cells.
// A shared lattice closes curved handles and the two headphone arms cleanly.
const links=[];
for(let v=0;v<8;v++)for(let axis=0;axis<3;axis++)if(!(v&(1<<axis)))links.push([v,v|(1<<axis),axis]);
function surface(F,nx,ny,nz,rx,rz) {
  const X=nx+3,Y=ny+3,Z=nz+3,step=[1,X,X*Y];
  const corners=Array.from({length:8},(_,i)=>(i&1)+((i>>1)&1)*X+(i>>2)*X*Y);
  const nodes=new Int32Array(F.length),raw=[],indices=[];
  const faces=(a,b,c,d,reversed)=>{
    if(reversed)indices.push(a,c,b,c,d,b);
    else indices.push(a,b,c,b,d,c);
  };
  for(let z=0;z<Z-1;z++)for(let y=0;y<Y-1;y++)for(let x=0;x<X-1;x++) {
    const i=x+X*(y+Y*z),inside=F[i]<0;
    let mask=0;
    for(let b=0;b<8;b++)if(F[i+corners[b]]<0)mask|=1<<b;
    if(mask===0||mask===255)continue;
    let a0=0,a1=0,a2=0,count=0;
    for(const [a,b,axis] of links) {
      if(((mask>>a)^(mask>>b))%2===0)continue;
      const fa=F[i+corners[a]],fb=F[i+corners[b]],t=fa/(fa-fb);
      a0+=(a&1)+(axis===0?t:0);
      a1+=((a>>1)&1)+(axis===1?t:0);
      a2+=(a>>2)+(axis===2?t:0);
      count++;
    }
    const index=nodes[i]=raw.length/3;
    raw.push((x+a0/count-1)/nx,(y+a1/count-1)/ny,(z+a2/count-1)/nz);
    for(let k=0;k<3;k++) {
      if((F[i+step[k]]<0)===inside)continue;
      const u=step[(k+1)%3],v=step[(k+2)%3];
      faces(index,nodes[i-u],nodes[i-v],nodes[i-u-v],!inside);
    }
  }
  if(!raw.length||!indices.length)throw new Error('No shared silhouette found. Try two unobstructed, upright views.');
  const n=raw.length/3;
  const points=Float32Array.from(raw),adj=new Float32Array(raw.length),counts=new Uint16Array(n);
  for(let pass=0;pass<3;pass++) {
    adj.fill(0);counts.fill(0);
    for(let j=0;j<indices.length;j+=3)for(let q=0;q<3;q++) {
      const a=indices[j+q], b=indices[j+(q+1)%3];
      for(let k=0;k<3;k++)adj[a*3+k]+=points[b*3+k];
      counts[a]++;
    }
    for(let j=0;j<points.length;j++)if(counts[(j/3)|0])points[j]=mix(points[j],adj[j]/counts[(j/3)|0],.47);
  }
  const v=new Float32Array(n*9);
  let extent=0;
  for(let j=0;j<n;j++){
    const u=clamp(points[3*j],.001,.999),t=clamp(points[3*j+1],.001,.999),q=clamp(points[3*j+2],.001,.999);
    const x=(u-.5)*rx,z=(q-.5)*rz;
    v[9*j]=x;v[9*j+1]=t-.5;v[9*j+2]=z;
    v[9*j+3]=u;v[9*j+4]=q;
    extent=Math.max(extent,Math.hypot(x,z)*2);
  }
  const i=n<65536?Uint16Array.from(indices):Uint32Array.from(indices);
  const mesh={v,i,extent,rx,rz};
  return scaleHull(mesh,rz/rx);
}

export function scaleHull(mesh,depth){
  const {v,i,rx}=mesh;
  let extent=0;
  mesh.rz=rx*depth;mesh.depth=depth;
  for(let k=0;k<v.length;k+=9) {
    v[k+2]=(v[k+4]-.5)*mesh.rz;
    extent=Math.max(extent,2*Math.hypot(v[k],v[k+2]));
    v[k+5]=v[k+6]=v[k+7]=0;
  }
  for(let k=0;k<i.length;k+=3){
    const a=i[k]*9,b=i[k+1]*9,c=i[k+2]*9;
    const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2];
    const X=v[c]-v[a],Y=v[c+1]-v[a+1],Z=v[c+2]-v[a+2];
    const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X;
    for(let j=0;j<3;j++){
      const o=i[k+j]*9;
      v[o+5]+=nx;v[o+6]+=ny;v[o+7]+=nz;
    }
  }
  for(let k=0;k<v.length;k+=9) {
    const norm=Math.hypot(v[k+5],v[k+6],v[k+7])||1;
    for(let j=5;j<8;j++)v[k+j]/=norm;
    const fx=Math.abs(v[k+5]),fz=Math.abs(v[k+7]);
    v[k+8]=(fx+.015)/(fx+fz+.03);
  }
  mesh.extent=extent;
  return mesh;
}
export function carve(src,kind,depth) {
  const rx=clamp(src[0].ratio,.12,3),rz=rx*depth;
  const ny=kind==='boot'?91:112,nx=clamp(Math.round(rx*ny),48,kind==='boot'?151:108),nz=clamp(Math.round(rz*ny),32,94);
  const grid=new Float32Array((nx+3)*(ny+3)*(nz+3)).fill(1);
  const slices=sections(src,kind,ny);
  for(let y=0;y<=ny;y++)for(const {x:[x0,x1],z:[z0,z1],exp} of slices[y]) {
    const hw=Math.max((x1-x0)/2,.007),hd=Math.max((z1-z0)/2,.009);
    const dx=(x1+x0)/2,dz=(z1+z0)/2;
    const left=clamp(Math.floor(x0*nx)-1,0,nx),right=clamp(Math.ceil(x1*nx)+1,0,nx);
    const xpow=new Float32Array(nx+1);
    for(let x=left;x<=right;x++)xpow[x]=Math.abs((x/nx-dx)/hw)**exp;
    for(let z=Math.max(0,Math.floor(z0*nz)-1);z<=Math.min(nz,Math.ceil(z1*nz)+1);z++) {
      const h=Math.abs((z/nz-dz)/hd)**exp-1.0001;
      if(kind==='boot'&&y>ny*.61){
        const base=1+(nx+3)*(y+1+(ny+3)*(z+1));
        const progress=clamp((y/ny-.61)/.17,0,1);
        for(let x=left;x<=right;x++){
          const u=x/nx;
          const heel=clamp((u-.32)/.4,0,1);
          const waist=Math.exp(-(((u-.59)/.138)**2));
          const width=1-(.13*heel+.106*waist)*progress;
          grid[base+x]=Math.min(grid[base+x], (h+1)/width**exp-1.0001+xpow[x]);
        }
        continue;
      }
      const idx=1+(nx+3)*(y+1+(ny+3)*(z+1));
      for(let x=left;x<=right;x++)grid[idx+x]=Math.min(grid[idx+x],h+xpow[x]);
    }
  }
  const mesh=surface(grid,nx,ny,nz,rx,rz);
  mesh.kind=kind;return mesh;
}

// Atlas quadrants follow the four named camera directions. Extend opaque
// pixels into the border before mipmapping so cut edges have no white halo.
export function atlas(src,size=512){
  const W=size*2,H=W,crop=new Uint8ClampedArray(W*H*4);
  for(let k=0;k<4;k++) {
    const p=src[k]||src[(k+2)%4]||src[0];
    const reflect=!src[k]&&k!==2;
    const noSide=k%2===1&&!src[1]&&!src[3];
    const left=(k%2)*size,top=(k>>1)*size;
    for(let y=0;y<size;y++) {
      const sy=clamp(Math.floor((y+.5)*p.H/size),0,p.H-1);
      const start=((top+y)*W+left)*4;
      if(noSide){
        // With no profile data, continue the local fabric color. Copying
        // the entire face here would stamp every logo across the side.
        const [a,b]=p.profile[sy],tone=[0,0,0];
        let count=0;
        for(let dy=-2;dy<=2;dy++)for(let j=1;j<=6;j++){
          const u=k===1?a+(b-a)*j*.007:b-(b-a)*j*.007;
          const off=(clamp(sy+dy,0,p.H-1)*p.W+clamp(Math.floor(u*p.W),0,p.W-1))*4;
          if(p.crop[off+3]<140)continue;
          for(let c=0;c<3;c++)tone[c]+=p.crop[off+c];
          count++;
        }
        for(let x=0;x<size;x++){
          const dst=start+4*x,k=.84+.14*Math.sin(Math.PI*x/size);
          for(let c=0;c<3;c++)crop[dst+c]=k*(count?tone[c]/count:p.edge[c]);
          crop[dst+3]=255;
        }
        continue;
      }
      let last=-1;
      for(let x=0;x<size;x++){
        const sx=clamp(Math.floor((reflect?size-x-.5:x+.5)*p.W/size),0,p.W-1);
        const a=(sy*p.W+sx)*4,b=start+4*x;
        if(p.crop[a+3]<110)continue;
        for(let j=0;j<3;j++)crop[b+j]=p.crop[a+j];
        crop[b+3]=255;
        if(x>last+1){
          const mid=last<0?-1:Math.floor((x+last)/2);
          for(let q=last+1;q<x;q++){
            const r=start+4*q,o=q<=mid?start+4*last:b;
            for(let c=0;c<4;c++)crop[r+c]=crop[o+c];
          }
        }
        last=x;
      }
      for(let q=last+1;q<size;q++){
        const dest=start+4*q,o=last>=0?start+4*last:y?dest-4*W:0;
        for(let c=0;c<4;c++)crop[dest+c]=crop[o+c];
      }
    }
  }
  return {crop,W,H,edge:src[0].edge,lid:src[0].lid,ratio:src[0].ratio};
}
export function combine(src,kind,depth){
  return {mesh:carve(src,kind,depth),photo:atlas(src)};
}
