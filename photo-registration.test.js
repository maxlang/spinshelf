import test from 'node:test';
import assert from 'node:assert/strict';
import {fits} from './dist/boot-fits.js';
import {photoTour,targetAtAngle,projectionToView,referenceProjection,soleWindow} from './dist/photo-tour.js';
import {orientedCrop,referenceWindow} from './dist/iron-snap.js';
import {overlap} from './dist/quality-data.js';

const half=Math.PI/2;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' differs from '+b);
const entry=(id,key)=>photoTour(fits[id]).find(t=>t.key===key);

test('the two top photos have opposite native orientations at every turn',()=>{
  for(const yaw of [-17*half,-half,0,.467,half,33*half]){
    const a=orientedCrop(targetAtAngle(entry('iron','top'),yaw));
    const b=orientedCrop(targetAtAngle(entry('black','top'),yaw));
    close(Math.cos(a.rotation-b.rotation),-1);
    close(Math.cos(a.rotation+yaw+half),1);
    close(Math.cos(b.rotation+yaw-half),1);
  }
});
test('pan limits and zoom follow the rotated rectangle in the reference card',()=>{
  const t=targetAtAngle(entry('black','top'),0);
  const [, ,w,h]=t.crop.box;
  const a=orientedCrop(t);close(a.w,h);close(a.h,w);
  t.start={x:0,y:0,zoom:1};
  const b=referenceWindow(t,t.start,390,580);
  close(b.width/b.height,h/w);close(b.x,195);close(b.y,272);
  const c=referenceWindow(t,{x:30,y:-200,zoom:2},390,580);
  close(c.scale,2*b.scale);close(c.x,225);
  const d=referenceWindow(t,t.start,580,390);
  close(b.width/b.height,d.width/d.height);
});
test('an opening keeps its own camera through zoom, pan and the first drag',()=>{
  const t=targetAtAngle(entry('black','collar'),4*Math.PI);
  close(t.yaw,4*Math.PI+2.38);close(t.pitch,.39);
  t.start={zoom:1,x:0,y:0};
  const cam=referenceProjection(t,null,{zoom:1.75,x:21,y:-12},390,560);
  const f={x:8,y:-6,scale:201},view=projectionToView(cam,f);
  close(view.x+f.x*view.zoom,cam.x);close(view.y+f.y*view.zoom,cam.y);
  close(view.zoom*f.scale,cam.size);close(cam.yaw,t.yaw);close(cam.pitch,t.pitch);
  assert.notEqual(entry('copper','collar').yaw,t.yaw%(2*Math.PI));
});
test('audit scores cover every full outline and no alternate-pair or detail shots',()=>{
  const counts={detail:0,full:0,ref:0};
  for(const [id,spec] of Object.entries(fits)){
    const tour=photoTour(spec);
    assert.equal(new Set(tour.map(t=>t.key)).size,tour.length);
    for(const t of tour){
      const mode=t.presentation==='reference'?'ref':t.crop.detail?'detail':'full';
      counts[mode]++;
      assert.equal(Object.hasOwn(overlap[id],t.key),mode==='full');
      if(mode==='detail'){
        assert.equal(t.parent.crop.source,t.crop.source);
        assert.ok(!t.parent.mirror);
        close(t.yaw,t.parent.yaw??t.parent.crop.polarYaw);
        close(t.pitch,t.parent.pitch);
        close(t.focus[1],t.yaw);close(t.focus[2],t.pitch);
      }
    }
    for(const key of ['tread','mark']){
      const t=entry(id,key);
      close(t.yaw,half);close(t.pitch,-half);
    }
  }
  assert.deepEqual(counts,{detail:30,full:19,ref:38});
});

// A long, asymmetric test last makes an incorrect axis swap or a jump
// in the centering obvious at intermediate rolls as well as at 90 degrees.
import {projectedBounds} from './dist/inspection.js';
const vertices=new Float32Array([-.72,0,.08,...Array(9).fill(0),.83,0,.08,...Array(9).fill(0),
  .25,0,-.31,...Array(9).fill(0),.25,0,.32,...Array(9).fill(0)]);
test('the length of the tied boot stays registered through intermediate rolls',()=>{
  for(const id of ['black','iron'])for(const yaw of [-half,0,.43,half,4.5,14.1]){
    const t=targetAtAngle(entry(id,'top'),yaw);
    t.start={zoom:1,x:0,y:0};
    const v={zoom:1.5,x:32,y:4},win=referenceWindow(t,v,390,600);
    const cam=referenceProjection(t,vertices,v,390,600);
    const px=cam.size/(1+.059*Math.sin(yaw)**2);
    close(px*(vertices[12]-vertices[0]),(id==='black'?558:711)*win.scale);
  }
});
test('the sole image follows the native focal length, pan and rotation at every roll',()=>{
  for(const id of Object.keys(fits))for(const yaw of [-half,.2,0,half,3.4]){
    const t=targetAtAngle(entry(id,'sole'),yaw);
    const native=projectedBounds(vertices,half,-half);
    const f=soleWindow(t,native,{x:23,y:6,size:500*(1+.059*Math.sin(yaw)**2)/1.059});
    const rect=orientedCrop(t);
    close(f.w/rect.w,f.h/rect.h);
    close(f.w/rect.w,500*Math.min(native.w/t.crop.box[2],native.h/t.crop.box[3]));
    close(Math.hypot(f.x-23,f.y-6),Math.hypot(native.cx,native.cy)*500);
  }
});
