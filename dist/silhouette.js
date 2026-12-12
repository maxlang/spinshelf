// For the software motion pass, recover subpixel coverage from the
// projected geometry itself. A nearly horizontal cut can move a fraction
// of a pixel for many frames without crossing a pixel center. Blurring
// the binary mask alone still makes those rows pop on and off together.
// Store an edge once, with the opposite vertex of each incident
// triangle. The temporary hash table is discarded after the first turn.
function outlineEdges(i){
  const slots=new Uint32Array(2**Math.ceil(Math.log2(i.length+1)));
  const list=new Uint16Array(i.length*4);
  let n=0;
  for(let j=0;j<i.length;j+=3)for(let k=0;k<3;k++){
    const a=i[j+k],b=i[j+(k+1)%3],c=i[j+(k+2)%3];
    const x=Math.min(a,b),y=Math.max(a,b);
    let index=(Math.imul(x,73856093)^Math.imul(y,19349663))&(slots.length-1);
    while(slots[index]){
      const edge=slots[index]-1;
      if(list[edge]===x&&list[edge+1]===y)break;
      index=(index+1)&(slots.length-1);
    }
    if(slots[index])list[slots[index]+2]=c;
    else{
      slots[index]=n+1;
      list[n++]=x;list[n++]=y;list[n++]=c;list[n++]=c;
    }
  }
  return list.slice(0,n);
}
function coverage(t,r){
  return t<=-r?0:t<r?(t+r)**2/(4*r):t<=1-r?t:t<1+r?1-(1+r-t)**2/(4*r):1;
}
export function contour(model,out,w,h){
  const {screen:a,mesh:{i}}=model,axis=Math.max(w,h);
  if(w<5||h<5)return;
  const edges=model.mesh.edges??=outlineEdges(i);
  if(!model.limits||model.limits.length<axis*4)model.limits=new Float32Array(axis*4);
  const e=model.limits;
  e.fill(1e6,0,2*axis);e.fill(-1e6,2*axis,4*axis);
  function edge(ax,ay,bx,by,offset,n){
    if(ax>bx){
      const x=ax,y=ay;ax=bx;ay=by;bx=x;by=y;
    }
    const from=Math.max(0,Math.ceil(ax-.5)),to=Math.min(n-1,Math.floor(bx-.5));
    if(from>to||bx-ax<1e-6)return;
    const slope=(by-ay)/(bx-ax);
    let y=ay+(from+.5-ax)*slope;
    for(let s=from+offset;s<=to+offset;s++,y+=slope){
      if(y<e[s])e[s]=y;
      if(y>e[s+2*axis])e[s+2*axis]=y;
    }
  }
  for(let j=0;j<edges.length;j+=4){
    const u=edges[j]*12,v=edges[j+1]*12,r=edges[j+2]*12,s=edges[j+3]*12;
    const x=a[u],y=a[u+1],p=a[v],q=a[v+1],dx=p-x,dy=q-y;
    // Adjacent faces cover both sides of an interior projected edge.
    if(r!==s&&(dx*(a[r+1]-y)-dy*(a[r]-x))*(dx*(a[s+1]-y)-dy*(a[s]-x))<0)continue;
    edge(x,y,p,q,0,w);edge(y,x,q,p,axis,h);
  }
  function resolve(offset,n,limit,step,inc,sign){
    for(let k=1;k<n-1;k++){
      const j=offset+k,y=e[j];
      if(y<2||y>=limit-2)continue;
      const slope=Math.max(Math.abs(e[j+1]-y),Math.abs(e[j-1]-y));
      // At steep slopes the complementary scan has higher accuracy.
      // Leave disconnected extremities to the original edge filter.
      if(slope>1.05)continue;
      const center=Math.floor(y),p=4*(k*step+center*inc),s=4*inc*sign;
      if(out[p+s+3]<144||out[p+2*s+3]<160||out[p-s+3]>121)continue;
      const fraction=sign>0?1-(y-center):y-center;
      const radius=Math.max(.105,.5*slope);
      if(!out[p+3])for(let ch=0;ch<3;ch++)out[p+ch]=out[p+s+ch];
      if(!out[p-s+3])for(let ch=0;ch<3;ch++)out[p-s+ch]=out[p+ch];
      out[p-s+3]=255*coverage(fraction-1,radius);
      out[p+3]=255*coverage(fraction,radius);
      out[p+s+3]=255*coverage(fraction+1,radius);
    }
  }
  resolve(0,w,h,1,w,1);resolve(axis,h,w,w,1,1);
  resolve(2*axis,w,h,1,w,-1);resolve(3*axis,h,w,w,1,-1);
}
