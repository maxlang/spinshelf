import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkStitches,quarterStitches,stitchPositions} from './tools/quarter-check.mjs';
import {upperViews} from './dist/upper-views.js';
import {audit} from './dist/patch-data.js';
import {decodeIron,finishIron} from './dist/iron.js';
import {photoTour} from './dist/photo-tour.js';

const n=180,points=Array.from({length:8},(_,i)=>[36+15*i,86]);
function leather(){
  const out=new Uint8ClampedArray(4*n*n);
  for(let p=0;p<out.length;p+=4)out.set([53,48,41,255],p);
  return out;
}
function sew(change=()=>0,highlight=false){
  const out=leather();
  for(const [i,[x,y]] of points.entries()){
    const d=change(i);
    if(d===null)continue;
    for(let u=-4;u<=4;u++){
      for(const v of [-1,0,1])out.set([231,222,194,255],4*((y+d+v)*n+x+u));
      if(highlight)for(const v of [6,7,8])out.set([148,141,135,255],4*((y+d+v)*n+x+u));
    }
  }
  return out;
}
test('position and brightness are separate alarms, including a single warped dash',()=>{
  const read=img=>checkStitches(sew(),img,n,points);
  assert.equal(read(sew(()=>2)).flagged,false);
  const warped=read(sew(i=>i===3?11:0));
  assert.equal(warped.aligned,7);
  assert.equal(warped.flares,0);
  assert.equal(warped.max,11);
  assert.equal(warped.flagged,true);
  const glare=read(sew(()=>0,true));
  assert.equal(glare.aligned,8);
  assert.equal(glare.flares,8);
  assert.equal(glare.flagged,true);
});
test('a missing stitch, invisible reference or missing sample cannot pass',()=>{
  assert.equal(checkStitches(sew(),sew(i=>i===2?null:0),n,points).aligned,7);
  assert.equal(checkStitches(leather(),sew(),n,points).visible,0);
  assert.equal(checkStitches(leather(),leather(),n,points).flagged,true);
  assert.equal(checkStitches(sew(),sew(),n,[]).flagged,true);
});
function load(id){
  const bytes=readFileSync(new URL('./dist/assets/'+id+'.bin',import.meta.url));
  return decodeIron(Uint8Array.from(bytes).buffer,false,id.split('-')[0]);
}
test('the far quarter is specific to the new Black Prairie upper and its own camera',()=>{
  for(const id of ['black-v22','black-v23','iron','briar','copper'])assert.equal(load(id).hasQuarter,false);
  const model=load('black');
  assert.equal(model.hasQuarter,true);
  const shot=photoTour(model.spec).find(t=>t.key==='back-quarter');
  assert.equal(shot.crop.source,model.spec.rear);
  assert.deepEqual(upperViews.back.slice(1,3),[shot.yaw,shot.pitch]);
  const locations=stitchPositions(model);
  const along=locations.slice(1).map((p,j)=>Math.hypot(...p.map((val,d)=>val-locations[j][d])));
  assert.ok(along.every(s=>s>6&&s<26),'3D thread spacing '+along);
});
test('published measurements include the regression and both rendering passes',()=>{
  const black=audit.boots.find(b=>b.id==='black');
  const {current,before,motion,angles,tracked,failedTurn}=black.summary.quarter;
  assert.ok(angles>=6&&!failedTurn);
  assert.equal(tracked,quarterStitches.length*angles);
  assert.ok(before.flagged&&before.flares>0&&before.aligned<before.total);
  for(const q of [current,motion]){
    assert.equal(q.aligned,quarterStitches.length);
    assert.ok(!q.flagged&&q.flares===0&&q.max<=q.tolerance);
  }
  const panel=black.views.find(v=>v.key==='back-quarter').seams.find(([id])=>id==='panel');
  assert.equal(panel[1].length,current.total);
});

test('rear-quarter inspection prioritizes the correct source and cancels before the side photo',async t=>{
  const m=load('black'),ctrl=new AbortController(),seen=[];
  t.mock.method(globalThis,'fetch',async url=>{seen.push(url);return {ok:false};});
  await finishIron(m,()=>ctrl.abort(),ctrl.signal,true);
  assert.deepEqual(seen,[m.spec.gallery[3]]);
  assert.equal(m.spec.inspectionPhoto(upperViews.back[0],true,-.53,.036,2)[0],3);
  assert.ok(m.spec.details.some(([name])=>name===upperViews.back[0]));
});
