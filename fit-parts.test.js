import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeIron,renderIron} from './dist/iron.js';
import {refit} from './dist/refit.js';
import {views} from './dist/fit-data.js';
import {alignment,framing,measure} from './dist/fit-camera.js';
import {applyParts,handles} from './dist/fit-parts.js';
import {partFits} from './dist/fit-coefficients.js';
import {fittingContacts} from './tools/check-eyelets.mjs';
import {auditUpper,findings,shell} from './tools/check-upper.mjs';

function model(id){
  const read=name=>Uint8Array.from(readFileSync(new URL('./dist/assets/'+id+name+'.bin',import.meta.url)));
  const m=decodeIron(read('').buffer,false,id);
  m.light=read('-light');
  return m;
}
// Check the actual triangulated vamp underneath the last cord and the
// Briar tongue return, independently from the deformation and optimizer.
function support(m,oldCount){
  const {v}=m.mesh;
  const tris=shell(m.mesh).filter(t=>t.some(([x,y,z])=>x>665&&x<885&&y<852&&Math.abs(z)<92));
  function gap(i){
    const x=642-v[i*12]*550,y=703+v[i*12+1]*550,z=v[i*12+2]*550;
    let lo=Infinity,hi=-Infinity;
    for(const [[a,c,b],[d,f,e],[g,j,h]] of tris){
      const det=(d-a)*(h-b)-(e-b)*(g-a);
      if(!det)continue;
      const s=((x-a)*(h-b)-(z-b)*(g-a))/det,t=((d-a)*(z-b)-(e-b)*(x-a))/det;
      if(s>=-1e-5&&t>=-1e-5&&s+t<=1.00001){
        const row=c+s*(f-c)+t*(j-c);
        if(row<850){lo=Math.min(lo,row);hi=Math.max(hi,row);}
      }
    }
    assert.ok(Number.isFinite(lo)&&hi-lo<.02,'Missing or doubled vamp');
    return lo-y;
  }
  for(let i=oldCount-273+9*13;i<oldCount-273+12*13;i++){
    assert.equal(v[12*i+9],2);
    assert.ok(gap(i)>0,'Cord fell inside shell');
  }
  if(m.spec.id==='briar'){
    for(let j=0;j<=52;j++){
      const start=oldCount+j*11;
      assert.ok(gap(start)<0&&gap(start+10)<0,'Cut edge detached at '+j);
      if(Math.abs(j-26)<=16){
        const h=gap(start+4);
        assert.ok(h>3&&h<5,'Check tongue thickness '+h);
      }
    }
  }
}
for(const id of ['black','briar']){
  const data=partFits[id];
  test(id+' part fit preserves the baseline and reduces measured error',()=>{
    const old=model(id),base=refit(model(id)),v=base.mesh.v.slice(),m=refit(model(id));
    const regs=views.map(view=>alignment(old,view));
    assert.equal(data.length,7);
    assert.throws(()=>applyParts(base,base.mesh.v,data[0]));
    for(const [j,state] of data.entries()){
      assert.equal(state.weights.length,handles.length*3);
      assert.ok(!j||state.loss<data[j-1].loss);
      applyParts(m,v,state);
      if(!j)assert.deepEqual(m.mesh.v,base.mesh.v);
      assert.ok(m.mesh.v.every(Number.isFinite));
      for(const [i,reg] of regs.entries()){
        const score=measure(m,reg,framing(m,state.cameras[i]));
        assert.equal(score.forward,7);
        assert.ok(Math.abs(score.error-state.errors[i][1])<.01);
        if(j===data.length-1){
          assert.ok(score.error<2.6&&score.error<data[0].errors[i][1]);
          assert.ok(state.iou[i]>data[0].iou[i]&&state.iou[i]>95);
        }
      }
    }
    assert.deepEqual(v,base.mesh.v);
    assert.ok(m.partTone.every(x=>Number.isFinite(x)&&x>=-16&&x<=20));
    const final=m.mesh.v.slice();
    applyParts(m,v,data[0]);
    assert.deepEqual(m.mesh.v,base.mesh.v);
    assert.equal(m.partTone,null);
    applyParts(m,v,data.at(-1));
    assert.deepEqual(m.mesh.v,final);
    const draw=()=>{
      const out=new Uint8ClampedArray(256*256*4);
      renderIron(m,256,256,2.4,.04,182,out,'motion');
      return out;
    };
    const color=draw();
    applyParts(m,v,{...data.at(-1),tones:null});
    assert.deepEqual(m.mesh.v,final);
    const shape=draw();
    assert.notDeepEqual(shape,color);
    for(let p=3;p<shape.length;p+=4)assert.equal(shape[p],color[p]);
  });
  test(id+' all steps keep rings seated, preserve backstay, and support lower lace',()=>{
    const oldCount=model(id).mesh.v.length/12,m=refit(model(id)),rest=m.mesh.v.slice();
    for(const state of data){
      applyParts(m,rest,state);
      let stay=0;
      for(let p=0;p<rest.length;p+=12){
        const x=642-550*rest[p],y=703+550*rest[p+1];
        if(x<306&&y>630&&y<795){
          stay++;
          for(let k=0;k<3;k++){
            assert.equal(m.mesh.v[p+k],rest[p+k]);
            if(m.partTone)assert.equal(Math.abs(m.partTone[p/4+k]),0);
          }
        }
      }
      assert.ok(stay>25);
      const hits=fittingContacts(m);
      assert.equal(hits.length,14);
      for(const r of hits){
        assert.equal(r.open,0);
        assert.ok(r.high<0&&r.minCrown>1&&r.maxInset<0);
      }
      for(const side of auditUpper(m.mesh))assert.deepEqual(findings(side),[]);
      support(m,oldCount);
    }
  });
}
