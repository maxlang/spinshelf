// Product coordinates: +x right, +y down, +z toward viewer. The original
// front image is projected onto a half-shell. A second, readable front
// faces away, as on a two-sided display stand. No mirrored ingredients.
export const thickness = {can:1, bottle:1, jar:1, box:.385, pouch:.48, cutout:.085};
const clamp=(a,l,h)=>Math.max(l,Math.min(a,h));
const mix=(a,b,t)=>a*(1-t)+b*t;
const pow=(x,p)=>Math.sign(x)*Math.pow(Math.abs(x)<1e-8?0:Math.abs(x),p);
const PI=Math.PI;
export function makeMesh(photo,kind,depth=thickness[kind]) {
  const {ratio,profile,H,W}=photo, radius=ratio*.5;
  const pos=[], indices=[];
  const point=(...v)=>{pos.push(...v);return pos.length/9-1;};
  const quad=(a,b,c,d)=>indices.push(a,b,c,b,d,c);
  const isBox=kind==='box', isBag=kind==='pouch', flat=kind==='cutout';
  if(flat) {
    // Alpha-tested faces plus the walls of the outline, including holes.
    // Interiors cost two triangles per face rather than dozens of layers.
    const z=depth*radius;
    for(const sign of [1,-1]) {
      const start=pos.length/9;
      for(const v of [0,1]) for(const u of [0,1])
        point((u-.5)*ratio,v-.5,z*sign,u,v,0,0,sign,sign<0?.72:0);
      quad(start,start+1,start+2,start+3);
    }
    // Work on a coarser occupancy grid for side walls. Back off for noisy
    // masks so all parts fit a portable 16-bit index buffer.
    let step=Math.max(1,Math.ceil(Math.max(W,H)/300));
    while(true) {
      pos.length=8*9;indices.length=12;
      const sample=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&photo.crop[(y*W+x)*4+3]>=105;
      const wall=(x,y,X,Y,px,py)=>{
        const start=pos.length/9;
        for(const zz of [-z,z]) {
          point((x/W-.5)*ratio,y/H-.5,zz,(px+.5)/W,(py+.5)/H,0,0,1,-1);
          point((X/W-.5)*ratio,Y/H-.5,zz,(px+.5)/W,(py+.5)/H,0,0,1,-1);
        }
        quad(start,start+1,start+2,start+3);
      };
      const offset=step>>1;
      rows:for(let y=0;y<H;y+=step)for(let x=0;x<W;x+=step) {
        const px=Math.min(x+offset,W-1),py=Math.min(y+offset,H-1);
        if(!sample(px,py))continue;
        const X=Math.min(W,x+step),Y=Math.min(H,y+step);
        if(!sample(px-step,py))wall(x,y,x,Y,px,py);
        if(!sample(px+step,py))wall(X,y,X,Y,px,py);
        if(!sample(px,py-step))wall(x,y,X,y,px,py);
        if(!sample(px,py+step))wall(x,Y,X,Y,px,py);
        if(pos.length>65000*9)break rows;
      }
      if(pos.length<=65000*9)break;
      step*=2;
    }
  } else {
    const m=isBox?40:48, n=isBox?6:isBag?58:112;
    const rings=[];
    for(let j=0;j<=n;j++) {
      const t=j/n;
      // Settle noisy boundaries over a short moving window while retaining
      // small features such as the lip of a can or cap of a bottle.
      const faceT=isBox||isBag?t:clamp(t,kind==='jar' ? .014 : .009,kind==='jar' ? .98 : .99);
      const y=Math.round(clamp(faceT,.004,.996)*(H-1)), r=Math.max(1,Math.round(H/460));
      let a=0,b=0,c=0;
      for(let k=Math.max(0,y-r);k<=Math.min(H-1,y+r);k++) {
        a+=profile[k][0];b+=profile[k][1];c++;
      }
      a/=c;b/=c;
      let width=clamp(b-a,.07,1);
      if(isBox) width=1;
      if(isBag) width=clamp(width,.84,1);
      let d=radius*depth*width;
      if(isBag) {
        // Compressed sealed lip, full middle and a standing gusset at the foot.
        const inflate=clamp((t-.06)*5,0,1);
        d*=.13+.87*inflate*inflate*(3-2*inflate);
        d*=.9+.1*Math.sin(t*PI);
      }
      rings.push({t,a,b,v:faceT,r:radius*width,d});
    }
    for(const sign of [1,-1]) {
      const base=pos.length/9;
      for(let j=0;j<=n;j++) {
        const {t,a,b,r,d}=rings[j];
        const prev=rings[Math.max(0,j-1)], next=rings[Math.min(n,j+1)];
        const slope=clamp((next.r-prev.r)/(next.t-prev.t),-2,2);
        for(let i=0;i<=m;i++) {
          const angle=(i/m-.5)*PI, s=Math.sin(angle),c=i===0||i===m?0:Math.cos(angle);
          const p=isBox ? .044 : isBag ? .53 : 1;
          const fx=pow(s,p), fz=pow(c,p);
          let nx=pow(s,2-p), nz=pow(c,2-p)*r/d, ny=-slope;
          let x=r*fx, z=d*fz;
          if(isBag) {
            const fold=Math.exp(-Math.pow((Math.abs(fx)-.89)*17,2));
            z*=1-.2*fold;
            nx+=.22*Math.sin(32*fx)*Math.pow(Math.abs(fx),4);
            ny*=.23;
          }
          const norm=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;
          // Cereal cartons have perfectly planar printed faces. Round stock
          // keeps projected label proportions at the front, tapering at the seam.
          const u0=isBox || isBag?fx:mix(s,angle*2/PI,.15);
          const pad=Math.min(.055,(isBox?1.5:3.0)/W);
          const u=mix(a+pad,b-pad,.5+.5*u0);
          const v=clamp(rings[j].v,1.5/H,1-1.5/H);
          const fade=isBox?clamp((Math.abs(nx)/norm-.18)*1.6,0,1):
            isBag?clamp((Math.abs(fx)-.945)*9,0,.52):0;
          point(x*sign,t-.5,z*sign,u,v,sign*nx/norm,ny/norm,sign*nz/norm,fade);
          if(j>0 && i>0) {
            const q=base+j*(m+1)+i;
            quad(q-m-2,q-m-1,q-1,q);
          }
        }
      }
      // Close each shell. Reuse the ring's coordinates to avoid hairline gaps.
      for(const j of [0,n]) {
        const {r,d,t}=rings[j], dir=j===0?-1:1;
        const cent=point(0,t-.5,0,.5,.5,0,dir,0,2);
        for(let i=0;i<=m;i++) {
          const k=9*(base+j*(m+1)+i), x=pos[k],z=pos[k+2];
          const q=point(x,t-.5,z,x/(2*r)+.5,z/(2*d)+.5,0,dir,0,2);
          if(i) indices.push(cent,q-1,q);
        }
      }
    }
  }
  const extent=ratio*Math.sqrt(1+(isBox||isBag||flat?depth*depth:Math.max(0,depth*depth-1)));
  return {v:Float32Array.from(pos),i:Uint16Array.from(indices),kind,depth,extent};
}
