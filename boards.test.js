import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {products,product,itemsOf,hasType,totals,caption,pack,unpack,blank,validBoard,place,swatch,
  object,shades,setAside,trade,records,percent,ranked,rounds,MAX,TRAY} from './dist/board-model.js';
import {seeds} from './dist/board-seeds.js';

test('each miniature, variant and item is local and unambiguous',()=>{
  assert.equal(new Set(products.map(x=>x.key)).size,products.length);
  const cosmetics=products.filter(x=>x.hues);
  assert.equal(cosmetics.length,24);
  assert.equal(new Set(cosmetics.map(x=>x.id)).size,8);
  for(const p of products){
    assert.ok(existsSync('dist/'+p.src),p.src);
    assert.ok(p.name&&p.brand&&p.finish);
    if(p.hues){
      assert.ok(p.price>0&&!p.kept&&p.link.startsWith('https://'));
      assert.ok(p.series.includes(p.key));
      for(const k of p.series)assert.equal(object(k).price,p.price);
      p.hues.forEach((h,i)=>assert.equal(shades('~'+p.key+i),h));
    }
  }
});
test('all starter boards have exact editable URL round trips with no external asset URLs',()=>{
  assert.equal(seeds.length,20);
  for(const b of seeds){
    assert.ok(itemsOf(b).length);
    assert.match(pack(b),/^[a-zA-Z0-9_-]+$/);
    const copy=unpack(pack(b));assert.deepEqual(copy,b);
    copy.items[0][1]++;
    assert.notDeepEqual(copy,b);
    assert.ok(caption(b));
  }
});
test('sharing validates every field including tray, ink index and geometry',()=>{
  const b=blank();b.title='Café · かな 🍒 & 七';const row=['lip1',499,520,557,-92];b.items=[row];b.maybe=['eye1'];
  assert.deepEqual(unpack(pack(b)),b);
  for(const change of [{tone:200},{h:100000},{items:new Array(MAX+1).fill(row)},{limit:50},
    {items:[['~eye14',0,0,300,0]]},{items:[['https://bad',0,0,300,0]]},{maybe:['~lip00']},{maybe:Array(TRAY+1).fill('eye1')},
    {items:[['tint1',null,0,300,0]]},{items:[['tint1',3.5,0,300,0]]},{items:[['lip1',500,1100,400,0]]},{items:[['lip0',0,0,400,189]]}]){
    assert.equal(validBoard({...b,...change}),null);
  }
  for(const v of ['x'.repeat(3501),'','{','F',btoa('{}'),'////////',undefined])assert.equal(unpack(v),null);
});
test('a fourth item can complete the bag, a fifth can exceed it, swatches do not spend money',()=>{
  const b=unpack(pack(seeds.find(x=>x.limit)));
  assert.equal(totals(b).cost,78);assert.deepEqual(totals(b).missing,['Eyes']);
  assert.equal(place(b,'iron'),null);
  b.items.push(place(b,'lash0'));
  assert.equal(totals(b).cost,98);assert.ok(totals(b).complete);
  b.items.push(place(b,'~eye01'));assert.equal(totals(b).cost,98);
  b.items.push(place(b,'eye0'));assert.equal(totals(b).cost,102);assert.equal(totals(b).complete,false);
  assert.ok(setAside(b,b.items.length-1));assert.ok(totals(b).complete);
  assert.equal(setAside(b,0),false);
  assert.equal(trade(b,0,0),false);
  const slot=b.items.findIndex(r=>r[0]==='lash0'),original=b.items[slot].slice(1);
  assert.ok(trade(b,slot,0));assert.equal(totals(b).cost,82);
  assert.deepEqual(b.items[slot].slice(1),original);
  assert.deepEqual(unpack(pack(b)).maybe,['lash0']);
  assert.equal(validBoard({...b,maybe:['black']}),null);
});
test('only measured boots count towards the combined resale fraction',()=>{
  const b=blank();
  for(const k of ['black','alden','briar','wallet','eye2','~eye23'])b.items.push(place(b,k));
  const t=totals(b);
  assert.equal(t.n,5);assert.equal(t.unpriced,2);assert.equal(t.sold,460);assert.equal(t.kept,460/(329.99+730));
  assert.equal(t.cost,1063.99);assert.ok(hasType(b,'Makeup')&&hasType(b,'Boots')&&hasType(b,'Everyday carry'));
  assert.equal(totals({...b,items:[place(b,'briar')]}).kept,null);
});
test('open board capacity fits even a fully populated board and maximum UTF-8 title',()=>{
  const b=blank();b.title='💄'.repeat(48);
  while(b.items.length<MAX)b.items.push(place(b,'~cloud20'));
  b.maybe=Array(TRAY).fill('chambray');
  assert.ok(b.items.every(([k])=>swatch(k)));assert.equal(place(b,'lip0'),null);
  assert.deepEqual(unpack(pack(b)),b);
});
test('quiz answers use real distinct sales records and unambiguous displayed percentages',()=>{
  assert.equal(records.reduce((n,p)=>n+p.n,0),66);
  let seed=99;
  for(let i=0;i<1000;i++){
    const game=rounds(()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296));
    assert.equal(game.length,5);assert.equal(new Set(game.flat()).size,10);
    for(const [a,b] of game){
      assert.notEqual(percent(a.kept),percent(b.kept));assert.equal(a.kept,product.get(a.id).sold/a.retail);
      assert.ok(a.n&&b.n);
    }
  }
});
test('resale rankings distinguish percentage retained from dollar loss and respect minimum sample',()=>{
  for(const min of [1,5]){
    const v=ranked('kept',min),g=ranked('gap',min);
    assert.equal(v.length,records.filter(p=>p.n>=min).length);
    assert.ok(v.every((p,i)=>p.n>=min&&(!i||p.kept<=v[i-1].kept)));
    assert.ok(g.every((p,i)=>p.n>=min&&(!i||p.gap>=g[i-1].gap)));
    assert.notEqual(v[0],g[0]);
  }
});
