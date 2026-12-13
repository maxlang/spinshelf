import test from 'node:test';
import assert from 'node:assert/strict';
import {policy,compare,matte,traceThread} from './tools/patch-metrics.mjs';
import {traces,seamChecks} from './tools/patch-seams.mjs';
import {fits} from './dist/boot-fits.js';
import {photoTour} from './dist/photo-tour.js';

const n=128;
function rectangle(rgba,x,y,w,h,color){
  for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++)rgba.set(color,4*(v*n+u));
  return rgba;
}
const leather=[108,60,42,255],dark=[23,12,8,255];
const subject=()=>rectangle(new Uint8ClampedArray(n*n*4),4,4,120,120,leather);
const points=Array.from({length:11},(_,i)=>[65,i*8+22]);

test('empty background is omitted and a matching foreground has no alerts',()=>{
  const input=rectangle(new Uint8ClampedArray(n*n*4),8,8,40,48,leather);
  const result=compare(input,input,n);
  assert.equal(result.patches.length,1);
  assert.equal(result.patches[0].priority,0);
  assert.equal(result.patches[0].missing,null);
  assert.equal(result.overlap,1);
  assert.throws(()=>compare(input,new Uint8Array(n*n*4),n),/No shared foreground/);
});
test('outline loss and color drift are localized to their own grid cells',()=>{
  const photo=subject(),render=photo.slice();
  rectangle(render,4,4,35,60,[0,0,0,0]);
  rectangle(render,64,64,60,60,[61,58,148,255]);
  const out=compare(photo,render,n);
  assert.deepEqual(out.patches.map(t=>t.flags),[['shape'],[],[],['color']]);
  assert.equal(out.patches[0].deltaE,0);
  assert.equal(out.patches[3].shape,0);
});
test('narrow line matching handles registration noise but detects erased and invented details',()=>{
  const photo=subject(),shift=subject();
  for(const x of [16,29,42]){
    rectangle(photo,x,8,2,48,dark);rectangle(shift,x+2,8,2,48,dark);
  }
  assert.deepEqual(compare(photo,shift,n).patches[0].flags,[]);
  assert.ok(compare(photo,subject(),n).patches[0].flags.includes('lost'));
  assert.ok(compare(subject(),photo,n).patches[0].flags.includes('added'));
});
test('neutral heel contamination needs a connected edge region, never an isolated interior marking',()=>{
  const render=subject(),roi=[0,75,n,n],gray=[171,174,172,255];
  rectangle(render,50,78,20,12,gray);
  rectangle(render,4,81,1,10,gray);
  rectangle(render,4,11,12,12,gray);
  assert.equal(matte(render,n,roi).flagged,false);
  rectangle(render,97,118,23,6,gray);
  const defect=matte(render,n,roi);
  assert.deepEqual(defect,{largest:138,box:[97,118,23,6],flagged:true});
});
test('a missing half of the double seam alerts only after a sustained gap',()=>{
  const photo=subject();
  for(const x of [59,71])rectangle(photo,x,9,2,110,dark);
  const render=photo.slice(),opts={pair:true};
  const score=()=>traceThread(photo,render,n,points,opts);
  assert.equal(score().weak,0);
  rectangle(render,71,41,2,9,leather);
  assert.equal(score().flagged,false);
  rectangle(render,71,40,2,44,leather);
  assert.ok(score().longest>=policy.weakRun);
  assert.equal(score().flagged,true);
  assert.equal(traceThread(subject(),render,n,points,opts).visible,0);
});
test('a washed out horizontal thread is distinct from an unobservable seam',()=>{
  const photo=rectangle(subject(),8,63,110,2,[250,231,203,255]);
  const stations=points.map(([x,y])=>[y,x]);
  const s=traceThread(photo,subject(),n,stations,{horizontal:true});
  assert.equal(s.longest,stations.length);assert.equal(s.flagged,true);
  assert.deepEqual(seamChecks('unreviewed',photo,photo,n,{}),[]);
});
test('each fitted SKU has independent named trace coverage and four unique registered sources',()=>{
  for(const spec of Object.values(fits)){
    assert.deepEqual(Object.keys(traces[spec.sku]),['collar','stay','crossing']);
    const eligible=photoTour(spec).filter(t=>t.presentation==='aligned'&&!t.mirror&&!t.crop.detail);
    assert.equal(new Set(eligible.map(t=>t.crop.source)).size,4);
    assert.ok(eligible.every(t=>['side','quarter','back-quarter','sole'].includes(t.key)));
  }
});
