// Optional measurement run only. A fresh worker owns one canvas, decodes one
// WebP at a time and sends back geometry, never source images or pixel arrays.
import {gallery} from './iron-sources.js?v=8';
import {measureIron,newFit} from './iron-measure.js';
import {buildIron} from './iron-build.js?v=16';
const now=()=>performance.now();
async function fetchPhoto(index){
  const res=await fetch(gallery[index],{
    mode:'cors',cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'
  });
  if(!res.ok)throw Error('A reference image was unavailable.');
  return res.blob();
}
async function measureOne(ctx,fit,index,blob){
  const photo=await createImageBitmap(blob);
  try{
    if(photo.width!==photo.height)throw Error('A source image changed.');
    ctx.drawImage(photo,0,0,1200,1200);
  }finally{photo.close();}
  measureIron(fit,index,ctx.getImageData(0,0,1200,1200).data,4);

}
async function run(){
  if(typeof OffscreenCanvas==='undefined'||typeof createImageBitmap==='undefined')
    throw Error('This browser cannot time an offscreen rebuild.');
  const fit=newFit(),canvas=new OffscreenCanvas(1200,1200);
  const totals={bytes:0,wait:0,measure:0};
  try{
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    // The eight named files total about 750 kB compressed. Overlap up to
    // four transfers but await each decode before allocating the next.
    const pending=[];
    function fill(){
      const index=pending.length;
      if(index<gallery.length)pending.push(fetchPhoto(index).catch(()=>null));
    }
    for(let k=0;k<4;k++)fill();
    for(let i=0;i<gallery.length;i++){
      postMessage({progress:'Reading photo '+(i+1)+' of '+gallery.length});
      const start=now(),blob=await pending[i],received=now();
      if(!blob)throw Error('A reference image was unavailable.');
      pending[i]=null;
      totals.wait+=received-start;
      totals.bytes+=blob.size;
      await measureOne(ctx,fit,i,blob);
      totals.measure+=now()-received;
      fill();
    }
  }finally{canvas.width=canvas.height=0;}
  postMessage({progress:'Building the mesh…'});
  const t=now(),buffer=buildIron(fit);
  totals.mesh=now()-t;
  postMessage({totals,buffer},[buffer]);
}
run().catch(e=>postMessage({error:e.message||'The measurement could not finish.'}));
