import {analyze} from './photo.js';
import {BYTE_LIMIT} from './catalog.js';

export function contour(canvas,tolerance=32) {
  const {width:w,height:h}=canvas;
  const get=()=>canvas.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data;
  return new Promise((resolve,reject)=>{
    let worker;
    const fallback=()=>{
      worker?.terminate();
      try {resolve(analyze(get(),w,h,tolerance));} catch(e) {reject(e);}
    };
    if(!window.Worker) return fallback();
    try {
      worker=new Worker(new URL('worker.js',import.meta.url),{type:'module'});
      worker.onmessage=({data})=>{
        worker.terminate();
        if(data.error) reject(new Error(data.error));
        else resolve(data.info);
      };
      worker.onerror=e=>{e.preventDefault();fallback();};
      const pixels=get();
      worker.postMessage({pixels,w,h,tolerance},[pixels.buffer]);
    } catch{fallback();}
  });
}
export async function decode(blob) {
  if(!blob || !blob.size || blob.size>BYTE_LIMIT) throw new Error('Use a non-empty photo smaller than 16 MB.');
  // Restrict user input to raster formats. Do not load active SVG documents.
  const bytes=new Uint8Array(await blob.slice(0,24).arrayBuffer());
  const sig=String.fromCharCode(...bytes);
  if(!(bytes[0]===255 && bytes[1]===216 || sig.startsWith('\x89PNG') ||
    sig.startsWith('RIFF') && sig.slice(8,12)==='WEBP' || /^ftyp(avi[fs]|mif1)/.test(sig.slice(4))))
    throw new Error('This photo format isn’t supported. Try a JPG, PNG, WebP or AVIF image.');
  const img=new Image();
  const url=URL.createObjectURL(blob);
  try {
    img.src=url;
    await img.decode();
    const w=img.naturalWidth,h=img.naturalHeight;
    if(Math.min(w,h)<16 || Math.max(w,h)/Math.min(w,h)>9) throw new Error('Try a larger photo with less empty space.');
    if(w*h>50000000) throw new Error('Choose an image smaller than 50 megapixels.');
    const scale=Math.min(1,900/Math.max(w,h));
    const canvas=document.createElement('canvas');
    canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    return {canvas,w,h};
  } catch(e) {
    if (e.name==='EncodingError') throw new Error('The browser couldn’t decode this image. Try a JPG, PNG or WebP photo.');
    throw e;
  } finally { URL.revokeObjectURL(url); }
}
