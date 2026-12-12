// node tools/time-iron.mjs <directory containing 1.webp through 8.webp> [runs] [parallel decodes]
// Includes local file reads, sharp decoding, measurements and mesh building.
// The rear registration is fixed. Network and one-off fitting work are excluded.
import {performance} from 'node:perf_hooks';
import {measureGallery} from './fit-iron.mjs';
import {buildIron} from '../dist/iron-build.js';
import {decodeIron,renderIron} from '../dist/iron.js';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const n=Number(process.argv[3]||12);
if(!process.argv[2]||!Number.isInteger(n)||n<2)throw Error('Provide a photo directory and at least two runs.');
const lanes=Number(process.argv[4]||1);
if(!Number.isInteger(lanes)||lanes<1||lanes>8)throw Error('Choose 1–8 parallel decodes.');
const expected=readFileSync(new URL('../dist/assets/iron.bin',import.meta.url));
const samples=[];
for(let i=0;i<=n;i++){
  const t=performance.now(),fit=await measureGallery(process.argv[2],lanes),m=performance.now();
  const buffer=buildIron(fit),b=performance.now();
  const model=decodeIron(buffer),d=performance.now();
  renderIron(model,608,432,.68,.16,322,new Uint8ClampedArray(608*432*4));
  const f=performance.now();
  assert.ok(expected.equals(new Uint8Array(buffer)),'Benchmark output differs from the published mesh');
  samples.push({measure:m-t,mesh:b-m,total:b-t,decode:d-b,draw:f-d});
}
const cold=samples.shift();
const ms=t=>Math.round(10*t)/10;
const report={};
for(const stage of Object.keys(cold)){
  const values=samples.map(s=>s[stage]).sort((a,b)=>a-b);
  report[stage]={first:ms(cold[stage]),median:ms((values[n>>1]+values[(n-1)>>1])/2),p90:ms(values[Math.ceil(n*.9)-1])};
}
console.log('Times in ms. Parallel decodes:',lanes,'Warm runs:',n);console.table(report);
console.log('Process peak RSS in MiB',ms(process.resourceUsage().maxRSS/1024));
