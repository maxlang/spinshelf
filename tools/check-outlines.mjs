// Re-score the shipped boot against the two pairs in the original experiment.
// Only the masks are required. No source photos, new camera fits or network.
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {decodeIron,renderIron} from '../dist/iron.js';

const sharp=createRequire(import.meta.url)('sharp');
const asset=name=>readFileSync(new URL('../dist/assets/'+name,import.meta.url));
const atlas=await sharp(asset('iron-outlines.png')).removeAlpha().toColourspace('srgb').raw().toBuffer();
assert.equal(atlas.length,480*960*3);

function mask(model,front){
  const rgba=new Uint8ClampedArray(640*640*4);
  renderIron(model,640,640,front?Math.PI/2:Math.PI,front?0:Math.PI/2,340,rgba);
  let l=640,r=0,t=640,b=0;
  for(let y=0;y<640;y++)for(let x=0;x<640;x++){
    if(rgba[(y*640+x)*4+3]<128)continue;
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
  }
  assert.ok(l<r&&t<b);
  // Match score.py's centered, nearest-neighbor warp. OpenCV uses a
  // 10-bit fixed-point inverse map with a float32 source transform.
  const w=r-l+1,h=b-t+1,scale=340/(front?h:w),inv=1/Math.fround(scale);
  function lut(len){
    const start=Math.round(-inv*Math.fround((480-scale*len)/2)*1024);
    return Array.from({length:480},(_,i)=>(start+Math.round(inv*i*1024)+512)>>10);
  }
  const X=lut(w),Y=lut(h),out=new Uint8Array(480*480);
  for(const [j,y] of Y.entries())for(const [i,x] of X.entries()){
    if(x<0||x>=w||y<0||y>=h)continue;
    out[j*480+i]=Number(rgba[((y+t)*640+(x+l))*4+3]>=128);
  }
  return out;
}

function score(baseline){
  const model=decodeIron(Uint8Array.from(asset(baseline?'iron-v10.bin':'iron.bin')).buffer,baseline);
  const values=[];
  for(let view=0;view<2;view++){
    const coverage=mask(model,view===0);
    for(const bit of [4,5]){
      let union=0,both=0;
      for(let i=0;i<coverage.length;i++){
        const bits=atlas[3*(view*coverage.length+i)],ref=(bits>>bit)&1;
        if(baseline)assert.equal(coverage[i],bits&1,'Baseline differs from original projection');
        union+=coverage[i]|ref;
        both+=coverage[i]&ref;
      }
      values.push(100*both/union);
    }
  }
  return values;
}
for(const old of [true,false]){
  const [a,b,c,d]=score(old);
  console.log(old?'v10':'current','front',((a+b)/2).toFixed(2),'top',((c+d)/2).toFixed(2),'overall',((a+b+c+d)/4).toFixed(2));
}
