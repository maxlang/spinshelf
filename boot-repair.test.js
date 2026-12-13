import test from 'node:test';
import assert from 'node:assert/strict';
import {fits} from './dist/boot-fits.js';
import {heelAt,backstayArc,taper} from './dist/iron-heel.js';
import {projectRound} from './dist/round-charts.js';
import {outsoleMap,soleLevel} from './dist/outsole.js';

function rubber(value){
  const pixels=new Uint8ClampedArray(400*400*4).fill(240);
  for(let y=40;y<=360;y++){
    const half=y<200?60:44;
    for(let x=200-half;x<=200+half;x++)pixels.set([value,value,value,255],4*(y*400+x));
  }
  return pixels;
}
test('the heel edge and the tangent shadow are excluded before downsampling',()=>{
  const pixels=rubber(52);
  // A side shadow wider than a few pixels continues around the end of
  // the boot. Its last rows contain no tread at all.
  for(let y=330;y<=366;y++)for(let x=138;x<=244;x++){
    if(x<156||y>360)pixels.set([171,173,168,255],4*(y*400+x));
  }
  pixels.set([246,245,244,255],4*(310*400+200));
  const map=outsoleMap(pixels,400);
  assert.deepEqual(map.rows.at(-1),[360,156,244]);
  assert.deepEqual(map.rows.find(([y])=>y===352),[352,156,244]);
  assert.equal(map.data[4*((310-map.top)*map.width+200-map.left)],246);
  for(const footprint of [1,2,4,8,16]){
    const {data,width,height}=soleLevel(map,footprint);
    for(let p=4*width*(height-2);p<data.length;p+=4)assert.equal(data[p+1],52);
  }
});
test('neutral gray wedge material does not get classified as background',()=>{
  const map=outsoleMap(rubber(168),400);
  assert.equal(map.height,321);
  assert.equal(map.data.at(-3),168);
});

// Probe in native side and rear-quarter photo pixels. Positive inset
// moves from the outer edge towards the middle of the curved panel.
function stay(frame,Y,inset,sign){
  const y=974+(Y-(frame.floor??974))*872/frame.len;
  const h=heelAt(y),radius=h.width*(1-.063*taper(832,883,y));
  const z=h.center+sign*radius*Math.sin((backstayArc(y)-inset)/radius);
  const v=new Float32Array(12),r=new Float32Array(3);
  v[9]=.8;
  projectRound(frame,v,0,270,y,z,1,r,new Float32Array(3));
  return {rear:r[0],u:r[1]*330/320+550,row:r[2]*660/640+360,side:v[9],x:v[10]+168};
}
for(const [id,collar,edge,row,cross] of [
  ['copper',510,733,516,703],['briar',508,726,517,691],['black',531,751,530,715]
]){
  test(id+' holds the paired stay stitches up to the collar on both flanks',()=>{
    const {frame}=fits[id];
    for(const sign of [-1,1]){
      const top=stay(frame,collar,0,sign);
      assert.ok(Math.abs(top.u-edge)<2&&Math.abs(top.row-row)<2);
      for(let Y=collar-12;Y<=852;Y+=8){
        const outside=stay(frame,Y,0,sign),thread=stay(frame,Y,15,sign);
        assert.ok(outside.rear>.9&&thread.rear>.9,'gap at '+Y);
        assert.ok(thread.u-outside.u>12&&thread.u-outside.u<17,'pinch at '+Y);
      }
    }
    // An oblique photo projects the center of this seam to almost one
    // column. The side view must span a real length of thread here.
    const l=stay(frame,cross,39,-1),r=stay(frame,cross,39,1);
    assert.ok(l.side>.65&&r.side>.65);
    assert.ok(r.x-l.x>20);
  });
}

test('a new last retains the photographed crossing until it has its own stitch trace',()=>{
  const frame={...fits.copper.frame,sku:'unmeasured'};
  const center=stay(frame,698,50,1);
  assert.ok(center.rear>.9);
  assert.ok(center.side<.01);
});
