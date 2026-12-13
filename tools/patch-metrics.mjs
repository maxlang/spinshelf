// Pure RGBA measurements. The audit pins the projection at 1024px so
// spatial tolerances are comparable between versions and across finishes.
export const policy={
  tile:64, foreground:.16, shape:.35, deltaE:16, ridge:27, radius:4,
  unmatched:.82, minRidges:80, neutralMin:121, neutralRange:22,
  neutralArea:60, weakRatio:.55, minimumContrast:14, weakRun:3
};
const round=x=>Math.round(x*1000)/1000;
const linear=Array.from({length:256},(_,i)=>{
  const t=i/255;
  return t<=.04045?t/12.92:((t+.055)/1.055)**2.4;
});
// CIE 1976 L*a*b* difference of the two mean linear RGB colors, D65.
// Lightness includes real changes in exposure and renderer lighting.
function lab([r,g,b],n){
  function f(v){const t=v/n;return t>.008856?Math.cbrt(t):7.787*t+16/116;}
  const x=f((.4124564*r+.3575761*g+.1804375*b)/.95047);
  const y=f(.2126729*r+.7151522*g+.072175*b);
  const z=f((.0193339*r+.119192*g+.9503041*b)/1.08883);
  return [116*y-16,500*(x-y),200*(y-z)];
}
function gray(rgba,n){
  if(!Number.isInteger(n)||rgba.length!==n*n*4)throw Error('Expected a square RGBA view');
  const g=new Float32Array(n*n);
  for(let i=0,j=0;i<g.length;i++,j+=4)g[i]=.2126*rgba[j]+.7152*rgba[j+1]+.0722*rgba[j+2];
  return g;
}
const solid=(rgba,i)=>rgba[4*i+3]>=128;
function features(pixels,n,policy){
  const g=gray(pixels,n),core=new Uint8Array(n*n),ridge=new Uint8Array(n*n);
  for(let y=2;y<n-2;y++)for(let x=2;x<n-2;x++){
    const i=y*n+x;
    if(!solid(pixels,i)||!solid(pixels,i+2)||!solid(pixels,i-2)||!solid(pixels,i-2*n)||!solid(pixels,i+2*n))continue;
    core[i]=1;
    // Four bits describe bright/dark narrow lines in two directions.
    // A line cannot match a hole in the silhouette or a line of opposite sign.
    const h=g[i]-(g[i+2]+g[i-2])*.5,v=g[i]-(g[i+2*n]+g[i-2*n])*.5;
    ridge[i]=(h>policy.ridge?1:h<-policy.ridge?2:0)|(v>policy.ridge?4:v<-policy.ridge?8:0);
  }
  const nearby=new Uint8Array(n*n),r=policy.radius;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const bit=ridge[y*n+x];if(!bit)continue;
    for(let v=Math.max(y-r,0);v<=Math.min(n-1,y+r);v++)
      for(let u=Math.max(x-r,0);u<=Math.min(n-1,x+r);u++)nearby[v*n+u]|=bit;
  }
  return {core,ridge,nearby};
}
export function compare(photo,render,n,p=policy){
  const {tile}=p;
  if(n%tile)throw Error('Tile must divide the viewport');
  const a=features(photo,n,p),b=features(render,n,p),patches=[];
  let common=0,total=0;
  for(let y=0;y<n;y+=tile)for(let x=0;x<n;x+=tile){
    const rgbA=[0,0,0],rgbB=[0,0,0];
    let union=0,both=0,inside=0,miss=0,extra=0,refLines=0,modelLines=0;
    for(let v=y;v<y+tile;v++)for(let u=x;u<x+tile;u++){
      const i=v*n+u;
      const ref=solid(photo,i),model=solid(render,i);
      if(!ref&&!model)continue;
      union++;
      if(!ref||!model)continue;
      both++;
      if(!a.core[i]||!b.core[i])continue;
      inside++;
      if(a.ridge[i]){refLines++;if(!(a.ridge[i]&b.nearby[i]))miss++;}
      if(b.ridge[i]){modelLines++;if(!(b.ridge[i]&a.nearby[i]))extra++;}
      for(let k=0;k<3;k++){
        rgbA[k]+=linear[photo[i*4+k]];rgbB[k]+=linear[render[i*4+k]];
      }
    }
    common+=both;total+=union;
    if(union<p.foreground*tile*tile)continue;
    const shape=1-both/union;
    let deltaE=null,deltaL=null;
    if(inside>=tile*tile*.10){
      const photoLab=lab(rgbA,inside),renderLab=lab(rgbB,inside);
      deltaE=round(Math.hypot(...photoLab.map((c,i)=>c-renderLab[i])));
      deltaL=round(renderLab[0]-photoLab[0]);
    }
    const missing=refLines>=p.minRidges?round(miss/refLines):null;
    const added=modelLines>=p.minRidges?round(extra/modelLines):null;
    const severity={shape:shape/p.shape,color:deltaE/p.deltaE,
      lost:missing/p.unmatched,added:added/p.unmatched};
    const flags=Object.keys(severity).filter(k=>severity[k]>=1);
    patches.push({x,y,union,both,inside,shape:round(shape),deltaE,deltaL,refLines,modelLines,missing,added,
      priority:round(Math.max(...Object.values(severity))),flags});
  }
  if(!common)throw Error('No shared foreground. Check the pose and source crop.');
  return {patches,overlap:round(common/total)};
}
// In these dark rubber heels a broad neutral light patch at the boundary
// suggests studio spill. Use an 8-connected component so tiny dots and
// cream thread outside the heel do not cause an alarm. Test the source
// separately because a mistaken mask can look perfect in a direct diff.
export function matte(rgba,n,[x0,y0,x1,y1],p=policy){
  const pixels=new Uint8Array(n*n);
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const i=y*n+x,k=4*i;
    const r=rgba[k],g=rgba[k+1],b=rgba[k+2],lo=Math.min(r,g,b);
    if(rgba[k+3]>230&&lo>p.neutralMin&&Math.max(r,g,b)-lo<p.neutralRange)pixels[i]=1;
  }
  let largest=0,box=null;
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const i=y*n+x;
    if(!pixels[i])continue;
    pixels[i]=0;
    const todo=[i];
    let left=x,right=x,top=y,bottom=y,edge=false;
    for(let j=0;j<todo.length;j++){
      const a=todo[j],xx=a%n,yy=Math.floor(a/n);
      left=Math.min(left,xx);right=Math.max(right,xx);top=Math.min(top,yy);bottom=Math.max(bottom,yy);
      // Allow a few pixels of antialiasing between the matte and boundary.
      if(xx<3||xx>=n-3||yy<3||yy>=n-3||rgba[(a-3)*4+3]<230||rgba[(a+3)*4+3]<230||rgba[(a-3*n)*4+3]<230||rgba[(a+3*n)*4+3]<230)edge=true;
      for(let v=Math.max(yy-1,y0);v<=Math.min(yy+1,y1-1);v++)
        for(let u=Math.max(xx-1,x0);u<=Math.min(xx+1,x1-1);u++){
          const k=v*n+u;
          if(pixels[k]){pixels[k]=0;todo.push(k);}
        }
    }
    if(edge&&todo.length>largest){largest=todo.length;box=[left,top,right-left+1,bottom-top+1];}
  }
  return {largest,box,flagged:largest>=p.neutralArea};
}

