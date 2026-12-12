// Match the focal scale of the single-image model projections.
import {decodeIron,renderIron} from '../../dist/iron.js';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const bytes=readFileSync(new URL('../../dist/assets/iron-v10.bin',import.meta.url));
const model=decodeIron(Uint8Array.from(bytes).buffer,true);
for(const [index,yaw,tilt] of [[3,Math.PI/2,0],[4,Math.PI,Math.PI/2]]){
  const image=new Uint8ClampedArray(640*640*4);
  renderIron(model,640,640,yaw,tilt,340,image);
  writeFileSync(join(process.argv[2],'fit'+index+'.bin'),image);
}
