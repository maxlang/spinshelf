import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {catalog,lookup,presets,layout,recover,contain,bounds,place,resizeTurn,W,H} from './dist/carry-model.js';

test('each aisle item has a unique flat lay identity and a local preview',()=>{
  assert.equal(lookup.size,catalog.length);
  assert.equal(catalog.filter(it=>it.group==='Boots').length,14);
  assert.equal(catalog.filter(it=>it.group!=='Boots').length,15);
  for(const item of catalog){
    if(item.src)assert.ok(existsSync('dist/'+item.src));
    else assert.ok(Number.isInteger(item.tile)&&item.tile>=0&&item.tile<12);
  }
  presets.forEach((_,i)=>{
    const state=layout(i);
    assert.deepEqual(recover(JSON.stringify(state)),state);
    state.items.length=0;
    assert.equal(layout(i).items.length,presets[i][2].length);
  });
});
test('the saved board cannot inject unknown items, duplicates, malformed positions or URLs',()=>{
  const one=layout().items[0];
  const items=[{...one,src:'external'},one,{...one,id:'unknown'},{...one,id:'wallet',w:null}];
  assert.deepEqual(recover(JSON.stringify({finish:2,items})),{name:'Custom',finish:2,items:[one]});
  assert.deepEqual(recover('invalid'),layout());
  assert.deepEqual(recover(JSON.stringify({finish:-1,items})),layout());
});
test('every rotated edge stays inside the exported photo after extreme resizes and drags',()=>{
  for(const id of ['watch','denim','black','shades'])for(const aspect of [.17,.9,2.8])for(const r of [-450,0,37,110,400]){
    const it=contain({id,x:2000,y:-400,w:9999,r},aspect),b=bounds(it,aspect);
    assert.ok(it.x-b.w/2>=5&&it.x+b.w/2<=W-5&&it.y-b.h/2>=5&&it.y+b.h/2<=H-5);
  }
});
test('a two-finger turn preserves the grip point during translation and scaling',()=>{
  const a={id:'watch',x:510,y:450,w:85,r:0};
  const it=resizeTurn(a,[{x:475,y:450},{x:525,y:450}],[{x:520,y:405},{x:520,y:505}],.45);
  assert.deepEqual(it,{id:'watch',x:520,y:475,w:170,r:90});
});
test('adding a second item finds space without shifting existing pieces',()=>{
  const fixed=place('wallet',[],()=>1);
  const before={...fixed},second=place('card',[fixed],()=>1);
  assert.deepEqual(fixed,before);
  assert.ok(Math.max(Math.abs(fixed.x-second.x),Math.abs(fixed.y-second.y))>=(fixed.w+second.w)/2);
});
