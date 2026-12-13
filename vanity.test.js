import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {buildVanity} from './dist/vanity-geometry.js';
import {canSpin,naturalPose,renderVanity} from './dist/vanity.js';
import {products} from './dist/board-model.js';

const all=products.filter(canSpin);
const shapes=new Map(all.map(p=>[p.vessel?.shape||p.id,p]));
// Pure surface checks don't need platform-specific fonts, browser APIs or
// image libraries. Labels are supplied only when a canvas factory is passed.
function frame(m,pose){
  let rgba;
  const w=129,h=151;
  const ctx={canvas:{width:w,height:h},
    createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(4*width*height)}),
    putImageData:data=>{rgba=data.data}};
  renderVanity(ctx,m,pose);
  let area=0;
  for(let i=0;i<rgba.length;i+=4){
    if(!rgba[i+3])continue;
    const k=i/4,x=k%w,y=(k/w)|0;
    if(x<1||x>=w-1||y<1||y>=h-1)assert.fail('the part crossed the crop');
    area++;
  }
  assert.ok(area>w*h*.018,'the object disappeared');
  return createHash('sha256').update(rgba).digest('hex');
}
test('all makeup and skincare choices have a 3D shape and a local, transparent board graphic',()=>{
  const makeup=products.filter(p=>p.type==='Makeup'),care=products.filter(p=>p.type==='Skincare');
  assert.ok(makeup.length>=24&&care.length>=45);
  assert.ok(shapes.size>=15);
  for(const p of [...makeup,...care]){
    assert.ok(canSpin(p),p.key);
    assert.ok(existsSync('dist/'+p.src),p.key);
    assert.equal(naturalPose(p).length,2);
  }
  assert.equal(canSpin(null),false);
  assert.equal(canSpin({id:'unknown',vessel:{shape:'no-model'}}),false);
});
test('cosmetic geometry has finite unit normals, outward winding and real depth',()=>{
  for(const [name,p] of shapes){
    const {v,i,materials}=buildVanity(p);
    assert.ok(v.length>1000&&i.length>1000&&v.every(Number.isFinite),name);
    let depth=-Infinity,min=Infinity;
    for(let j=0;j<v.length;j+=9){
      depth=Math.max(depth,v[j+2]);min=Math.min(min,v[j+2]);
      const length=Math.hypot(v[j+3],v[j+4],v[j+5]);
      if(Math.abs(length-1)>1e-5)assert.fail(name+' invalid normal');
    }
    assert.ok(depth-min>.2,name);
    for(let f=0;f<i.length;f+=4){
      const a=i[f]*9,b=i[f+1]*9,c=i[f+2]*9;
      if(!materials[i[f+3]])assert.fail(name+' missing material');
      const bx=v[b]-v[a],by=v[b+1]-v[a+1],bz=v[b+2]-v[a+2];
      const cx=v[c]-v[a],cy=v[c+1]-v[a+1],cz=v[c+2]-v[a+2];
      const dot=(by*cz-bz*cy)*(v[a+3]+v[b+3]+v[c+3])+
        (bz*cx-bx*cz)*(v[a+4]+v[b+4]+v[c+4])+
        (bx*cy-by*cx)*(v[a+5]+v[b+5]+v[c+5]);
      if(!(dot>0))assert.fail(name+' inverted or degenerate face '+f/4);
    }
  }
});
test('a full orbit preserves all objects, including end-on poses, and returns to its start',()=>{
  for(const p of shapes.values()){
    const m=buildVanity(p),pose=naturalPose(p),original=frame(m,pose);
    assert.notEqual(frame(m,[70,63]),original,p.key);
    for(const angle of [[0,90],[180,0],[0,-90],[-77,-30]])frame(m,angle);
    assert.equal(frame(m,pose),original,p.key);
  }
});
test('shade changes modify the actual pigment material on a common mesh',()=>{
  for(const p of shapes.values()){
    if(p.series?.length>1){
      const variants=all.filter(x=>p.series.includes(x.key));
      const images=variants.map(q=>frame(buildVanity(q),naturalPose(q)));
      assert.equal(new Set(images).size,variants.length,p.name);
    }
  }
});
