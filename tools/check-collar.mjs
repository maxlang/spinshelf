// Measure silhouette error in CSS pixels over a small front turn. Use a
// four-sample still at 1.8x the logical resolution as each pose's reference.
// Geometry only. This is independent of the machine's frame rate.
import {frameBounds,projectedBounds} from '../dist/inspection.js';
import {motionScale} from '../dist/motion-quality.js';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import fs from 'node:fs';
const W=390,H=610;
const boot=process.argv.find(a=>a.startsWith('--boot='))?.slice(7)??'iron';
if(!['iron','black'].includes(boot))throw Error('Choose iron or black');
const prior=process.argv.slice(2).find(a=>!a.startsWith('--boot='));
if(prior&&boot!=='iron')throw Error('Only the Iron Ranger has a v12 reference');
const sets=[['current',new URL('../dist/',import.meta.url),[2,1,0].map(t=>Math.round(W*H*motionScale(W*H,3,t,false)**2))]];
if(prior)sets.unshift(['v12',pathToFileURL(resolve(prior)+'/'),[160000]]);
console.log('revision · motion pixels · comparisons · edge error (px) · frame-to-frame error change (px)');
for(const [label,dir,limits] of sets){
 const api=await import(new URL('iron.js',dir));
 const model=api.decodeIron(Uint8Array.from(fs.readFileSync(new URL('assets/'+boot+'.bin',dir))).buffer,false,boot);
 const all=limits.map(c=>({c,dev:0,change:0,n:0}));
 for(let k=0;k<20;k++){
   const yaw=1.412+.012*k,tilt=.23+k*.001;
   const frame=frameBounds(projectedBounds(model.mesh.v,yaw,tilt),W,H);
   function trace(scale,still){
     const w=Math.round(scale*W),h=Math.round(scale*H),o=new Uint8ClampedArray(w*h*4);
     api.renderIron(model,w,h,yaw,tilt,frame.scale*scale,o,still?'still':'motion',frame.x*scale,frame.y*scale);
     function first(x){
       let T=0;
       for(let y=0;y<h*.32;y++){
         const a=o[4*(y*w+x)+3];T+=1-a/255;
         if(a===255)break;
       }
       return (T-h/2)/scale;
     }
     return Array.from({length:90},(_,j)=>{
       const u=w/2+(j-45)*scale-.5,x=Math.floor(u);
       return first(x)*(1-(u-x))+first(x+1)*(u-x);
     });
   }
   const base=trace(1.8,true);
   for(const s of all){
      const edge=trace(Math.sqrt(s.c/(W*H)),false);
      const errors=edge.map((p,j)=>p-base[j]);
      if(s.last)for(let j=0;j<edge.length;j++){

       s.dev+=Math.abs(errors[j]);s.change+=Math.abs(errors[j]-s.last[j]);s.n++;
      }
      s.last=errors;
   }
 }
 for(let {c,dev,change,n} of all)console.log(boot,label,c,n,dev/n,change/n);
}
