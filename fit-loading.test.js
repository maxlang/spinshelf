import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadMaterials} from './dist/fit-loading.js';

test('a fully loaded boot makes no extra requests',async()=>{
  const calls=[],model={textures:[1,1,1]};
  assert.ok(await loadMaterials(model,new AbortController().signal,async slots=>calls.push(slots),assert.fail));
  assert.deepEqual(calls,[null]);
});
test('a missing profile recovers its dependent front and grain without reloading the heel',async()=>{
  const model={textures:[null,1,1]},calls=[];
  const success=await loadMaterials(model,new AbortController().signal,async slots=>{
    calls.push(slots);
    if(slots)model.textures[0]=true;
  },()=>calls.push('retry'));
  assert.ok(success);assert.deepEqual(calls,[null,'retry',[0,3,4]]);
});
test('a disconnected heel gets just one retry and a visible incomplete state',async()=>{
  const model={textures:[1,1,null]},calls=[];
  assert.equal(await loadMaterials(model,new AbortController().signal,async slots=>calls.push(slots),()=>{}),false);
  assert.deepEqual(calls,[null,[2]]);
});
test('switching leathers cancels a stale retry',async()=>{
  const ctrl=new AbortController();
  assert.equal(await loadMaterials({textures:[]},ctrl.signal,async()=>ctrl.abort(),assert.fail),false);
});
