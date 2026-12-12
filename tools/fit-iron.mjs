// Read the eight source images sequentially and retain only measurements.
// The additional heel landmarks are calibrated separately in iron-heel.js.
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import {gallery} from '../dist/iron-sources.js';
import {measureIron,newFit} from '../dist/iron-measure.js';
const sharp=createRequire(import.meta.url)('sharp');

export async function measureGallery(input,parallel=1){
  const fit=newFit();
  const work=gallery.entries();
  async function readImage(i,url){
    const bytes=input?fs.readFileSync(input+'/'+(i+1)+'.webp'):
      execFileSync('curl',['-fsSL',url],{maxBuffer:5000000});
    const pixels=await sharp(bytes).resize(1200,1200).removeAlpha().raw().toBuffer();
    measureIron(fit,i,pixels,3);
  }
  await Promise.all(Array.from({length:parallel},async()=>{
    for(const [i,url] of work)await readImage(i,url);
  }));
  return fit;
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
  const fit=await measureGallery(process.argv[2]);
  fs.writeFileSync(new URL('./iron-fit.json',import.meta.url),JSON.stringify(fit)+'\n');
}
