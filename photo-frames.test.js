import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {photoFrames,photoTour,targetAtAngle,detailProjection,glide,projectionToView} from './dist/photo-tour.js';
import {frameBounds,projectedBounds} from './dist/inspection.js';
import {decodeIron} from './dist/iron.js';
import {fits} from './dist/boot-fits.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} differs from ${b}`);
const whole={key:'side',label:'Side',yaw:0,pitch:0,crop:{}};
const box={scale:200,w:200,h:300,x:0,y:0};
const detail=(key,X=642,Y=703,z=2.5)=>({key,label:key,yaw:0,pitch:0,
  crop:{detail:true},focus:[key,0,0,X,Y,0,z]});

test('the whole-product frame follows pan and clips to the visible product extent',()=>{
  const first=photoFrames([whole],0,0,{zoom:1,x:0,y:0},box,600,600)[0];
  const moved=photoFrames([whole],0,0,{zoom:1,x:35,y:-25},box,600,600)[0];
  close(moved.left-first.left,35);close(moved.top-first.top,-25);
  close(moved.width,first.width);close(moved.height,first.height);
  const clipped=photoFrames([whole],0,0,{zoom:3,x:250,y:0},box,600,600)[0];
  close(clipped.left,240);close(clipped.left+clipped.width,588);
  assert.equal(photoFrames([whole],Math.PI,0,{zoom:1,x:0,y:0},box,600,600).length,0);
});

test('detail frames stay centered on the physical landmark while panning',()=>{
  // With yaw and pitch zero, X=752 and Y=813 project 40 px left and
  // 40 px down from the boot origin at scale 200.
  const shot=detail('Eyelets',752,813);
  const [first]=photoFrames([shot],0,0,{zoom:1,x:0,y:0},box,500,600);
  close(first.left+first.width/2,210);close(first.top+first.height/2,340);
  const [moved]=photoFrames([shot],0,0,{zoom:1,x:30,y:-20},box,500,600);
  close(moved.left+moved.width/2,240);close(moved.top+moved.height/2,320);
  // A real landmark near the viewport edge must not be represented by a
  // different center merely to squeeze a tappable rectangle onscreen.
  assert.equal(photoFrames([detail('Edge',999.5)],0,0,{zoom:1,x:0,y:0},box,320,500).length,0);
});

test('unequal detail rectangles reserve touch space regardless of selection order',()=>{
  const larger=detail('Laces',765.75,703,2.4),smaller=detail('Eyelet',587,703,5);
  const largeBox={scale:400,w:500,h:450,x:0,y:0};
  for(const preferred of [larger,smaller]){
    const frames=photoFrames([larger,smaller],0,0,{zoom:1,x:0,y:0},largeBox,700,600,preferred);
    assert.equal(frames.length,1);
    assert.equal(frames[0].target.key,preferred.key);
  }
});

test('photo frame outlines and touch labels stay inside narrow viewports',()=>{
  for(const spec of Object.values(fits)){
    const tour=photoTour(spec);
    const vertices=decodeIron(Uint8Array.from(readFileSync(new URL('./dist/assets/'+spec.id+'.bin',import.meta.url))).buffer,false,spec.id).mesh.v;
    for(const [w,h] of [[240,360],[320,500],[390,610],[600,600]]){
      let shown=0;
      for(const target of tour){
        const yaw=target.yaw??.6,pitch=target.pitch;
        const frame=frameBounds(projectedBounds(vertices,yaw,pitch),w,h);
        const frames=photoFrames(tour,yaw,pitch,{zoom:1,x:0,y:0},frame,w,h,target);
        assert.ok(frames.length<=3);
        for(const f of frames){
          shown++;
          assert.ok(tour.some(t=>t.key===f.target.key));
          assert.ok([f.left,f.top,f.width,f.height].every(Number.isFinite));
          assert.ok(f.left>=12-1e-8&&f.top>=12-1e-8&&f.width>=76&&f.height>=76);
          assert.ok(f.left+f.width<=w-12+1e-8&&f.top+f.height<=h-12+1e-8);
        }
      }
      assert.ok(shown>=tour.filter(t=>!t.crop.detail).length);
    }
  }
});

