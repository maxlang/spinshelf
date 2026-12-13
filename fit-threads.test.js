import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeIron} from './dist/iron.js';
import {refit} from './dist/refit.js';
import {applyParts} from './dist/fit-parts.js';
import {partFits} from './dist/fit-coefficients.js';
import {sewFit,freeLaces} from './dist/fit-laces.js';
import {routes} from './dist/fit-paths.js';
import {contacts,stats,solve} from './tools/comparison/fit-clearance.mjs';
import {threadPitch} from './tools/comparison/fit-pitch.mjs';

function source(id){
  const data=suffix=>Uint8Array.from(readFileSync(new URL('./dist/assets/'+id+suffix+'.bin',import.meta.url)));
  const model=decodeIron(data('').buffer,false,id);
  model.light=data('-light');
  return refit(model);
}
for(const id of ['black','briar']){
  const base=source(id);
  const stage=step=>applyParts({...base,mesh:{...base.mesh,v:base.mesh.v.slice()}},base.mesh.v,partFits[id][step]);
  test(id+' lace pass clears the deformed leather and routed crossings',()=>{
    const m=stage(6),list=contacts(m.mesh),bad=stats(list);
    assert.equal(bad.failures,14);
    assert.ok(bad.minimum< -9&&bad.cross< -1);
    assert.ok(stats(list,solve(list,false)).cross<bad.cross,'shell-only lift should expose crossing regression');
    assert.deepEqual(solve(list),routes[id][6]);
    sewFit(m,base.light,routes[id][6]);
    const actual=stats(contacts(m.mesh));
    assert.ok(actual.checked>150000);
    assert.equal(actual.failures,0);
    assert.deepEqual(actual.badPairs,[]);
    assert.ok(actual.minimum>.69&&actual.cross>.61);
  });
  test(id+' replay keeps all hooks, rims and UVs fixed and can restore the part fit',()=>{
    assert.equal(routes[id].length,partFits[id].length);
    const initial=base.light.slice();
    for(const [step,heights] of routes[id].entries()){
      const m=stage(step),v=m.mesh.v,old=v.slice(),start=freeLaces(v);
      sewFit(m,base.light,heights);
      assert.deepEqual(v.subarray(0,start),old.subarray(0,start));
      assert.deepEqual(v.subarray(start+14*21*13*12),old.subarray(start+14*21*13*12));
      assert.deepEqual(initial,base.light);
      assert.notDeepEqual(m.light,base.light);
      for(let j=0;j<14;j++){
        assert.equal(heights[j][0],0);assert.equal(heights[j][20],0);
        for(let k=0;k<21;k++)for(let a=0;a<13;a++){
          const p=start+((21*j+k)*13+a)*12;
          if(k===0||k===20)assert.deepEqual(v.subarray(p,p+12),old.subarray(p,p+12));
          else{
            assert.ok(Math.abs(Math.hypot(v[p+3],v[p+4],v[p+5])-1)<1e-5);
            assert.equal(v[p+2],old[p+2]);
            assert.equal(v[p+10],old[p+10]);assert.equal(v[p+11],old[p+11]);
          }
        }
      }
      applyParts(m,base.mesh.v,partFits[id][step]);
      sewFit(m,base.light,null);
      assert.equal(m.sewn,false);
      assert.deepEqual(m.mesh.v,old);assert.equal(m.light,base.light);
    }
  });
  test(id+' rear thread remains visible at straight and oblique views without any gallery photos',()=>{
    const m=stage(6);
    sewFit(m,base.light,routes[id][6]);
    for(const yaw of [-Math.PI/2,-1.08]){
      const p=threadPitch(m,yaw);
      assert.ok(p.stitches>=9&&p.pitchCV<.25,JSON.stringify(p));
    }
  });
}

// Isolate the procedural contribution on a uniform leather swatch. The
// finished photos can contain glints that fool an RGB threshold alone.
import {backstay} from './dist/fit-thread.js';
test('paired dark backstay tracks stay separate on both sides of both uppers',()=>{
  for(const black of [true,false])for(const sign of [1,-1]){
    let previous;
    for(let y=530;y<830;y++){
      const rows=[];
      let run;
      for(let i=0;i<180;i++){
        const swatch=[130,130,130];
        backstay(swatch,0,260,y,sign*i/2-20,black);
        if(swatch[1]<108){
          if(!run){run=[];rows.push(run);}
          run.push(i/2);
        }else run=null;
      }
      assert.equal(rows.length,2);
      const c=rows.map(a=>(a[0]+a.at(-1))/2);
      assert.ok(c[1]-c[0]>=4.5&&c[1]-c[0]<=7);
      if(previous)for(let i=0;i<2;i++)assert.ok(Math.abs(c[i]-previous[i])<=1.5);
      previous=c;
    }
  }
});
