import {lookup as carry} from './carry-model.js?v=22';

// A deliberately small set of objects that can all be turned in hand.
// All amounts are whole, pretend dollars. No money or inventory changes hands.
const collection=[
  ['audio',125,'#86b9fc','Fold cups','Unfold cups'],
  ['camera',185,'#f4a477','Extend lens','Retract lens'],
  ['moc',330,'#ffc464','See sole','Side view'],
  ['pack',110,'#ff8364','Unzip pocket','Zip pocket'],
  ['watch',95,'#99d9c6','Wind watch','Wind watch'],
  ['black',330,'#b2c3e7','See sole','Side view'],
  ['buds',65,'#ffdd68','Close case','Open case'],
  ['copper',330,'#efae72','See sole','Side view'],
  ['wallet',55,'#b8d17d','Open wallet','Close wallet'],
  ['blund',220,'#f2a2a5','See sole','Side view'],
  ['iron',350,'#ef9368','See sole','Side view'],
  ['briar',330,'#c4b4ef','See sole','Side view']
];
export const stock=collection.map(([id,price,tone,act,reverse],index)=>{
  const c=carry.get(id),boot=c.group==='Boots';
  return {...c,price,tone,act,reverse,index,boot,
    src:c.src||'assets/play-'+id+'.webp',
    finish:c.finish.replace(/^Red Wing · /,''),
    short:id==='black'?'Black Prairie':id==='copper'?'Copper':id==='briar'?'Briar':c.name,
    family:boot?'Footwear':id==='pack'?'Bags':['watch','wallet'].includes(id)?'Pocket':'Tech'};
});
export const byId=new Map(stock.map(item=>[item.id,item]));
export const ids=stock.map(x=>x.id);
export const fresh=()=>({limit:500,bag:[],maybe:[]});
export const cost=items=>items.reduce((n,id)=>n+byId.get(id).price,0);
export const balance=s=>s.limit-cost(s.bag);
export const money=n=>(n<0?'−':'')+'$'+Math.abs(n).toLocaleString('en-US');
export const validBudget=n=>Number.isSafeInteger(n)&&n>=0&&n<=99999;
export function readSession(input){
  try{
    const {limit,bag,maybe}=JSON.parse(input);
    if(!validBudget(limit)||!Array.isArray(bag)||!Array.isArray(maybe))return fresh();
    const all=[...bag,...maybe];
    if(!all.every(id=>byId.has(id))||all.length!==new Set(all).size||cost(bag)>limit)return fresh();
    return {limit,bag,maybe};
  }catch{return fresh();}
}
export const bin=(s,id)=>s.bag.includes(id)?'bag':s.maybe.includes(id)?'maybe':'';
export function move(s,id,dest){
  if(!byId.has(id)||!['bag','maybe',''].includes(dest))return s;
  if(dest===bin(s,id))return s;
  const next={...s,bag:s.bag.filter(k=>k!==id),maybe:s.maybe.filter(k=>k!==id)};
  if(dest)next[dest].push(id);
  return balance(next)<0?s:next;
}
// Recommend the smallest number of returns, then the least excess credit.
// A person can change every choice before committing a swap.
export function suggest(bag,shortfall){
  if(shortfall<=0)return [];
  let best=null,excess=Infinity;
  for(let mask=1;mask<2**bag.length;mask++){
    const group=bag.filter((_,i)=>mask&(1<<i));
    if(best&&group.length>best.length)continue;
    const gap=cost(group)-shortfall;
    if(gap<0)continue;
    if(!best||group.length<best.length||gap<excess){best=group;excess=gap;}
  }
  return best;
}
export function proposal(s,add,returns,limit=s.limit){
  if(!validBudget(limit)||add&&(!byId.has(add)||s.bag.includes(add)))return null;
  const outgoing=new Set(returns);
  if(outgoing.size!==returns.length||!returns.every(id=>s.bag.includes(id)))return null;
  const next={limit,bag:s.bag.filter(id=>!outgoing.has(id)),
    maybe:s.maybe.filter(id=>id!==add).concat(returns)};
  if(add)next.bag.push(add);
  return next;
}
export function applyTrade(s,add,returns,limit){
  const next=proposal(s,add,returns,limit);
  return next&&balance(next)>=0?next:s;
}
export function shuffle(list,random=Math.random){
  const deck=[...list];
  for(let i=deck.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[deck[j],deck[i]]=[deck[i],deck[j]];}
  return deck;
}
// One pass through the entire set. A box is a free preview and can never debit the bag.
export function newBoxes(seen=[],random=Math.random){
  let left=shuffle(ids.filter(id=>!seen.includes(id)),random);
  if(left.length===0)left=shuffle(ids,random);
  return left.slice(0,3);
}
export function deal(deck,previous,random=Math.random){
  const remaining=deck.slice();
  if(remaining.length<3){
    const avoid=new Set([...remaining,...previous]);
    remaining.push(...shuffle(ids.filter(id=>!avoid.has(id)),random),
      ...shuffle(previous.filter(id=>!remaining.includes(id)),random));
  }
  return {hand:remaining.slice(0,3),deck:remaining.slice(3)};
}
export function fitsNow(s,id){
  return bin(s,id)==='bag'||byId.get(id).price<=balance(s);
}
