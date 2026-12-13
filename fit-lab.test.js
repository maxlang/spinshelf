import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeIron} from './dist/iron.js';
import {refit} from './dist/refit.js';
import {views} from './dist/fit-data.js';
import {alignment,framing,measure} from './dist/fit-camera.js';
import {surface,turnSurface,drawSurface,yawLimit,pitchLimit} from './dist/fit-surface.js';
import {fittingContacts} from './tools/check-eyelets.mjs';
import {shell,auditUpper,findings} from './tools/check-upper.mjs';

function model(id){
  const read=name=>Uint8Array.from(readFileSync(new URL('./dist/assets/'+id+name+'.bin',import.meta.url)));
  const m=decodeIron(read('').buffer,false,id);
  m.light=read('-light');return m;
}

for(const id of ['black','briar']){
  const old=model(id),m=refit(model(id));
  test(id+' camera and shape trials are independent of the store',()=>{
    const pristine=model(id);
    assert.deepEqual(old.mesh.v,pristine.mesh.v);
    assert.deepEqual(old.finish.nickel,pristine.finish.nickel);
    assert.notDeepEqual(m.finish.nickel,pristine.finish.nickel);
    const first=m.mesh.v.slice();
    refit(m);
    assert.deepEqual(m.mesh.v,first);
    const n=first.length/12;
    assert.ok(first.every(Number.isFinite)&&m.mesh.i.every(i=>i<n));
    assert.equal(m.light.length,n);
    assert.equal(m.finish.uv.length,4*n);
    assert.equal(m.rear.length,3*n);
    assert.equal(m.frontUV.length,3*n);
    for(const view of views){
      const reg=alignment(old,view);
      const before=measure(old,reg,framing(old,reg.base));
      const lens=measure(old,reg,framing(old,reg.calibrated));
      const fitted=measure(m,reg,framing(m,reg.camera));
      assert.ok(fitted.error<6&&fitted.error<before.error&&fitted.error<lens.error);
      if(view==='back-quarter'){
        assert.equal(before.forward,1);
        assert.equal(lens.forward,1);
        assert.equal(fitted.forward,7);
      }
    }
  });
  test(id+' hardware stays seated and panel bend and fold clearance pass on both sides',()=>{
    const reports=fittingContacts(m);
    assert.equal(reports.length,14);
    for(const r of reports){
      assert.equal(r.open,0);
      assert.ok(r.high<0&&r.minCrown>1&&r.maxInset<0);
    }
    for(const side of auditUpper(m.mesh))assert.deepEqual(findings(side),[]);
  });
  test(id+' has no missing or reversed leather below the last lace',()=>{
    const {v}=m.mesh;
    const tris=shell(m.mesh).filter(t=>t.some(([x,y,z])=>x>690&&x<870&&y<830&&Math.abs(z)<76));
    function height(x,z){
      let low=Infinity,high=-Infinity;
      for(const [[a,c,b],[d,f,e],[g,j,h]] of tris){
        const det=(d-a)*(h-b)-(e-b)*(g-a);
        if(!det)continue;
        const s=((x-a)*(h-b)-(z-b)*(g-a))/det,t=((d-a)*(z-b)-(e-b)*(x-a))/det;
        if(s>=-1e-5&&t>=-1e-5&&s+t<=1.00001){
          const y=c+s*(f-c)+t*(j-c);
          if(y<830){low=Math.min(y,low);high=Math.max(y,high);}
        }
      }
      assert.ok(Number.isFinite(low)&&high-low<.02);
      return low;
    }
    for(let x=740.5;x<=824;x+=2)for(let z=-29.5;z<30;z+=3)height(x,z);
    const end=old.mesh.v.length/12;
    const point=i=>[642-v[12*i]*550,703+v[12*i+1]*550,v[12*i+2]*550];
    // Follow fixed stations on the cord even though the refit widens it.
    for(let i=end-273+9*13;i<end-273+12*13;i++){
      const [x,y,z]=point(i);
      assert.equal(v[12*i+9],2);assert.ok(height(x,z)>y);
    }
    if(id==='briar'){
      assert.equal(v.length/12-end,53*11);
      for(let j=0;j<=52;j++)for(const k of [0,4,10]){
        const [x,y,z]=point(end+j*11+k),thickness=height(x,z)-y;
        if(k!==4||j===0||j===52)assert.ok(thickness<0);
        if(k===4&&Math.abs(j-26)<=16)assert.ok(thickness>3.6&&thickness<4.5);
      }
    }
  });
}
test('one source view unprojects exactly, has depth-dependent motion and stops at the travel limit',()=>{
  const base=model('black'),m=refit(model('black'));
  const reg=alignment(base,'back-quarter'),width=256,height=192;
  const data=new Uint8ClampedArray(width*height*4).fill(255);
  for(let i=0;i<data.length;i+=4)data[i]=(i/4)%width;
  const mesh=surface(m,reg,{width,height,data});
  const center=turnSurface(mesh,0,0).slice();
  let low=1,high=-1;
  for(let i=0;i<center.length;i+=3){
    const x=reg.x+(mesh.uv[i/3*2]+.5)*reg.width/width;
    const y=reg.y+(mesh.uv[i/3*2+1]+.5)*reg.height/height;
    assert.ok(Math.hypot(x-center[i],y-center[i+1])<.001);
    low=Math.min(low,center[i+2]);high=Math.max(high,center[i+2]);
  }
  assert.ok(high-low>.28);
  const edge=turnSurface(mesh,yawLimit,pitchLimit).slice();
  assert.deepEqual(turnSurface(mesh,1,1),edge);
  const shifts=edge.filter((_,i)=>i%3===0).map((x,i)=>x-center[3*i]);
  assert.ok(Math.max(...shifts)-Math.min(...shifts)>22);
  const out=new Uint8ClampedArray(256*256*4);
  drawSurface(mesh,256,256,0,0,.25,0,0,out);
  for(let y=45;y<210;y++)for(let x=12;x<241;x++){
    const p=4*(y*256+x);
    assert.ok(Math.abs(out[p]-(4*x+2-reg.x)*width/reg.width)<1.6);
    assert.equal(out[p+3],255);
  }
});
