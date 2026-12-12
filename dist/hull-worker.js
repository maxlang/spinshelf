import {combine} from './hull.js';
self.onmessage=({data:{src,kind,depth}})=>{
  try {
    const result=combine(src,kind,depth);
    self.postMessage({result},[result.mesh.v.buffer,result.mesh.i.buffer,result.photo.crop.buffer]);
  }catch(e){self.postMessage({error:e.message});}
};
