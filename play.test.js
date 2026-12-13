import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {stock,byId,ids,fresh,cost,balance,bin,readSession,move,suggest,proposal,applyTrade,fitsNow,deal,newBoxes,validBudget,money} from './dist/play-model.js';
import {layoutFromBag,lookup,bounds,W,H} from './dist/carry-model.js';
import {audit} from './dist/patch-data.js';
import {fits} from './dist/boot-fits.js';
import {photoTour} from './dist/photo-tour.js';

test('every item has a valid flat lay twin, thumbnail and 3D interaction',()=>{
  assert.equal(stock.length,12);
  assert.equal(byId.size,stock.length);
  for(const item of stock){
    assert.ok(lookup.has(item.id));
    assert.ok(existsSync('dist/'+item.src));
    assert.ok(item.act&&item.reverse&&item.price>0);
  }
});
test('free Maybe basket, exact budget, immutability and undo',()=>{
  const a=fresh(),b=move(a,'iron','bag'),c=move(b,'wallet','bag'),d=move(c,'watch','bag');
  assert.equal(balance(d),0);assert.equal(fitsNow(d,'watch'),true);
  assert.equal(fitsNow(d,'camera'),false);assert.equal(move(d,'camera','bag'),d);
  const e=move(d,'camera','maybe');assert.equal(bin(e,'camera'),'maybe');assert.equal(balance(e),0);
  assert.equal(balance(move(e,'watch','maybe')),95);
  assert.deepEqual(move(e,'camera',''),d);
  assert.deepEqual(d.maybe,[]);assert.deepEqual(c.bag,['iron','wallet']);assert.deepEqual(a,fresh());
});
test('trade puts outgoing item in Maybe and releases its budget',()=>{
  const s={limit:500,bag:['iron'],maybe:['camera','buds']};
  assert.deepEqual(suggest(s.bag,35),['iron']);
  const next=applyTrade(s,'camera',['iron']);
  assert.deepEqual(next.maybe,['buds','iron']);assert.deepEqual(next.bag,['camera']);
  assert.equal(balance(next),315);
  assert.deepEqual(applyTrade(next,'iron',['camera']).bag,['iron']);
  for(const ret of [[],['iron','iron'],['watch']])assert.equal(applyTrade(s,'camera',ret),s);
  assert.equal(applyTrade(s,'iron',['iron']),s);
  assert.equal(proposal(s,'missing',[]),null);
});
test('recommend fewest items and then least surplus, allow manual change',()=>{
  const bag=['wallet','watch','camera','pack'];
  assert.deepEqual(suggest(bag,105),['pack']);
  assert.deepEqual(suggest(bag,130),['camera']);
  assert.deepEqual(suggest(bag,200),['watch','pack']);
  assert.equal(suggest(bag,700),null);
  const s={limit:500,bag,maybe:[]};
  assert.equal(applyTrade(s,null,['wallet'],120),s);
  assert.deepEqual(applyTrade(s,null,['camera','pack','wallet'],120),{limit:120,bag:['watch'],maybe:['camera','pack','wallet']});
  assert.equal(balance(applyTrade(s,null,bag,0)),0);
  assert.equal(applyTrade(s,null,bag,-5),s);
});
test('session recovery and whole dollar limits',()=>{
  for(const x of [-1,1.5,100000,NaN,Infinity,'55'])assert.ok(!validBudget(x));
  assert.equal(money(1000),'$1,000');
  const s=move(fresh(),'watch','bag');
  assert.deepEqual(readSession(JSON.stringify(s)),s);
  for(const bad of [{...s,limit:5},{...s,maybe:['watch']},{...s,bag:['missing']},{...s,bag:'watch'},null])
    assert.deepEqual(readSession(JSON.stringify(bad)),fresh());
  assert.deepEqual(readSession('x'),fresh());
});
test('four deals and four free box rounds each cover the whole inventory once',()=>{
  let deck=[],hand=[],seen=[],boxes=[];
  for(let i=0;i<4;i++){
    ({deck,hand}=deal(deck,hand,()=>.31));
    seen.push(...hand);
    boxes.push(...newBoxes(boxes,()=>.52));
  }
  for(const all of [seen,boxes]){
    assert.equal(all.length,ids.length);assert.equal(cost(all),cost(ids));
    assert.equal(new Set(all).size,ids.length);
  }
  assert.ok(!deal(deck,hand).hand.some(x=>hand.includes(x)));
  assert.equal(newBoxes(boxes).length,3);
});
test('bag transfer keeps order, drops unknowns and duplicates, fits the board',()=>{
  const ratio=id=>id==='watch'?.24:id==='wallet'?1.6:1.2;
  assert.equal(layoutFromBag('bad',ratio),null);
  for(let i=1;i<=ids.length;i++){
    const selected=ids.slice(0,i);
    const {items}=layoutFromBag([...selected,'bad',selected[0]].join(','),ratio);
    assert.deepEqual(items.map(x=>x.id),selected);
    for(const item of items){
      const box=bounds(item,ratio(item.id));
      assert.ok(item.x>=box.w/2&&item.y>=box.h/2&&item.x<=W-box.w/2&&item.y<=H-box.h/2);
    }
  }
});
test('public audit has four distinct registered cameras, a baseline and complete per-boot coverage',()=>{
  assert.equal(audit.boots.length,4);
  for(const m of audit.boots){
    assert.ok(m.summary.coverage&&m.summary.before);
    assert.equal(m.summary.seams.length,3);
    assert.equal(new Set(m.views.map(v=>v.key)).size,4);
    for(const v of m.views){
      const shot=photoTour(fits[m.id]).find(e=>e.key===v.key);
      assert.ok(shot&&!shot.mirror&&!shot.crop.detail&&shot.presentation==='aligned');
    }
    const all=m.views.flatMap(v=>v.tiles);
    assert.ok(all.length>=100);
    assert.equal(all.length,m.summary.patches);
    assert.equal(all.filter(x=>x[3].length).length,m.summary.flagged);
    assert.ok(all.every(([x,y])=>x%64===0&&y%64===0&&x<1024&&y<1024));
  }
  assert.ok(!/https?:|sourceHashes|image\//.test(JSON.stringify(audit)));
});