test('camera glides take the short angular path and cannot overshoot scale or pan',()=>{
  const from={yaw:Math.PI-.1,pitch:-.3,size:140,x:35,y:-50};
  const to={yaw:-Math.PI+.1,pitch:.6,size:900,x:-110,y:70};
  assert.deepEqual(glide(from,to,-1),from);
  assert.deepEqual(glide(from,to),from);
  const mid=glide(from,to,.5);
  close(mid.yaw,Math.PI);close(mid.size,520);close(mid.x,-37.5);close(mid.y,10);
  for(const t of [0,.1,.5,.9,1,1.5]){
    const p=glide(from,to,t);
    assert.ok(p.size>=from.size&&p.size<=to.size&&p.size>0);
    assert.ok(p.x>=to.x&&p.x<=from.x&&p.y>=from.y&&p.y<=to.y);
  }
  const end=glide(from,to,2);
  close(Math.sin(end.yaw),Math.sin(to.yaw));close(Math.cos(end.yaw),Math.cos(to.yaw));
  for(const key of ['pitch','size','x','y'])close(end[key],to[key]);
});

test('leaving every photo close-up preserves the displayed camera without a pan clamp',()=>{
  for(const spec of Object.values(fits)){
    const vertices=decodeIron(Uint8Array.from(readFileSync(new URL('./dist/assets/'+spec.id+'.bin',import.meta.url))).buffer,false,spec.id).mesh.v;
    for(const [w,h] of [[390,610],[600,600]])for(const entry of photoTour(spec).filter(t=>t.crop.detail)){
      const target=targetAtAngle(entry,1.23);target.start={zoom:1,x:0,y:0};
      for(const view of [{zoom:1,x:0,y:0},{zoom:3,x:45,y:-35}]){
        const camera=detailProjection(target,vertices,view,w,h);
        const frame=frameBounds(projectedBounds(vertices,camera.yaw,camera.pitch),w,h);
        const restored=projectionToView(camera,frame);
        assert.ok(restored.zoom>0);
        close(frame.scale*restored.zoom,camera.size);
        close(frame.x*restored.zoom+restored.x,camera.x);
        close(frame.y*restored.zoom+restored.y,camera.y);
      }
    }
  }
});

test('alternate pairs and standalone close-ups remain references instead of inheriting a fitted camera',()=>{
  const expected={iron:[15,7],black:[10,13],copper:[11,11],briar:[13,7]};
  for(const spec of Object.values(fits)){
    const tour=photoTour(spec);
    assert.deepEqual(['aligned','reference'].map(p=>tour.filter(t=>t.presentation===p).length),expected[spec.id]);
    for(const shot of tour){
      assert.ok(['aligned','reference'].includes(shot.presentation));
      if(shot.crop.scene||shot.pair)assert.equal(shot.presentation,'reference');
      if(shot.crop.detail&&shot.presentation==='aligned'){
        assert.equal(shot.parent?.presentation,'aligned');
        assert.equal(shot.parent.crop.source,shot.crop.source);
        assert.ok(!shot.parent.mirror);
      }
    }
    for(const key of ['front','heel','quarter-seam','tongue'])
      assert.equal(tour.find(t=>t.key===key).presentation,'reference',spec.id+' '+key);
  }
  const pair=photoTour(fits.copper).find(t=>t.key==='pair');
  assert.equal(pair.crop.scene,true);
});

test('the same detail label does not carry registration between different finish shoots',()=>{
  const expected={
    toe:{iron:'aligned',black:'reference',copper:'reference',briar:'reference'},
    hardware:{iron:'reference',black:'reference',copper:'reference',briar:'aligned'},
    facing:{iron:'aligned',black:'reference',copper:'aligned',briar:'aligned'}
  };
  for(const [key,finishes] of Object.entries(expected))for(const [id,presentation] of Object.entries(finishes))
    assert.equal(photoTour(fits[id]).find(t=>t.key===key).presentation,presentation,id+' '+key);
});
