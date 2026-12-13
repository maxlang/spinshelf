import {buildBoot} from './boot-model.js?v=23';
self.onmessage=({data:{tile,side,front,heel}})=>{
  try{
    const model=buildBoot(side,front,heel);
    self.postMessage({tile,model},[model.mesh.v.buffer,model.mesh.i.buffer,model.photo.crop.buffer]);
  }catch{self.postMessage({tile,error:true});}
};
