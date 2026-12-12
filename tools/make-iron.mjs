// Rebuild the exact same mesh produced by the browser worker.
import fs from 'node:fs';
import {buildIron} from '../dist/iron-build.js';

const fit=JSON.parse(fs.readFileSync(new URL('./iron-fit.json',import.meta.url)));
const result=buildIron(fit);
fs.writeFileSync(new URL('../dist/assets/iron.bin',import.meta.url),new Uint8Array(result));
const d=new DataView(result);
console.log({vertices:d.getUint32(0,true),triangles:d.getUint32(4,true)/3,bytes:d.byteLength});
