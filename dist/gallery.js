import {decode,contour} from './images.js';
import {fetchPhoto} from './catalog.js';
import {combine,silhouette} from './hull.js';
import {filename,rankViews,assignViews,orderedViews,measuredDepth,inferType,isMulti,viewNote} from './views.js';

export function candidates(records){
  // Never drop all stills for an ambiguous label. A user can fix the guess.
  const ranked=rankViews(records);
  return ranked.length?ranked:records.slice(0,1);
}
export async function loadGallery(records,signal,onProgress=()=>{}){
  const entries=[],errors=[];
  const selected=candidates(records);
  // One high-resolution decode at a time per product.
  for(const record of selected){
    signal.throwIfAborted();
    onProgress(entries.length+errors.length+1,selected.length);
    try{
      const blob=record.file||await fetchPhoto(record.url,signal);
      const source=await decode(blob);
      signal.throwIfAborted();
      const photo=await contour(source.canvas);
      entries.push({...record,source,photo});
    }catch(e){
      if(signal.aborted)throw e;
      errors.push(e.message);
    }
  }
  signal.throwIfAborted();
  if(!entries.length)throw new Error(errors[0]||'No readable photos found.');
  return {entries,roles:assignViews(entries),errors};
}
export function guessShape(name,views){
  const p=views[0].photo;
  const e=views[0];
  const type=inferType([name,e.hint,e.file?.name,filename(e.url)].join(' '),p);
  if(views.filter(Boolean).length>1 || type!=='hull' && !p.busy)return type;
  return /coffee|pouch|bag\b/i.test(name) && !p.busy && p.guess==='box'?'pouch':p.guess;
}
function buildViews(views,kind,signal) {
  const src=views.map(v=>v?.photo||null),depth=measuredDepth(views,kind);
  return new Promise((resolve,reject)=>{
    let worker;
    const close=()=>{worker?.terminate();signal?.removeEventListener('abort',abort);};
    const abort=()=>{close();reject(new DOMException('Cancelled','AbortError'));};
    const fallback=()=>{
      close();
      try {resolve(combine(src,kind,depth));} catch(e) {reject(e);}
    };
    if(signal?.aborted)return abort();
    if(!globalThis.Worker)return fallback();
    try {
      worker=new Worker(new URL('hull-worker.js',import.meta.url),{type:'module'});
      signal?.addEventListener('abort',abort,{once:true});
      worker.onmessage=({data})=>{
        close();
        if(data.error)reject(new Error(data.error));else resolve(data.result);
      };
      worker.onerror=e=>{e.preventDefault();fallback();};
      worker.postMessage({src,kind,depth});
    }catch{fallback();}
  });
}
export async function makeProduct({entries,roles},name,kind,signal,label='UCP catalog'){
  const views=orderedViews(entries,roles);
  if(!views[0])throw new Error('Assign one photo to Front.');
  const {source,photo,listing,model}=views[0];
  kind=kind||guessShape(name,views);
  // The bundled demonstrator can also come through the example catalog.
  // Keep its known zipper placement without retaining any external URL.
  const daypack=views[0].url===new URL('assets/pack-front.webp',import.meta.url).href;
  const common={source,name,kind,listing,model,daypack};
  if(!isMulti(kind))return {...common,photo,detail:label+' · '+source.w+' × '+source.h+' px'};
  const result=await buildViews(views,kind,signal);
  if(!result.mesh.i.length)throw new Error('Couldn’t fit a surface. Try a clearer silhouette.');
  // Release files, unused camera shots and remote media URLs after fitting.
  return {...common,...result,views:views.map(v=>v?{photo:silhouette(v.photo),source:v.source}:null),detail:viewNote(views)};
}
