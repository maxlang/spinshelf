// Image-space appearance test. Measure the rendered segments separately
// from the shader, with the same frame and thresholds for both versions.
import {aim} from '../../dist/iron-views.js';
import {renderIron} from '../../dist/iron.js';
export function threadPitch(model,yaw){
  const w=860,h=250,scale=1780,pitch=.06;
  const {x,y}=aim(['',yaw,pitch,236,model.spec.id==='black'?701:694,-21],scale);
  const out=new Uint8ClampedArray(w*h*4);
  model.lens=null;
  renderIron(model,w,h,yaw,pitch,scale,out,'still',x,y);
  const runs=[];
  let run=null;
  for(let u=0;u<w;u++){
    let best=0;
    for(let v=82;v<165;v++){
      const p=4*(u+w*v);
      best=Math.max(best,(out[p]+out[p+1]+out[p+2])/3);
    }
    if(best>194){
      if(!run){run={sum:0,weight:0,start:u,end:u};runs.push(run);}
      run.sum+=(best-194)*u;run.weight+=best-194;run.end=u;
    }else if(run&&u-run.end>2)run=null;
  }
  const side=yaw> -1.3;
  const selected=runs.filter(r=>{
    const center=r.sum/r.weight-w/2;
    return r.weight>40&&center>(side?-184:-198)&&center<(side?122:198);
  });
  const points=selected.map(r=>r.sum/r.weight);
  const delta=points.slice(1).map((q,j)=>q-points[j]);
  const mean=delta.reduce((x,y)=>x+y,0)/delta.length;
  const pitchCV=Math.sqrt(delta.reduce((s,x)=>s+(x-mean)**2,0)/delta.length)/mean;
  return {stitches:points.length,pitchCV:+pitchCV.toFixed(3),longest:Math.max(...selected.map(r=>r.end+1-r.start))};
}
