import assert from 'node:assert/strict';
import test from 'node:test';
import {renderPocket} from './dist/pocket-models.js';

const w=168,h=142;
function frame(id,a,p,t=0,zoom=1){
  const pixels=new Uint8ClampedArray(w*h*4).fill(255);
  renderPocket(id,pixels,w,h,125*zoom,a,p,t,zoom);
  let x0=w,y0=h,x1=-1,y1=-1,count=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(!pixels[(x+y*w)*4+3])continue;
    count++;
    x0=Math.min(x,x0);x1=Math.max(x,x1);
    y0=Math.min(y,y0);y1=Math.max(y,y1);
  }
  return {pixels,count,width:x1-x0+1,height:y1-y0+1,x0,y0,x1,y1};
}

test('pocket models have depth and readable reverse faces without clipping',()=>{
  for(const id of ['watch','wallet','camera']){
    const front=frame(id,0,0);
    assert.ok(front.count>2100);
    assert.notDeepEqual(front.pixels,frame(id,Math.PI,0).pixels);
    for(const [yaw,pitch,amount] of [[0,.17,0],[.8,.4,.3],[Math.PI/2,0,.52],[1.19,1.42,.6],[2.3,-.74,.7],[Math.PI,0,1]]){
      const f=frame(id,yaw,pitch,amount);
      assert.ok(f.count>1100,id+' missing an edge or reverse face');
      assert.ok(f.x0>0&&f.y0>0&&f.x1<w-1&&f.y1<h-1,id+' unexpectedly cropped');
    }
    assert.deepEqual(front.pixels,frame(id,0,0).pixels);
  }
});
test('articulated parts move while keeping the body intact',()=>{
  const a=frame('wallet',0,0),b=frame('wallet',0,0,1);
  assert.ok(a.width/a.height<1.5&&b.width/b.height>2.35);
  const side=frame('camera',Math.PI/2,0),tele=frame('camera',Math.PI/2,0,1);
  assert.ok(tele.width>side.width+9);
  const view=frame('watch',0,0),turn=frame('watch',0,0,1);
  assert.notDeepEqual(view.pixels,turn.pixels);
  assert.notDeepEqual(turn.pixels,frame('watch',0,0,2).pixels);
  assert.deepEqual(view.pixels.slice(0,30*w*4),turn.pixels.slice(0,30*w*4));
  assert.ok(frame('camera',0,0,0,1.9).count>frame('camera',0,0).count*1.35);
});

