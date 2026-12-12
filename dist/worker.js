import {analyze} from './photo.js';
self.onmessage=({data:{pixels,w,h,tolerance}})=>{
  try {
    const info=analyze(pixels,w,h,tolerance);
    self.postMessage({info},[info.crop.buffer]);
  } catch(e) { self.postMessage({error:e.message}); }
};
