import {test} from 'node:test';
import assert from 'node:assert/strict';
import {product,products,pack,unpack,blank,validBoard,totals,trade} from './dist/board-model.js';
import {community,originSources} from './dist/field-boards.js';
import {readGame,dealFor,boardChallenge,challengeURL,makeBoard,evaluate,chooseCard} from './dist/keeper-model.js';
import {unitRate,comparables,personal} from './dist/value.js';
import {projectViewport,move,tidy} from './dist/board-controls.js';
import {canSpin,poseRatio} from './dist/vanity.js';

test('community board counts, exact shelf and office multiplicity',()=>{
  assert.deepEqual(community.map(b=>totals(b).n),[12,26,21,10,34,11,15,6,9]);
  for(const b of community){
    assert.deepEqual(unpack(pack(b)),b);
    assert.ok(!b.origin||originSources(b).every(x=>x[2].startsWith('https://www.reddit.com/')));
  }
  const bag=community[1].items.map(r=>r[0]);
  assert.equal(bag.filter(x=>['cord','lead','wire'].includes(x)).length,6);
  assert.equal(bag.filter(x=>x==='stick').length,4);
  assert.equal(totals(community[4]).unpriced,2);
  assert.equal(originSources(community[2]).length,2);
});
test('legacy links survive and posed, dense kits are self-contained',()=>{
  const b=blank();b.title='Old';
  assert.deepEqual(unpack(btoa(JSON.stringify([1,'Old',b.tone,b.h,[],0,[]])).replace(/=+$/,'')),b);
  b.budget=7132;assert.deepEqual(unpack(pack(b)),b);
  const keys=products.filter(canSpin).map(p=>p.key);
  assert.equal(keys.length,69);
  b.title='💄'.repeat(48);
  b.items=keys.slice(0,48).map(k=>[k,940,1020,820,-137,179,-83]);b.maybe=keys.slice(-48);
  assert.deepEqual(unpack(pack(b)),b);
  const row=b.items[0];move(row,35,66,42,3,b.h);
  assert.deepEqual(row.slice(5),[179,-83]);trade(b,0,1);assert.equal(row.length,5);
  tidy(b,false,r=>({w:r[3]*.42,h:r[3]}));
  assert.ok(validBoard(b));assert.deepEqual(b.items[1].slice(5),[179,-83]);
  assert.equal(validBoard({...b,origin:'__proto__'}),null);
  assert.equal(validBoard({...b,items:[['watch',0,0,200,0,10,30]]}),null);
  assert.equal(validBoard({...b,items:[['s05',0,0,200,0,10,91]]}),null);
});
test('viewport fits and keeps edges reachable across portrait, zoom and landscape',()=>{
  for(const [w,h] of [[382,390],[1200,750],[450,190]]){
    const a=projectViewport(w,h,1400);
    assert.ok(a.w<=w&&a.t<=h);
    const b=projectViewport(w,h,1400,6,1000,1400);
    assert.ok(Math.abs(b.left+b.w-w)<.001&&Math.abs(b.top+b.t-h)<.001);
  }
});
test('personal value is private, same unit and comparable group only',()=>{
  const get=k=>product.get(k);
  assert.equal(unitRate(get('s16')),11);
  assert.ok(comparables(get('s23')).every(p=>p.unit==='g'&&p.group==='Sun care'));
  assert.ok(comparables(get('s29')).every(p=>p.unit==='ml'&&!p.rx));
  assert.equal(personal(get('s23'),{price:20,uses:80,fill:50}).perUse,.5);
  assert.equal(personal(get('ironpan'),{price:50,maintenance:20,resale:10,years:5,uses:40}).perYear,12);
  assert.equal(personal(get('watch'),{price:10,uses:0,years:10}),null);
});
test('every deal has a legal top hand. Challenge links recompute winners and reject duplicate cards',()=>{
  for(const kind of ['edc','skin','home'])for(let day=20790;day<20880;day++){
    const deal=dealFor(kind,day),best=deal.options[0];
    assert.equal(deal.deck.length,12);assert.ok(!deal.deck.some(c=>c.p.rx));
    assert.ok(best.full&&best.cost<=deal.cap&&best.volume<=deal.space);
    assert.ok(deal.options.every(o=>o.full&&o.score<=deal.best));
    const url=challengeURL(deal,best.picks);
    const {deal:again,other}=readGame(url.slice(6));
    assert.equal(other.score,deal.best);assert.deepEqual(again.roles,deal.roles);
    assert.deepEqual(evaluate(again,other.picks),other);
    const b=makeBoard(again,other.picks);
    assert.ok(validBoard(b));assert.deepEqual(boardChallenge(unpack(pack(b))),{score:other.score,href:url});
    b.items.push(['watch',44,55,60,0]);assert.equal(boardChallenge(b).score,null);
  }
  assert.equal(readGame('home.20800.aaaa').other,null);
  assert.deepEqual(chooseCard(dealFor('skin',20800),[0,4],2),[2,4]);
});

test('a lipstick end view occupies its projected width and reversing the pose restores scale',()=>{
  const p=product.get('lip1'),top=[45,90],relative=poseRatio(p,null,top);
  assert.ok(relative>.1&&relative<.4);
  assert.ok(Math.abs(relative*poseRatio(p,top,null)-1)<1e-6);
});
