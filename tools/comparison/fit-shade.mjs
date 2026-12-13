// A small diffuse correction shared by all views, never a screen overlay.
// Solve in the same smooth basis as the deformation. Bound every channel
// in the shader, preserving the original grain, seams and bright hardware.
import {handles,partWeights} from '../../dist/fit-parts.js';
const n=handles.length;
export function collect(samples,photo,out,frame,depth){
  const {cx,cy,mag,yaw,pitch,lens:{roll,focal}}=frame;
  const cyaw=Math.cos(yaw),syaw=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const c=Math.cos(roll),s=Math.sin(roll);
  for(let i=6;i<1018;i+=6)for(let j=6;j<1018;j+=6){
    const k=1024*i+j,p=4*k,z=depth[k];
    if(z<-10||photo[p+3]<240||out[p+3]<240)continue;
    if([4,-4,4096,-4096].some(d=>photo[p+4*d+3]<210||out[p+4*d+3]<210))continue;
    const r=[0,1,2].map(h=>photo[p+h]-out[p+h]);
    if(Math.max(...r.map(Math.abs))>65||photo[p]>172||out[p]>172)continue;
    const u=(j+.5-cx)*(1-focal*z)/mag,v=(i+.5-cy)*(1-focal*z)/mag;
    const a=c*u+s*v,b=c*v-s*u,d=sp*b+cp*z;
    const x=642-550*(cyaw*a-syaw*d),y=703+550*(cp*b-sp*z),w=550*(syaw*a+cyaw*d);
    if(y>882||y<410)continue;
    samples.push({r,basis:partWeights(x,y,w,new Float32Array(n))});
  }
}
export function solveTones(samples){
  const coeff=new Float64Array(3*n);
  for(let pass=0;pass<4;pass++){
    const A=new Float64Array(n*n),b=new Float64Array(n*3);
    for(let i=0;i<n;i++)A[i*n+i]=38;
    for(const {basis,r} of samples){
      let squared=0;
      for(let k=0;k<3;k++){
        let diff=r[k];
        for(let i=0;i<n;i++)diff-=basis[i]*coeff[i*3+k];
        squared+=diff*diff;
      }
      const weight=1/Math.sqrt(1+squared/432);
      for(let i=0;i<n;i++)if(basis[i]>.00001){
        const f=weight*basis[i];
        for(let j=0;j<=i;j++)A[i*n+j]+=f*basis[j];
        for(let k=0;k<3;k++)b[i*3+k]+=f*r[k];
      }
    }
    // Cholesky, then forward and backward substitutions for the three channels.
    for(let i=0;i<n;i++){
      for(let j=0;j<=i;j++){
        let e=A[i*n+j];
        for(let h=0;h<j;h++)e-=A[i*n+h]*A[j*n+h];
        A[i*n+j]=i===j?Math.sqrt(e):e/A[j*n+j];
      }
      for(let k=0;k<3;k++){
        let e=b[i*3+k];
        for(let j=0;j<i;j++)e-=A[i*n+j]*b[j*3+k];
        b[i*3+k]=e/A[i*n+i];
      }
    }
    for(let i=n-1;i>=0;i--)for(let k=0;k<3;k++){
      let e=b[i*3+k];
      for(let j=i+1;j<n;j++)e-=A[j*n+i]*coeff[j*3+k];
      coeff[i*3+k]=e/A[i*n+i];
    }
  }
  return Array.from(coeff,a=>+a.toFixed(3));
}
export function rgbError(photo,out){
  let n=0,sum=0;
  for(let p=0;p<out.length;p+=4)if(photo[p+3]>240&&out[p+3]>240){
    for(let k=0;k<3;k++)sum+=Math.abs(photo[p+k]-out[p+k]);
    n+=3;
  }
  return +(sum/n).toFixed(3);
}

// Fit three surface-specific lighting terms to their actual render
// derivatives. Pseudo-Huber weights suppress highlights and occlusion
// outliers. Masks are the measured supports of these three responses.
export function solveResponse(photos,render){
  const base=photos.map((_,j)=>render(j,[0,0,0]));
  const limit=[58,34,26];
  return limit.map((bound,i)=>{
    const terms=[0,0,0],samples=[];
    terms[i]=20;
    for(const [j,photo] of photos.entries()){
      const trial=render(j,terms);
      for(let p=0;p<trial.length;p+=4){
        if(photo[p+3]<240||trial[p+3]<240)continue;
        const ref=base[j];
        const gain=(trial[p]+trial[p+1]+trial[p+2]-ref[p]-ref[p+1]-ref[p+2])/60;
        if(gain<.08)continue;
        const residual=(photo[p]+photo[p+1]+photo[p+2]-ref[p]-ref[p+1]-ref[p+2])/3;
        samples.push(gain,residual);
      }
    }
    let fit=0;
    for(let it=0;it<6;it++){
      let numerator=0,denominator=90;
      for(let k=0;k<samples.length;k+=2){
        const gain=samples[k],delta=samples[k+1],w=1/Math.sqrt(1+((delta-fit*gain)/17)**2);
        numerator+=w*gain*delta;
        denominator+=w*gain*gain;
      }
      fit=numerator/denominator;
    }
    return Math.min(bound,Math.max(0,+fit.toFixed(2)));
  });
}

// Compare the same pixels before and after reflection suppression. Locate
// white peaks on the uncorrected 1024 front quarter to avoid selecting
// only stitches that survive the correction. A dimmed row fails too.
export function quarterGlare(photo,before,after){
  const luma=(data,x,y)=>{
    const p=4*(1024*y+x);
    return (data[p]+data[p+1]+data[p+2])/3;
  };
  let n=0;
  const totals=[[0,0,0],[0,0,0]];
  for(let x=296;x<493;x++){
    let row=0,peak=0;
    for(let y=602;y<729;y++){
      const value=luma(before,x,y);
      if(value>peak){peak=value;row=y;}
    }
    if(peak<140)continue;
    n++;
    for(const [j,data] of [before,after].entries()){
      const t=totals[j];
      t[1]+=luma(data,x,row);
      let neighbor=0;
      for(let d=-22;d<=23;d++){
        const intensity=luma(data,x,row+d);
        t[0]+=Math.abs(intensity-luma(photo,x,row+d))/46;
        if(Math.abs(d)>=5&&Math.abs(d)<=15)neighbor=Math.max(neighbor,intensity);
      }
      t[2]+=neighbor;
    }
  }
  const [raw,adjusted]=totals.map(t=>t.map(value=>+(value/n).toFixed(2)));
  if(n<110||adjusted[0]>=raw[0]||adjusted[1]<raw[1]*.9||adjusted[2]>=raw[2])
    throw Error('Review front-quarter thread continuity and reflection');
  return {columns:n,raw,adjusted};
}
