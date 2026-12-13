import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readMesh,throat,auditUpper,findings,summarize,stretch} from './tools/check-upper.mjs';
import {upper} from './dist/upper-data.js';
import {grainAt,seamLevel} from './dist/upper-grain.js';
import {FACING} from './dist/iron-trim.js';

for(const id of ['black','briar','copper']){
  test(id+' compares two distinct fits on both sides with a calibrated fold',()=>{
    const mesh=readMesh(id),old=readMesh(id,true);
    assert.notDeepEqual(mesh.v,old.v);
    for(const [v,suffix] of [[mesh.v,''],[old.v,'-v22']]){
      const bytes=readFileSync(new URL('./dist/assets/'+id+suffix+'-light.bin',import.meta.url));
      assert.equal(bytes.length,v.length/12);
    }
    const v22=auditUpper(old,true),now=auditUpper(mesh);
    const before=throat(old),after=throat(mesh);
    assert.deepEqual({...summarize(v22),...before},upper[id].previous);
    assert.deepEqual({...summarize(now),...after},upper[id].current);
    assert.ok(before.reversed>0&&before.clearance<0);
    assert.equal(after.probes,840);
    assert.equal(after.reversed,0);
    assert.ok(after.clearance>0&&after.clearance<3);
    assert.ok(v22.some(side=>findings(side).includes('bend')));
    assert.ok(v22.some(side=>findings(side).includes('stretch')));
    assert.equal(v22.some(side=>findings(side).includes('lift')),id!=='black');
    assert.deepEqual(now.map(s=>s.side),[-1,1]);
    for(const [i,side] of now.entries()){
      assert.deepEqual(findings(side),[]);
      assert.ok(side.bend<v22[i].bend);
      assert.equal(side.stations,17);
      assert.ok(side.samples>=1700);
    }
  });
}
test('an isolated lifted or buried stitch fails even when the rest stays seated',()=>{
  const mesh=readMesh('briar'),{v}=mesh;
  let index=-1;
  for(let i=0;i<v.length;i+=12){
    if(v[i+9]===FACING&&v[i+10]===700&&v[i+11]>.5&&v[i+11]<.62&&v[i+2]<0){index=i;break;}
  }
  assert.ok(index>=0);
  const z=v[index+2];
  for(const [offset,flag] of [[-22,'lift'],[25,'intersection']]){
    v[index+2]=z+offset/550;
    const [a,b]=auditUpper(mesh);
    assert.ok(findings(a).includes(flag));
    assert.deepEqual(findings(b),[]);
  }
  v[index+10]=650;
  assert.throws(()=>auditUpper(mesh),/Unregistered facing/);
});
test('plane selection keeps grain finite across the old projection collapse',()=>{
  const tile=Int8Array.from({length:65536},(_,i)=>(i*37+(i>>8)*53)%251-125);
  const sample=(...n)=>grainAt(tile,4,6,-2,...n);
  assert.equal(sample(1,0,0),tile[21*256+249]);
  assert.equal(sample(0,-1,0),tile[249*256+14]);
  assert.equal(sample(0,0,1),tile[21*256+14]);
  const n=[1,0,2.7/3.4];
  assert.ok(stretch(n,true)>100);
  assert.ok(stretch(n)<1.5);
  assert.equal(sample(...n),sample(...n.map(x=>-x)));
  assert.equal(seamLevel.iron,undefined);
});