// Contrast along a traced seam. Each 8px station searches across the
// expected thread direction, then averages responses along it. Adjacent
// weak stations indicate a sustained interruption rather than one dash.
export function traceThread(photo,render,n,points,{horizontal=false,radius=16,pair=false}={},p=policy){
  const a=gray(photo,n),b=gray(render,n);
  const strength=(g,rgba,x,y)=>{
    const across=horizontal?n:1,along=horizontal?1:n;
    const scores=[];
    for(let offset=-radius;offset<=radius;offset++){
      let response=0;
      for(let d=-3;d<=3;d++){
        const i=y*n+x+d*along+offset*across;
        if(!solid(rgba,i)||!solid(rgba,i+3*across)||!solid(rgba,i-3*across))continue;
        response+=.5*(g[i-3*across]+g[i+3*across])-g[i];
      }
      scores.push(pair?response/7:Math.abs(response)/7);
    }
    if(!pair)return Math.max(...scores);
    // Dark parallel seams. A single strong panel edge is insufficient.
    let best=0;
    for(let i=0;i<scores.length;i++)for(let j=i+6;j<=i+24&&j<scores.length;j++)
      best=Math.max(best,Math.min(scores[i],scores[j]));
    return best;
  };
  let longest=0,run=0,weak=0,visible=0;
  const stations=points.map(([x,y])=>{
    if(Math.min(x,y,n-1-x,n-1-y)<radius+4)throw Error('Seam anchor outside the registered image');
    const source=round(strength(a,photo,x,y)),model=round(strength(b,render,x,y));
    const observed=source>=p.minimumContrast;
    const gap=observed&&model<source*p.weakRatio;
    if(observed)visible++;
    if(gap){weak++;longest=Math.max(longest,++run);}else run=0;
    return {x,y,source,model,observed,gap};
  });
  return {stations,visible,weak,longest,flagged:longest>=p.weakRun};
}
