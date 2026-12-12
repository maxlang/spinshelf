import {readCatalog,fetchPhoto,BYTE_LIMIT} from './catalog.js';
import {decode} from './images.js';
import {bootPhoto,preview} from './boot-model.js?v=6';

export function aisleRecords(data){
  return readCatalog(data,1000,true).map((entry,k)=>({
    id:'temp-'+k,name:entry.name,listing:entry.listing,url:entry.url,temporary:true
  }));
}
export async function aisleFiles(files){
  const all=Array.from(files);
  if(all.length===1&&/\.json$/i.test(all[0].name)){
    if(all[0].size>BYTE_LIMIT)throw Error('Use a catalog under 16 MB.');
    return aisleRecords(JSON.parse(await all[0].text()));
  }
  const images=all.filter(f=>/^image\/(png|jpeg|webp|avif)$/i.test(f.type));
  if(!images.length)throw Error('Choose product photos or one UCP JSON file.');
  return images.slice(0,1000).map((file,k)=>({id:'temp-'+k,name:file.name.replace(/\.[^.]+$/,'').replaceAll('_',' '),temporary:true,file}));
}
export function thumbnailQueue(done,compact=false){
  const parallel=compact?1:3,limit=compact?72:260;
  const cache=new Map(),tasks=new Map(),jobs=new Map();
  let open=true;
  function pump(){
    if(!open||jobs.size>=parallel||!tasks.size)return;
    const [r]=tasks.keys();tasks.delete(r);
    const ctl=new AbortController();jobs.set(r,ctl);
    const abort=setTimeout(()=>ctl.abort(),12000);
    (async()=>{
      const blob=r.file||await fetchPhoto(r.url,ctl.signal);
      if(ctl.signal.aborted||!open)return;
      const {canvas}=await decode(blob);
      const w=canvas.width,h=canvas.height;
      const s=Math.min(1,310/Math.max(w,h));
      const small=document.createElement('canvas');
      small.width=Math.round(w*s);small.height=Math.round(h*s);
      const ctx=small.getContext('2d');ctx.drawImage(canvas,0,0,small.width,small.height);
      canvas.width=1;canvas.height=1;
      let thumb=small;
      try{thumb=preview(bootPhoto(ctx.getImageData(0,0,small.width,small.height).data,small.width,small.height));}catch{}
      try{return thumb.toDataURL('image/webp',.88);}
      finally{thumb.width=0;small.width=0;}
    })().catch(()=>null).then(url=>{
      clearTimeout(abort);jobs.delete(r);
      if(!open)return;
      cache.set(r,url||null);
      if(cache.size>limit)cache.delete(cache.keys().next().value);
      done(r,url);pump();
    });
    pump();
  }
  return {
    photo(r){
      if(cache.has(r))return cache.get(r);
      if(!jobs.has(r))tasks.set(r,true);
      pump();return undefined;
    },
    constrain(visible){
      const permitted=new Set(visible);
      for(const r of tasks.keys())if(!permitted.has(r))tasks.delete(r);
    },
    close(){open=false;for(const ctl of jobs.values())ctl.abort();cache.clear();tasks.clear();}
  };
}
